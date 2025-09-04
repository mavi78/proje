import {
  Injectable,
  NotFoundException,
  ConflictException,
  Inject,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';
import { ServiceQueryDto } from './dto/service-query.dto';
import { Service } from '@prisma/client';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';

/**
 * Hizmetler servisi
 * Salon tarafından sunulan hizmetleri yönetir
 */
@Injectable()
export class ServicesService {
  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  /**
   * Yeni hizmet oluşturur
   * @param createServiceDto - Hizmet oluşturma verileri
   * @returns Promise<Service> - Oluşturulan hizmet
   */
  async create(createServiceDto: CreateServiceDto): Promise<Service> {
    // Aynı isimde hizmet var mı kontrol et
    await this.checkServiceNameExists(createServiceDto.name);

    // Kategori ID varsa, kategorinin mevcut olup olmadığını kontrol et
    if (createServiceDto.categoryId) {
      await this.validateCategoryExists(createServiceDto.categoryId);
    }

    const service = await this.prisma.service.create({
      data: createServiceDto,
      include: {
        category: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    // Cache'i temizle
    await this.clearServicesCache();

    return service;
  }

  /**
   * Tüm hizmetleri getirir (filtreleme ile)
   * @param query - Filtreleme parametreleri
   * @returns Promise<Service[]> - Hizmetler listesi
   */
  async findAll(query: ServiceQueryDto): Promise<Service[]> {
    // Cache key oluştur
    const cacheKey = `services:${JSON.stringify(query)}`;

    // Cache'den kontrol et
    let services = await this.cacheManager.get<Service[]>(cacheKey);

    if (!services) {
      const where: any = {};

      if (query.isActive !== undefined) {
        where.isActive = query.isActive;
      }

      if (query.categoryId) {
        where.categoryId = query.categoryId;
      }

      if (query.search) {
        where.OR = [
          {
            name: {
              contains: query.search,
              mode: 'insensitive',
            },
          },
          {
            description: {
              contains: query.search,
              mode: 'insensitive',
            },
          },
        ];
      }

      services = await this.prisma.service.findMany({
        where,
        include: {
          category: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
      });

      // Cache'e kaydet (5 dakika)
      await this.cacheManager.set(cacheKey, services, 300);
    }

    return services;
  }

  /**
   * Aktif hizmetleri getirir (cache'li)
   * @returns Promise<Service[]> - Aktif hizmetler listesi
   */
  async findActive(): Promise<Service[]> {
    const cacheKey = 'services:active';

    let services = await this.cacheManager.get<Service[]>(cacheKey);

    if (!services) {
      services = await this.prisma.service.findMany({
        where: { isActive: true },
        include: {
          category: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: { name: 'asc' },
      });

      // Cache'e kaydet (10 dakika)
      await this.cacheManager.set(cacheKey, services, 600);
    }

    return services;
  }

  /**
   * ID ile hizmet getirir
   * @param id - Hizmet ID'si
   * @returns Promise<Service> - Hizmet bilgileri
   */
  async findOne(id: number): Promise<Service> {
    const cacheKey = `service:${id}`;

    let service = await this.cacheManager.get<Service>(cacheKey);

    if (!service) {
      service = (await this.prisma.service.findUnique({
        where: { id },
        include: {
          category: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      })) as Service;

      if (!service) {
        throw new NotFoundException(`ID ${id} ile hizmet bulunamadı`);
      }

      // Cache'e kaydet (15 dakika)
      await this.cacheManager.set(cacheKey, service, 900);
    }

    return service;
  }

  /**
   * Hizmeti günceller
   * @param id - Hizmet ID'si
   * @param updateServiceDto - Güncelleme verileri
   * @returns Promise<Service> - Güncellenmiş hizmet
   */
  async update(
    id: number,
    updateServiceDto: UpdateServiceDto,
  ): Promise<Service> {
    // Mevcut hizmeti kontrol et
    await this.findOne(id);

    // Eğer isim değiştiriliyorsa, aynı isimde başka hizmet var mı kontrol et
    if (updateServiceDto.name) {
      await this.checkServiceNameExists(updateServiceDto.name, id);
    }

    // Kategori ID varsa, kategorinin mevcut olup olmadığını kontrol et
    if (updateServiceDto.categoryId) {
      await this.validateCategoryExists(updateServiceDto.categoryId);
    }

    const service = await this.prisma.service.update({
      where: { id },
      data: updateServiceDto,
      include: {
        category: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    // Cache'i temizle
    await this.clearServicesCache();
    await this.cacheManager.del(`service:${id}`);

    return service;
  }

  /**
   * Hizmeti siler
   * @param id - Hizmet ID'si
   * @returns Promise<Service> - Silinen hizmet
   */
  async remove(id: number): Promise<Service> {
    // Mevcut hizmeti kontrol et
    await this.findOne(id);

    // Hizmetle ilişkili randevu var mı kontrol et
    const appointmentCount = await this.prisma.appointment.count({
      where: { serviceId: id },
    });

    if (appointmentCount > 0) {
      throw new ConflictException(
        'Bu hizmetle ilişkili randevular bulunduğu için silinemez. Önce hizmeti pasif hale getirebilirsiniz.',
      );
    }

    const service = await this.prisma.service.delete({
      where: { id },
    });

    // Cache'i temizle
    await this.clearServicesCache();
    await this.cacheManager.del(`service:${id}`);

    return service;
  }

  /**
   * Hizmeti aktif/pasif yapar
   * @param id - Hizmet ID'si
   * @param isActive - Aktif durumu
   * @returns Promise<Service> - Güncellenmiş hizmet
   */
  async toggleActive(id: number, isActive: boolean): Promise<Service> {
    // Mevcut hizmeti kontrol et
    await this.findOne(id);

    const service = await this.prisma.service.update({
      where: { id },
      data: { isActive },
    });

    // Cache'i temizle
    await this.clearServicesCache();
    await this.cacheManager.del(`service:${id}`);

    return service;
  }

  /**
   * Hizmet istatistiklerini getirir
   * @returns Promise<object> - Hizmet istatistikleri
   */
  async getStatistics(): Promise<{
    total: number;
    active: number;
    inactive: number;
    averagePrice: number;
    averageDuration: number;
  }> {
    const cacheKey = 'services:statistics';

    let stats = await this.cacheManager.get<any>(cacheKey);

    if (!stats) {
      const [total, active, priceStats, durationStats] = await Promise.all([
        this.prisma.service.count(),
        this.prisma.service.count({ where: { isActive: true } }),
        this.prisma.service.aggregate({
          _avg: { price: true },
        }),
        this.prisma.service.aggregate({
          _avg: { duration: true },
        }),
      ]);

      stats = {
        total,
        active,
        inactive: total - active,
        averagePrice: priceStats._avg.price || 0,
        averageDuration: durationStats._avg.duration || 0,
      };

      // Cache'e kaydet (30 dakika)
      await this.cacheManager.set(cacheKey, stats, 1800);
    }

    return stats;
  }

  /**
   * Hizmet adının benzersiz olup olmadığını kontrol eder
   * @param name - Hizmet adı
   * @param excludeId - Hariç tutulacak ID (güncelleme için)
   */
  private async checkServiceNameExists(
    name: string,
    excludeId?: number,
  ): Promise<void> {
    const where: any = {
      name: {
        equals: name,
        mode: 'insensitive',
      },
    };

    if (excludeId) {
      where.id = { not: excludeId };
    }

    const existingService = await this.prisma.service.findFirst({ where });

    if (existingService) {
      throw new ConflictException('Bu isimde bir hizmet zaten mevcut');
    }
  }

  /**
   * Kategori ID'nin mevcut olup olmadığını kontrol eder
   * @param categoryId - Kategori ID'si
   */
  private async validateCategoryExists(categoryId: number): Promise<void> {
    const category = await this.prisma.serviceCategory.findUnique({
      where: { id: categoryId },
    });

    if (!category) {
      throw new NotFoundException(`ID ${categoryId} ile kategori bulunamadı`);
    }

    if (!category.isActive) {
      throw new ConflictException(
        'Pasif kategoriye hizmet atanamaz. Önce kategoriyi aktif hale getirin.',
      );
    }
  }

  /**
   * Hizmetler cache'ini temizler
   */
  private async clearServicesCache(): Promise<void> {
    // Tüm hizmet cache'lerini temizle
    const keys = ['services:active', 'services:statistics'];

    for (const key of keys) {
      await this.cacheManager.del(key);
    }

    // Query cache'lerini de temizlemek için pattern matching kullanabiliriz
    // Ancak cache-manager'da pattern matching yoksa manuel olarak yapmalıyız
    // Bu durumda cache key'leri takip etmek gerekir
  }
}
