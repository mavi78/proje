import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Inject,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { Discount, Prisma } from '@prisma/client';

import {
  CreateDiscountDto,
  UpdateDiscountDto,
  ValidateDiscountDto,
  DiscountApplicationResultDto,
} from './dto';

/**
 * İndirim yönetim servisi
 * İndirim CRUD işlemleri, doğrulama ve uygulama mantığını içerir
 */
@Injectable()
export class DiscountsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {}

  /**
   * Yeni indirim oluşturur
   * @param createDiscountDto - İndirim oluşturma verileri
   * @returns Promise<Discount> - Oluşturulan indirim
   */
  async create(createDiscountDto: CreateDiscountDto): Promise<Discount> {
    // Tarih validasyonu
    const validFrom = new Date(createDiscountDto.validFrom);
    const validTo = new Date(createDiscountDto.validTo);

    if (validFrom >= validTo) {
      throw new BadRequestException(
        'Başlangıç tarihi bitiş tarihinden önce olmalıdır',
      );
    }

    // İndirim türü validasyonu (percentage veya fixedAmount'tan biri zorunlu)
    if (!createDiscountDto.percentage && !createDiscountDto.fixedAmount) {
      throw new BadRequestException(
        'Yüzde indirim veya sabit tutar indiriminden biri belirtilmelidir',
      );
    }

    // Her ikisi de belirtilmişse hata
    if (createDiscountDto.percentage && createDiscountDto.fixedAmount) {
      throw new BadRequestException(
        'Yüzde indirim ve sabit tutar indirimi aynı anda belirtilemez',
      );
    }

    // İndirim kodu benzersizlik kontrolü
    if (createDiscountDto.code) {
      const existingDiscount = await this.prisma.discount.findUnique({
        where: { code: createDiscountDto.code },
      });

      if (existingDiscount) {
        throw new ConflictException(
          `"${createDiscountDto.code}" kodu zaten kullanılmaktadır`,
        );
      }
    }

    try {
      const discount = await this.prisma.discount.create({
        data: {
          name: createDiscountDto.name,
          code: createDiscountDto.code,
          percentage: createDiscountDto.percentage,
          fixedAmount: createDiscountDto.fixedAmount,
          validFrom,
          validTo,
          isActive: createDiscountDto.isActive ?? true,
        },
      });

      // Cache'i temizle
      await this.invalidateDiscountCaches();

      return discount;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          throw new ConflictException('İndirim kodu zaten kullanılmaktadır');
        }
      }
      throw error;
    }
  }

  /**
   * Tüm indirimleri listeler (sayfalama ile)
   * @param page - Sayfa numarası (1'den başlar)
   * @param limit - Sayfa başına kayıt sayısı
   * @param isActive - Aktif duruma göre filtreleme
   * @returns Promise<{ discounts: Discount[], total: number, page: number, limit: number }>
   */
  async findAll(
    page: number = 1,
    limit: number = 10,
    isActive?: boolean,
  ): Promise<{
    discounts: Discount[];
    total: number;
    page: number;
    limit: number;
  }> {
    const skip = (page - 1) * limit;
    const where: Prisma.DiscountWhereInput = {};

    if (isActive !== undefined) {
      where.isActive = isActive;
    }

    // Cache key oluştur
    const cacheKey = `discounts:list:${page}:${limit}:${isActive ?? 'all'}`;

    // Cache'den kontrol et
    const cached = await this.cacheManager.get<{
      discounts: Discount[];
      total: number;
      page: number;
      limit: number;
    }>(cacheKey);

    if (cached) {
      return cached;
    }

    const [discounts, total] = await Promise.all([
      this.prisma.discount.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.discount.count({ where }),
    ]);

    const result = {
      discounts,
      total,
      page,
      limit,
    };

    // 5 dakika cache'le
    await this.cacheManager.set(cacheKey, result, 300);

    return result;
  }

  /**
   * ID'ye göre indirim bulur
   * @param id - İndirim ID'si
   * @returns Promise<Discount> - Bulunan indirim
   */
  async findOne(id: number): Promise<Discount> {
    const cacheKey = `discount:${id}`;

    // Cache'den kontrol et
    const cached = await this.cacheManager.get<Discount>(cacheKey);
    if (cached) {
      return cached;
    }

    const discount = await this.prisma.discount.findUnique({
      where: { id },
      include: {
        payments: {
          select: {
            id: true,
            amount: true,
            discountAmount: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' },
          take: 10, // Son 10 kullanım
        },
      },
    });

    if (!discount) {
      throw new NotFoundException(`ID ${id} ile indirim bulunamadı`);
    }

    // 10 dakika cache'le
    await this.cacheManager.set(cacheKey, discount, 600);

    return discount;
  }

  /**
   * İndirim kodu ile indirim bulur
   * @param code - İndirim kodu
   * @returns Promise<Discount | null> - Bulunan indirim veya null
   */
  async findByCode(code: string): Promise<Discount | null> {
    const cacheKey = `discount:code:${code.toUpperCase()}`;

    // Cache'den kontrol et
    const cached = await this.cacheManager.get<Discount | null>(cacheKey);
    if (cached !== undefined) {
      return cached;
    }

    const discount = await this.prisma.discount.findUnique({
      where: { code: code.toUpperCase() },
    });

    // 5 dakika cache'le (null değerler de cache'lenir)
    await this.cacheManager.set(cacheKey, discount, 300);

    return discount;
  }

  /**
   * İndirimi günceller
   * @param id - İndirim ID'si
   * @param updateDiscountDto - Güncelleme verileri
   * @returns Promise<Discount> - Güncellenmiş indirim
   */
  async update(
    id: number,
    updateDiscountDto: UpdateDiscountDto,
  ): Promise<Discount> {
    // Mevcut indirimi kontrol et
    const existingDiscount = await this.findOne(id);

    // Tarih validasyonu (eğer tarihler güncelleniyor ise)
    if (updateDiscountDto.validFrom || updateDiscountDto.validTo) {
      const validFrom = updateDiscountDto.validFrom
        ? new Date(updateDiscountDto.validFrom)
        : existingDiscount.validFrom;
      const validTo = updateDiscountDto.validTo
        ? new Date(updateDiscountDto.validTo)
        : existingDiscount.validTo;

      if (validFrom >= validTo) {
        throw new BadRequestException(
          'Başlangıç tarihi bitiş tarihinden önce olmalıdır',
        );
      }
    }

    // İndirim türü validasyonu
    const newPercentage =
      updateDiscountDto.percentage ?? existingDiscount.percentage;
    const newFixedAmount =
      updateDiscountDto.fixedAmount ?? existingDiscount.fixedAmount;

    if (!newPercentage && !newFixedAmount) {
      throw new BadRequestException(
        'Yüzde indirim veya sabit tutar indiriminden biri belirtilmelidir',
      );
    }

    if (newPercentage && newFixedAmount) {
      throw new BadRequestException(
        'Yüzde indirim ve sabit tutar indirimi aynı anda belirtilemez',
      );
    }

    // İndirim kodu benzersizlik kontrolü (eğer kod güncelleniyor ise)
    if (
      updateDiscountDto.code &&
      updateDiscountDto.code !== existingDiscount.code
    ) {
      const codeExists = await this.prisma.discount.findUnique({
        where: { code: updateDiscountDto.code },
      });

      if (codeExists) {
        throw new ConflictException(
          `"${updateDiscountDto.code}" kodu zaten kullanılmaktadır`,
        );
      }
    }

    try {
      const updatedDiscount = await this.prisma.discount.update({
        where: { id },
        data: {
          ...updateDiscountDto,
          validFrom: updateDiscountDto.validFrom
            ? new Date(updateDiscountDto.validFrom)
            : undefined,
          validTo: updateDiscountDto.validTo
            ? new Date(updateDiscountDto.validTo)
            : undefined,
        },
      });

      // Cache'i temizle
      await this.invalidateDiscountCaches(
        id,
        existingDiscount.code ?? undefined,
      );

      return updatedDiscount;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          throw new ConflictException('İndirim kodu zaten kullanılmaktadır');
        }
      }
      throw error;
    }
  }

  /**
   * İndirimi siler
   * @param id - İndirim ID'si
   * @returns Promise<void>
   */
  async remove(id: number): Promise<void> {
    const existingDiscount = await this.findOne(id);

    // Kullanımda olan indirimleri silmeyi engelle
    const paymentCount = await this.prisma.payment.count({
      where: { discountId: id },
    });

    if (paymentCount > 0) {
      throw new BadRequestException(
        'Bu indirim daha önce kullanıldığı için silinemez. Bunun yerine pasif hale getirebilirsiniz.',
      );
    }

    await this.prisma.discount.delete({
      where: { id },
    });

    // Cache'i temizle
    await this.invalidateDiscountCaches(id, existingDiscount.code ?? undefined);
  }

  /**
   * İndirim kodunu doğrular ve uygular
   * @param validateDiscountDto - Doğrulama verileri
   * @returns Promise<DiscountApplicationResultDto> - Doğrulama sonucu
   */
  async validateAndApplyDiscount(
    validateDiscountDto: ValidateDiscountDto,
  ): Promise<DiscountApplicationResultDto> {
    const { code, totalAmount } = validateDiscountDto;

    // İndirim kodunu bul
    const discount = await this.findByCode(code);

    if (!discount) {
      return {
        isValid: false,
        discountAmount: 0,
        finalAmount: totalAmount ? Number(totalAmount) : 0,
        discount: null,
        message: 'İndirim kodu bulunamadı',
      };
    }

    // Aktif durumu kontrol et
    if (!discount.isActive) {
      return {
        isValid: false,
        discountAmount: 0,
        finalAmount: totalAmount ? Number(totalAmount) : 0,
        discount: null,
        message: 'İndirim kodu pasif durumda',
      };
    }

    // Tarih geçerliliği kontrol et
    const now = new Date();
    if (now < discount.validFrom || now > discount.validTo) {
      return {
        isValid: false,
        discountAmount: 0,
        finalAmount: totalAmount ? Number(totalAmount) : 0,
        discount: null,
        message: 'İndirim kodu geçersiz veya süresi dolmuş',
      };
    }

    // İndirim tutarını hesapla
    let discountAmount = 0;
    const amount = totalAmount ? Number(totalAmount) : 0;

    if (discount.percentage) {
      discountAmount = (amount * Number(discount.percentage)) / 100;
    } else if (discount.fixedAmount) {
      discountAmount = Number(discount.fixedAmount);
    }

    // İndirim tutarı toplam tutardan fazla olamaz
    discountAmount = Math.min(discountAmount, amount);

    const finalAmount = Math.max(0, amount - discountAmount);

    return {
      isValid: true,
      discountAmount,
      finalAmount,
      discount: {
        id: discount.id,
        name: discount.name,
        code: discount.code ?? '',
        percentage: discount.percentage
          ? Number(discount.percentage)
          : undefined,
        fixedAmount: discount.fixedAmount
          ? Number(discount.fixedAmount)
          : undefined,
      },
    };
  }

  /**
   * İndirim kullanım istatistiklerini getirir
   * @param id - İndirim ID'si
   * @returns Promise<{ usageCount: number, totalDiscountAmount: number }>
   */
  async getUsageStatistics(id: number): Promise<{
    usageCount: number;
    totalDiscountAmount: number;
  }> {
    const cacheKey = `discount:stats:${id}`;

    // Cache'den kontrol et
    const cached = await this.cacheManager.get<{
      usageCount: number;
      totalDiscountAmount: number;
    }>(cacheKey);

    if (cached) {
      return cached;
    }

    const stats = await this.prisma.payment.aggregate({
      where: { discountId: id },
      _count: { id: true },
      _sum: { discountAmount: true },
    });

    const result = {
      usageCount: stats._count.id || 0,
      totalDiscountAmount: Number(stats._sum.discountAmount || 0),
    };

    // 10 dakika cache'le
    await this.cacheManager.set(cacheKey, result, 600);

    return result;
  }

  /**
   * Aktif indirimleri listeler
   * @returns Promise<Discount[]> - Aktif indirimler
   */
  async getActiveDiscounts(): Promise<Discount[]> {
    const cacheKey = 'discounts:active';

    // Cache'den kontrol et
    const cached = await this.cacheManager.get<Discount[]>(cacheKey);
    if (cached) {
      return cached;
    }

    const now = new Date();
    const activeDiscounts = await this.prisma.discount.findMany({
      where: {
        isActive: true,
        validFrom: { lte: now },
        validTo: { gte: now },
      },
      orderBy: { createdAt: 'desc' },
    });

    // 5 dakika cache'le
    await this.cacheManager.set(cacheKey, activeDiscounts, 300);

    return activeDiscounts;
  }

  /**
   * İndirim cache'lerini temizler
   * @param id - Opsiyonel indirim ID'si
   * @param code - Opsiyonel indirim kodu
   */
  private async invalidateDiscountCaches(
    id?: number,
    code?: string,
  ): Promise<void> {
    const keysToDelete = [
      'discounts:active',
      'discounts:list:*', // Wildcard pattern
    ];

    if (id) {
      keysToDelete.push(`discount:${id}`, `discount:stats:${id}`);
    }

    if (code) {
      keysToDelete.push(`discount:code:${code.toUpperCase()}`);
    }

    // Cache manager'da wildcard desteği yoksa manuel temizlik
    await Promise.all([
      this.cacheManager.del('discounts:active'),
      id ? this.cacheManager.del(`discount:${id}`) : Promise.resolve(),
      id ? this.cacheManager.del(`discount:stats:${id}`) : Promise.resolve(),
      code
        ? this.cacheManager.del(`discount:code:${code.toUpperCase()}`)
        : Promise.resolve(),
    ]);

    // Liste cache'lerini temizlemek için pattern matching gerekir
    // Bu implementasyon Redis'e özel olabilir, genel cache manager'da olmayabilir
  }
}
