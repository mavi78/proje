import { Test, TestingModule } from '@nestjs/testing';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { DiscountsService } from './discounts.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDiscountDto, ValidateDiscountDto } from './dto';
import { Decimal } from '@prisma/client/runtime/library';

/**
 * İndirim servisi unit testleri
 * Tüm servis metodlarının doğru çalışıp çalışmadığını test eder
 */
describe('DiscountsService', () => {
  let service: DiscountsService;
  let prismaService: PrismaService;
  let cacheManager: any;

  // Mock data
  const mockDiscount = {
    id: 1,
    name: 'Test İndirim',
    code: 'TEST20',
    percentage: new Decimal(20),
    fixedAmount: null,
    validFrom: new Date('2024-01-01'),
    validTo: new Date('2024-12-31'),
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockPrismaService = {
    discount: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
      aggregate: jest.fn(),
    },
    payment: {
      count: jest.fn(),
      aggregate: jest.fn(),
    },
  };

  const mockCacheManager = {
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DiscountsService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: CACHE_MANAGER,
          useValue: mockCacheManager,
        },
      ],
    }).compile();

    service = module.get<DiscountsService>(DiscountsService);
    prismaService = module.get<PrismaService>(PrismaService);
    cacheManager = module.get(CACHE_MANAGER);

    // Mock'ları temizle
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const createDiscountDto: CreateDiscountDto = {
      name: 'Test İndirim',
      code: 'TEST20',
      percentage: new Decimal(20),
      validFrom: '2024-01-01T00:00:00.000Z',
      validTo: '2024-12-31T23:59:59.000Z',
      isActive: true,
    };

    it('yeni indirim oluşturmalı', async () => {
      mockPrismaService.discount.findUnique.mockResolvedValue(null);
      mockPrismaService.discount.create.mockResolvedValue(mockDiscount);

      const result = await service.create(createDiscountDto);

      expect(result).toEqual(mockDiscount);
      expect(mockPrismaService.discount.create).toHaveBeenCalledWith({
        data: {
          name: createDiscountDto.name,
          code: createDiscountDto.code,
          percentage: createDiscountDto.percentage,
          fixedAmount: createDiscountDto.fixedAmount,
          validFrom: new Date(createDiscountDto.validFrom),
          validTo: new Date(createDiscountDto.validTo),
          isActive: createDiscountDto.isActive,
        },
      });
    });

    it('geçersiz tarih aralığı için hata fırlatmalı', async () => {
      const invalidDto = {
        ...createDiscountDto,
        validFrom: '2024-12-31T00:00:00.000Z',
        validTo: '2024-01-01T00:00:00.000Z',
      };

      await expect(service.create(invalidDto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('indirim türü belirtilmediğinde hata fırlatmalı', async () => {
      const invalidDto = {
        ...createDiscountDto,
        percentage: undefined,
        fixedAmount: undefined,
      };

      await expect(service.create(invalidDto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('her iki indirim türü belirtildiğinde hata fırlatmalı', async () => {
      const invalidDto = {
        ...createDiscountDto,
        percentage: new Decimal(20),
        fixedAmount: new Decimal(50),
      };

      await expect(service.create(invalidDto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('mevcut kod için hata fırlatmalı', async () => {
      mockPrismaService.discount.findUnique.mockResolvedValue(mockDiscount);

      await expect(service.create(createDiscountDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('findAll', () => {
    it('sayfalama ile indirimleri listelemelı', async () => {
      const mockDiscounts = [mockDiscount];
      mockCacheManager.get.mockResolvedValue(null);
      mockPrismaService.discount.findMany.mockResolvedValue(mockDiscounts);
      mockPrismaService.discount.count.mockResolvedValue(1);

      const result = await service.findAll(1, 10);

      expect(result).toEqual({
        discounts: mockDiscounts,
        total: 1,
        page: 1,
        limit: 10,
      });
    });

    it("cache'den veri döndürmeli", async () => {
      const cachedResult = {
        discounts: [mockDiscount],
        total: 1,
        page: 1,
        limit: 10,
      };
      mockCacheManager.get.mockResolvedValue(cachedResult);

      const result = await service.findAll(1, 10);

      expect(result).toEqual(cachedResult);
      expect(mockPrismaService.discount.findMany).not.toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('ID ile indirim bulmalı', async () => {
      mockCacheManager.get.mockResolvedValue(null);
      mockPrismaService.discount.findUnique.mockResolvedValue(mockDiscount);

      const result = await service.findOne(1);

      expect(result).toEqual(mockDiscount);
    });

    it('bulunamayan indirim için hata fırlatmalı', async () => {
      mockCacheManager.get.mockResolvedValue(null);
      mockPrismaService.discount.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('findByCode', () => {
    it('kod ile indirim bulmalı', async () => {
      mockCacheManager.get.mockResolvedValue(undefined);
      mockPrismaService.discount.findUnique.mockResolvedValue(mockDiscount);

      const result = await service.findByCode('TEST20');

      expect(result).toEqual(mockDiscount);
      expect(mockPrismaService.discount.findUnique).toHaveBeenCalledWith({
        where: { code: 'TEST20' },
      });
    });

    it('bulunamayan kod için null döndürmeli', async () => {
      mockCacheManager.get.mockResolvedValue(undefined);
      mockPrismaService.discount.findUnique.mockResolvedValue(null);

      const result = await service.findByCode('NOTFOUND');

      expect(result).toBeNull();
    });
  });

  describe('validateAndApplyDiscount', () => {
    const validateDto: ValidateDiscountDto = {
      code: 'TEST20',
      totalAmount: new Decimal(100),
    };

    it('geçerli yüzde indirimi uygulamalı', async () => {
      // Mock cache ve findByCode için
      mockCacheManager.get.mockResolvedValue(undefined);

      // findByCode içinde kullanılan findUnique mock'u
      mockPrismaService.discount.findUnique.mockResolvedValue({
        ...mockDiscount,
        validFrom: new Date('2020-01-01'), // Geçmişte bir tarih
        validTo: new Date('2030-12-31'), // Gelecekte bir tarih
      });

      const result = await service.validateAndApplyDiscount(validateDto);

      expect(result.isValid).toBe(true);
      expect(result.discountAmount).toBe(20); // %20 of 100
      expect(result.finalAmount).toBe(80);
    });

    it('geçerli sabit tutar indirimi uygulamalı', async () => {
      const fixedAmountDiscount = {
        ...mockDiscount,
        percentage: null,
        fixedAmount: new Decimal(30),
        validFrom: new Date('2020-01-01'), // Geçmişte bir tarih
        validTo: new Date('2030-12-31'), // Gelecekte bir tarih
      };
      mockCacheManager.get.mockResolvedValue(undefined);
      mockPrismaService.discount.findUnique.mockResolvedValue(
        fixedAmountDiscount,
      );

      const result = await service.validateAndApplyDiscount(validateDto);

      expect(result.isValid).toBe(true);
      expect(result.discountAmount).toBe(30);
      expect(result.finalAmount).toBe(70);
    });

    it('bulunamayan kod için geçersiz sonuç döndürmeli', async () => {
      mockCacheManager.get.mockResolvedValue(undefined);
      mockPrismaService.discount.findUnique.mockResolvedValue(null);

      const result = await service.validateAndApplyDiscount(validateDto);

      expect(result.isValid).toBe(false);
      expect(result.message).toBe('İndirim kodu bulunamadı');
    });

    it('pasif indirim için geçersiz sonuç döndürmeli', async () => {
      const inactiveDiscount = { ...mockDiscount, isActive: false };
      mockCacheManager.get.mockResolvedValue(undefined);
      mockPrismaService.discount.findUnique.mockResolvedValue(inactiveDiscount);

      const result = await service.validateAndApplyDiscount(validateDto);

      expect(result.isValid).toBe(false);
      expect(result.message).toBe('İndirim kodu pasif durumda');
    });

    it('süresi dolmuş indirim için geçersiz sonuç döndürmeli', async () => {
      const expiredDiscount = {
        ...mockDiscount,
        validTo: new Date('2023-12-31'),
      };
      mockCacheManager.get.mockResolvedValue(undefined);
      mockPrismaService.discount.findUnique.mockResolvedValue(expiredDiscount);

      const result = await service.validateAndApplyDiscount(validateDto);

      expect(result.isValid).toBe(false);
      expect(result.message).toBe('İndirim kodu geçersiz veya süresi dolmuş');
    });
  });

  describe('update', () => {
    const updateDto = {
      name: 'Güncellenmiş İndirim',
    };

    it('indirimi güncellemeli', async () => {
      const updatedDiscount = { ...mockDiscount, ...updateDto };

      // findOne için mock'lar
      mockCacheManager.get.mockResolvedValue(null);
      mockPrismaService.discount.findUnique.mockResolvedValue(mockDiscount);

      // update için mock
      mockPrismaService.discount.update.mockResolvedValue(updatedDiscount);

      const result = await service.update(1, updateDto);

      expect(result).toEqual(updatedDiscount);
      expect(mockPrismaService.discount.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: updateDto,
      });
    });
  });

  describe('remove', () => {
    it('kullanılmayan indirimi silmeli', async () => {
      // findOne için mock'lar
      mockCacheManager.get.mockResolvedValue(null);
      mockPrismaService.discount.findUnique.mockResolvedValue(mockDiscount);

      // payment count için mock
      mockPrismaService.payment.count.mockResolvedValue(0);

      // delete için mock
      mockPrismaService.discount.delete.mockResolvedValue(mockDiscount);

      await service.remove(1);

      expect(mockPrismaService.discount.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });

    it('kullanılan indirim için hata fırlatmalı', async () => {
      // findOne için mock'lar
      mockCacheManager.get.mockResolvedValue(null);
      mockPrismaService.discount.findUnique.mockResolvedValue(mockDiscount);

      // payment count için mock (kullanımda)
      mockPrismaService.payment.count.mockResolvedValue(5);

      await expect(service.remove(1)).rejects.toThrow(BadRequestException);
    });
  });

  describe('getUsageStatistics', () => {
    it('kullanım istatistiklerini döndürmeli', async () => {
      const mockStats = {
        _count: { id: 10 },
        _sum: { discountAmount: new Decimal(200) },
      };

      mockCacheManager.get.mockResolvedValue(null);
      mockPrismaService.payment.aggregate.mockResolvedValue(mockStats);

      const result = await service.getUsageStatistics(1);

      expect(result).toEqual({
        usageCount: 10,
        totalDiscountAmount: 200,
      });
    });
  });

  describe('getActiveDiscounts', () => {
    it('aktif indirimleri döndürmeli', async () => {
      const activeDiscounts = [mockDiscount];

      mockCacheManager.get.mockResolvedValue(null);
      mockPrismaService.discount.findMany.mockResolvedValue(activeDiscounts);

      const result = await service.getActiveDiscounts();

      expect(result).toEqual(activeDiscounts);
      expect(mockPrismaService.discount.findMany).toHaveBeenCalledWith({
        where: {
          isActive: true,
          validFrom: { lte: expect.any(Date) },
          validTo: { gte: expect.any(Date) },
        },
        orderBy: { createdAt: 'desc' },
      });
    });
  });
});
