import {
  Injectable,
  NotFoundException,
  ConflictException,
  Inject,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateServiceCategoryDto } from './dto/create-service-category.dto';
import { UpdateServiceCategoryDto } from './dto/update-service-category.dto';
import { ServiceCategoryQueryDto } from './dto/service-category-query.dto';
import { ServiceCategory } from '@prisma/client';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';

/**
 * Hizmet kategorileri servisi
 * Hizmet kategorilerini yönetir
 */
@Injectable()
export class ServiceCategoryService {
  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  /**
   * Yeni hizmet kategorisi oluşturur
   * @param createServiceCategoryDto - Kategori oluşturma verileri
   * @returns Promise<ServiceCategory> - Oluşturulan kategori
   */
  async create(
    createServiceCategoryDto: CreateServiceCategoryDto,
  ): Promise<ServiceCategory> {
    // Aynı isimde kategori var mı kontrol et
    await this.checkCategoryNameExists(createServiceCategoryDto.name);

    const category = await this.prisma.serviceCategory.create({
      data: createServiceCategoryDto,
    });

    // Cache'i temizle
    await this.clearCategoriesCache();

    return category;
  }

  /**
   * Tüm kategorileri getirir (filtreleme ile)
   * @param query - Filtreleme parametreleri
   * @returns Promise<ServiceCategory[]> - Kategoriler listesi
   */
  async findAll(query: ServiceCategoryQueryDto): Promise<ServiceCategory[]> {
    // Cache key oluştur
    const cacheKey = `service-categories:${JSON.stringify(query)}`;

    // Cache'den kontrol et
    let categories = await this.cacheManager.get<ServiceCategory[]>(cacheKey);

    if (!categories) {
      const where: any = {};

      if (query.isActive !== undefined) {
        where.isActive = query.isActive;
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

      categories = await this.prisma.serviceCategory.findMany({
        where,
        orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
        include: {
          _count: {
            select: {
              services: true,
            },
          },
        },
      });

      // Cache'e kaydet (10 dakika)
      await this.cacheManager.set(cacheKey, categories, 600);
    }

    return categories;
  }

  /**
   * Aktif kategorileri getirir (cache'li)
   * @returns Promise<ServiceCategory[]> - Aktif kategoriler listesi
   */
  async findActive(): Promise<ServiceCategory[]> {
    const cacheKey = 'service-categories:active';

    let categories = await this.cacheManager.get<ServiceCategory[]>(cacheKey);

    if (!categories) {
      categories = await this.prisma.serviceCategory.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        include: {
          _count: {
            select: {
              services: true,
            },
          },
        },
      });

      // Cache'e kaydet (15 dakika)
      await this.cacheManager.set(cacheKey, categories, 900);
    }

