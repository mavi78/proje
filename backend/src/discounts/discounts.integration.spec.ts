import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { PrismaService } from '../prisma/prisma.service';
import { DiscountsModule } from './discounts.module';
import { AuthModule } from '../auth/auth.module';
import { UsersModule } from '../users/users.module';
import { CacheModule } from '../cache/cache.module';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '@prisma/client';
import { CreateDiscountDto } from './dto';
import { Decimal } from '@prisma/client/runtime/library';

/**
 * İndirim modülü integration testleri
 * Gerçek HTTP istekleri ile end-to-end test yapar
 */
describe('Discounts Integration Tests', () => {
  let app: INestApplication;
  let prismaService: PrismaService;
  let jwtService: JwtService;
  let adminToken: string;
  let staffToken: string;
  let customerToken: string;

  // Test verileri
  let testDiscount: any;
  let testUser: any;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [DiscountsModule, AuthModule, UsersModule, CacheModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    // Global validation pipe ekle
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();

    prismaService = moduleFixture.get<PrismaService>(PrismaService);
    jwtService = moduleFixture.get<JwtService>(JwtService);

    // Test kullanıcıları oluştur
    await setupTestUsers();
  });

  afterAll(async () => {
    // Test verilerini temizle
    await cleanupTestData();
    await app.close();
  });

  beforeEach(async () => {
    // Her test öncesi temiz başla
    await cleanupDiscounts();
  });

  /**
   * Test kullanıcılarını oluşturur ve token'ları hazırlar
   */
  async function setupTestUsers() {
    // Admin kullanıcı
    const adminUser = await prismaService.user.upsert({
      where: { email: 'admin@test.com' },
      update: {},
      create: {
        email: 'admin@test.com',
        password: 'hashedpassword',
        firstName: 'Admin',
        lastName: 'User',
        role: UserRole.ADMIN,
      },
    });

    // Staff kullanıcı
    const staffUser = await prismaService.user.upsert({
      where: { email: 'staff@test.com' },
      update: {},
      create: {
        email: 'staff@test.com',
        password: 'hashedpassword',
        firstName: 'Staff',
        lastName: 'User',
        role: UserRole.STAFF,
      },
    });

    // Customer kullanıcı
    const customerUser = await prismaService.user.upsert({
      where: { email: 'customer@test.com' },
      update: {},
      create: {
        email: 'customer@test.com',
        password: 'hashedpassword',
        firstName: 'Customer',
        lastName: 'User',
        role: UserRole.CUSTOMER,
      },
    });

    testUser = customerUser;

    // JWT token'ları oluştur
    adminToken = jwtService.sign({
      sub: adminUser.id,
      email: adminUser.email,
      role: adminUser.role,
    });

    staffToken = jwtService.sign({
      sub: staffUser.id,
      email: staffUser.email,
      role: staffUser.role,
    });

    customerToken = jwtService.sign({
      sub: customerUser.id,
      email: customerUser.email,
      role: customerUser.role,
    });
  }

  /**
   * Test verilerini temizler
   */
  async function cleanupTestData() {
    await prismaService.discount.deleteMany({
      where: {
        OR: [{ code: { startsWith: 'TEST' } }, { name: { contains: 'Test' } }],
      },
    });

    await prismaService.user.deleteMany({
      where: {
        email: {
          in: ['admin@test.com', 'staff@test.com', 'customer@test.com'],
        },
      },
    });
  }

  /**
   * Test indirimlerini temizler
   */
  async function cleanupDiscounts() {
    await prismaService.discount.deleteMany({
      where: {
        OR: [{ code: { startsWith: 'TEST' } }, { name: { contains: 'Test' } }],
      },
    });
  }

  describe('POST /discounts', () => {
    const createDiscountDto: CreateDiscountDto = {
      name: 'Test İndirim',
      code: 'TEST20',
      percentage: new Decimal(20),
      validFrom: '2024-01-01T00:00:00.000Z',
      validTo: '2024-12-31T23:59:59.000Z',
      isActive: true,
    };

    it('admin kullanıcı indirim oluşturabilmeli', async () => {
      const response = await request(app.getHttpServer())
        .post('/discounts')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(createDiscountDto)
        .expect(201);

      expect(response.body).toMatchObject({
        name: createDiscountDto.name,
        code: createDiscountDto.code,
        isActive: true,
      });

      testDiscount = response.body;
    });

    it('staff kullanıcı indirim oluşturamamalı', async () => {
      await request(app.getHttpServer())
        .post('/discounts')
        .set('Authorization', `Bearer ${staffToken}`)
        .send(createDiscountDto)
        .expect(403);
    });

    it('customer kullanıcı indirim oluşturamamalı', async () => {
      await request(app.getHttpServer())
        .post('/discounts')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(createDiscountDto)
        .expect(403);
    });

    it('geçersiz veri ile indirim oluşturulamamalı', async () => {
      const invalidDto = {
        name: 'Te', // Çok kısa
        code: 'TEST20',
        // percentage ve fixedAmount yok
        validFrom: '2024-12-31T00:00:00.000Z',
        validTo: '2024-01-01T00:00:00.000Z', // Geçersiz tarih aralığı
      };

      await request(app.getHttpServer())
        .post('/discounts')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(invalidDto)
        .expect(400);
    });
  });

  describe('GET /discounts', () => {
    beforeEach(async () => {
      // Test indirimi oluştur
      testDiscount = await prismaService.discount.create({
        data: {
          name: 'Test İndirim',
          code: 'TEST20',
          percentage: new Decimal(20),
          validFrom: new Date('2024-01-01'),
          validTo: new Date('2024-12-31'),
          isActive: true,
        },
      });
    });

    it('admin kullanıcı tüm indirimleri listeleyebilmeli', async () => {
      const response = await request(app.getHttpServer())
        .get('/discounts')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('discounts');
      expect(response.body).toHaveProperty('total');
      expect(response.body).toHaveProperty('page');
      expect(response.body).toHaveProperty('limit');
      expect(response.body.discounts.length).toBeGreaterThan(0);
    });

    it('staff kullanıcı indirimleri listeleyebilmeli', async () => {
      await request(app.getHttpServer())
        .get('/discounts')
        .set('Authorization', `Bearer ${staffToken}`)
        .expect(200);
    });

    it('customer kullanıcı indirimleri listeleyememeli', async () => {
      await request(app.getHttpServer())
        .get('/discounts')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(403);
    });

    it('sayfalama parametreleri çalışmalı', async () => {
      const response = await request(app.getHttpServer())
        .get('/discounts?page=1&limit=5&isActive=true')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.page).toBe(1);
      expect(response.body.limit).toBe(5);
    });
  });

  describe('GET /discounts/active', () => {
    beforeEach(async () => {
      // Aktif test indirimi oluştur
      await prismaService.discount.create({
        data: {
          name: 'Aktif Test İndirim',
          code: 'ACTIVE20',
          percentage: new Decimal(20),
          validFrom: new Date('2020-01-01'), // Geçmişte
          validTo: new Date('2030-12-31'), // Gelecekte
          isActive: true,
        },
      });

      // Pasif test indirimi oluştur
      await prismaService.discount.create({
        data: {
          name: 'Pasif Test İndirim',
          code: 'INACTIVE20',
          percentage: new Decimal(20),
          validFrom: new Date('2020-01-01'),
          validTo: new Date('2030-12-31'),
          isActive: false,
        },
      });
    });

    it('tüm kullanıcılar aktif indirimleri görebilmeli', async () => {
      const response = await request(app.getHttpServer())
        .get('/discounts/active')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      // Sadece aktif indirimler dönmeli
      response.body.forEach((discount: any) => {
        expect(discount.isActive).toBe(true);
      });
    });
  });

  describe('POST /discounts/validate', () => {
    beforeEach(async () => {
      // Geçerli test indirimi oluştur
      testDiscount = await prismaService.discount.create({
        data: {
          name: 'Geçerli Test İndirim',
          code: 'VALID20',
          percentage: new Decimal(20),
          validFrom: new Date('2020-01-01'),
          validTo: new Date('2030-12-31'),
          isActive: true,
        },
      });
    });

    it('geçerli indirim kodu doğrulanmalı', async () => {
      const validateDto = {
        code: 'VALID20',
        totalAmount: 100,
      };

      const response = await request(app.getHttpServer())
        .post('/discounts/validate')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(validateDto)
        .expect(200);

      expect(response.body.isValid).toBe(true);
      expect(response.body.discountAmount).toBe(20);
      expect(response.body.finalAmount).toBe(80);
    });

    it('geçersiz indirim kodu reddedilmeli', async () => {
      const validateDto = {
        code: 'INVALID',
        totalAmount: 100,
      };

      const response = await request(app.getHttpServer())
        .post('/discounts/validate')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(validateDto)
        .expect(200);

      expect(response.body.isValid).toBe(false);
      expect(response.body.message).toBe('İndirim kodu bulunamadı');
    });
  });

  describe('GET /discounts/:id', () => {
    beforeEach(async () => {
      testDiscount = await prismaService.discount.create({
        data: {
          name: 'Test İndirim Detay',
          code: 'DETAIL20',
          percentage: new Decimal(20),
          validFrom: new Date('2024-01-01'),
          validTo: new Date('2024-12-31'),
          isActive: true,
        },
      });
    });

    it('admin kullanıcı indirim detayını görebilmeli', async () => {
      const response = await request(app.getHttpServer())
        .get(`/discounts/${testDiscount.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.id).toBe(testDiscount.id);
      expect(response.body.name).toBe(testDiscount.name);
    });

    it('staff kullanıcı indirim detayını görebilmeli', async () => {
      await request(app.getHttpServer())
        .get(`/discounts/${testDiscount.id}`)
        .set('Authorization', `Bearer ${staffToken}`)
        .expect(200);
    });

    it('customer kullanıcı indirim detayını görememeli', async () => {
      await request(app.getHttpServer())
        .get(`/discounts/${testDiscount.id}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(403);
    });

    it('olmayan indirim için 404 dönmeli', async () => {
      await request(app.getHttpServer())
        .get('/discounts/99999')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);
    });
  });

  describe('PATCH /discounts/:id', () => {
    beforeEach(async () => {
      testDiscount = await prismaService.discount.create({
        data: {
          name: 'Güncellenecek İndirim',
          code: 'UPDATE20',
          percentage: new Decimal(20),
          validFrom: new Date('2024-01-01'),
          validTo: new Date('2024-12-31'),
          isActive: true,
        },
      });
    });

    it('admin kullanıcı indirimi güncelleyebilmeli', async () => {
      const updateDto = {
        name: 'Güncellenmiş İndirim',
        percentage: 25,
      };

      const response = await request(app.getHttpServer())
        .patch(`/discounts/${testDiscount.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateDto)
        .expect(200);

      expect(response.body.name).toBe(updateDto.name);
    });

    it('staff kullanıcı indirimi güncelleyememeli', async () => {
      const updateDto = {
        name: 'Güncellenmiş İndirim',
      };

      await request(app.getHttpServer())
        .patch(`/discounts/${testDiscount.id}`)
        .set('Authorization', `Bearer ${staffToken}`)
        .send(updateDto)
        .expect(403);
    });
  });

  describe('DELETE /discounts/:id', () => {
    beforeEach(async () => {
      testDiscount = await prismaService.discount.create({
        data: {
          name: 'Silinecek İndirim',
          code: 'DELETE20',
          percentage: new Decimal(20),
          validFrom: new Date('2024-01-01'),
          validTo: new Date('2024-12-31'),
          isActive: true,
        },
      });
    });

    it('admin kullanıcı kullanılmayan indirimi silebilmeli', async () => {
      await request(app.getHttpServer())
        .delete(`/discounts/${testDiscount.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(204);

      // İndirimin silindiğini kontrol et
      const deletedDiscount = await prismaService.discount.findUnique({
        where: { id: testDiscount.id },
      });
      expect(deletedDiscount).toBeNull();
    });

    it('staff kullanıcı indirimi silememeli', async () => {
      await request(app.getHttpServer())
        .delete(`/discounts/${testDiscount.id}`)
        .set('Authorization', `Bearer ${staffToken}`)
        .expect(403);
    });
  });
});