    return categories;
  }

  /**
   * ID ile kategori getirir
   * @param id - Kategori ID'si
   * @returns Promise<ServiceCategory> - Kategori bilgileri
   */
  async findOne(id: number): Promise<ServiceCategory> {
    const cacheKey = `service-category:${id}`;

    let category = await this.cacheManager.get<ServiceCategory>(cacheKey);

    if (!category) {
      category = (await this.prisma.serviceCategory.findUnique({
        where: { id },
        include: {
          services: {
            where: { isActive: true },
            select: {
              id: true,
              name: true,
              price: true,
              duration: true,
            },
          },
          _count: {
            select: {
              services: true,
            },
          },
        },
      })) as ServiceCategory;

      if (!category) {
        throw new NotFoundException(`ID ${id} ile kategori bulunamadı`);
      }

      // Cache'e kaydet (20 dakika)
      await this.cacheManager.set(cacheKey, category, 1200);
    }

    return category;
  }

  /**
   * Kategoriyi günceller
   * @param id - Kategori ID'si
   * @param updateServiceCategoryDto - Güncelleme verileri
   * @returns Promise<ServiceCategory> - Güncellenmiş kategori
   */
  async update(
    id: number,
    updateServiceCategoryDto: UpdateServiceCategoryDto,
  ): Promise<ServiceCategory> {
    // Mevcut kategoriyi kontrol et
    await this.findOne(id);

    // Eğer isim değiştiriliyorsa, aynı isimde başka kategori var mı kontrol et
    if (updateServiceCategoryDto.name) {
      await this.checkCategoryNameExists(updateServiceCategoryDto.name, id);
    }

    const category = await this.prisma.serviceCategory.update({
      where: { id },
      data: updateServiceCategoryDto,
    });

    // Cache'i temizle
    await this.clearCategoriesCache();
    await this.cacheManager.del(`service-category:${id}`);

    return category;
  }

  /**
   * Kategoriyi siler
   * @param id - Kategori ID'si
   * @returns Promise<ServiceCategory> - Silinen kategori
   */
  async remove(id: number): Promise<ServiceCategory> {
    // Mevcut kategoriyi kontrol et
    await this.findOne(id);

    // Kategoriyle ilişkili hizmet var mı kontrol et
    const serviceCount = await this.prisma.service.count({
      where: { categoryId: id },
    });

    if (serviceCount > 0) {
      throw new ConflictException(
        'Bu kategoriyle ilişkili hizmetler bulunduğu için silinemez. Önce kategoriyi pasif hale getirebilirsiniz.',
      );
    }

    const category = await this.prisma.serviceCategory.delete({
      where: { id },
    });

    // Cache'i temizle
    await this.clearCategoriesCache();
    await this.cacheManager.del(`service-category:${id}`);

    return category;
  }

  /**
   * Kategoriyi aktif/pasif yapar
   * @param id - Kategori ID'si
   * @param isActive - Aktif durumu
   * @returns Promise<ServiceCategory> - Güncellenmiş kategori
   */
  async toggleActive(id: number, isActive: boolean): Promise<ServiceCategory> {
    // Mevcut kategoriyi kontrol et
    await this.findOne(id);

    const category = await this.prisma.serviceCategory.update({
      where: { id },
      data: { isActive },
    });

    // Cache'i temizle
    await this.clearCategoriesCache();
    await this.cacheManager.del(`service-category:${id}`);

    return category;
  }

  /**
   * Kategori istatistiklerini getirir
   * @returns Promise<object> - Kategori istatistikleri
   */
  async getStatistics(): Promise<{
    total: number;
    active: number;
    inactive: number;
    withServices: number;
    withoutServices: number;
  }> {
    const cacheKey = 'service-categories:statistics';

    let stats = await this.cacheManager.get<any>(cacheKey);

    if (!stats) {
      const [total, active, categoriesWithServices] = await Promise.all([
        this.prisma.serviceCategory.count(),
        this.prisma.serviceCategory.count({ where: { isActive: true } }),
        this.prisma.serviceCategory.count({
          where: {
            services: {
              some: {},
            },
          },
        }),
      ]);

      stats = {
        total,
        active,
        inactive: total - active,
        withServices: categoriesWithServices,
        withoutServices: total - categoriesWithServices,
      };

      // Cache'e kaydet (30 dakika)
      await this.cacheManager.set(cacheKey, stats, 1800);
    }

    return stats;
  }

  /**
   * Kategori adının benzersiz olup olmadığını kontrol eder
   * @param name - Kategori adı
   * @param excludeId - Hariç tutulacak ID (güncelleme için)
   */
  private async checkCategoryNameExists(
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

    const existingCategory = await this.prisma.serviceCategory.findFirst({
      where,
    });

    if (existingCategory) {
      throw new ConflictException('Bu isimde bir kategori zaten mevcut');
    }
  }

  /**
   * Kategoriler cache'ini temizler
   */
  private async clearCategoriesCache(): Promise<void> {
    // Tüm kategori cache'lerini temizle
    const keys = ['service-categories:active', 'service-categories:statistics'];

    for (const key of keys) {
      await this.cacheManager.del(key);
    }
  }
}
