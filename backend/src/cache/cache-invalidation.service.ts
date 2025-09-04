import { Injectable } from '@nestjs/common';
import { CacheService } from './cache.service';

/**
 * Cache Invalidation Service - Cache temizleme işlemlerini yönetir
 * İlgili veriler değiştiğinde cache'i temizler
 */
@Injectable()
export class CacheInvalidationService {
  constructor(private cacheService: CacheService) {}

  /**
   * Kullanıcı ile ilgili tüm cache'leri temizler
   * @param userId - Kullanıcı ID'si
   */
  async invalidateUserCache(userId: number): Promise<void> {
    const keys = [
      this.cacheService.generateUserKey(userId, 'profile'),
      this.cacheService.generateUserKey(userId, 'appointments'),
      this.cacheService.generateUserKey(userId, 'reviews'),
    ];

    await this.cacheService.delMany(keys);
  }

  /**
   * Randevu ile ilgili cache'leri temizler
   * @param appointmentId - Randevu ID'si
   * @param userId - Kullanıcı ID'si (opsiyonel)
   * @param staffId - Çalışan ID'si (opsiyonel)
   */
  async invalidateAppointmentCache(
    appointmentId: number,
    userId?: number,
    staffId?: number,
  ): Promise<void> {
    const keys = [
      this.cacheService.generateAppointmentKey(appointmentId),
      'appointments:list',
      'appointments:pending',
      'appointments:today',
    ];

    // Kullanıcı cache'lerini temizle
    if (userId) {
      keys.push(this.cacheService.generateUserKey(userId, 'appointments'));
    }

    // Çalışan cache'lerini temizle
    if (staffId) {
      keys.push(
        this.cacheService.generateKey('staff', `${staffId}:appointments`),
        this.cacheService.generateKey('staff', `${staffId}:schedule`),
      );
    }

    await this.cacheService.delMany(keys);
  }

  /**
   * Hizmet ile ilgili cache'leri temizler
   * @param serviceId - Hizmet ID'si
   */
  async invalidateServiceCache(serviceId?: number): Promise<void> {
    const keys = ['services:list', 'services:active'];

    if (serviceId) {
      keys.push(this.cacheService.generateServiceKey(serviceId));
    }

    await this.cacheService.delMany(keys);
  }

  /**
   * Mevcut slot cache'lerini temizler
   * @param date - Tarih (opsiyonel)
   * @param serviceId - Hizmet ID'si (opsiyonel)
   * @param staffId - Çalışan ID'si (opsiyonel)
   */
  async invalidateSlotsCache(
    date?: string,
    serviceId?: number,
    staffId?: number,
  ): Promise<void> {
    if (date && serviceId) {
      // Spesifik slot cache'ini temizle
      const key = this.cacheService.generateSlotsKey(date, serviceId, staffId);
      await this.cacheService.del(key);
    } else {
      // Tüm slot cache'lerini temizle (pattern matching gerekebilir)
      // Bu durumda Redis KEYS komutu kullanılabilir, ancak performans için dikkatli olunmalı
      console.warn(
        "Tüm slot cache'leri temizleniyor - performans etkisi olabilir",
      );
    }
  }

  /**
   * Çalışan ile ilgili cache'leri temizler
   * @param staffId - Çalışan ID'si
   */
  async invalidateStaffCache(staffId: number): Promise<void> {
    const keys = [
      this.cacheService.generateKey('staff', staffId),
      this.cacheService.generateKey('staff', `${staffId}:appointments`),
      this.cacheService.generateKey('staff', `${staffId}:schedule`),
      this.cacheService.generateKey('staff', `${staffId}:availability`),
      'staff:list',
      'staff:active',
    ];

    await this.cacheService.delMany(keys);
  }

  /**
   * Galeri ile ilgili cache'leri temizler
   */
  async invalidateGalleryCache(): Promise<void> {
    const keys = [
      'gallery:images',
      'gallery:videos',
      'gallery:all',
      'gallery:active',
    ];

    await this.cacheService.delMany(keys);
  }

  /**
   * İnceleme ile ilgili cache'leri temizler
   * @param userId - Kullanıcı ID'si (opsiyonel)
   */
  async invalidateReviewCache(userId?: number): Promise<void> {
    const keys = ['reviews:list', 'reviews:approved', 'reviews:stats'];

    if (userId) {
      keys.push(this.cacheService.generateUserKey(userId, 'reviews'));
    }

    await this.cacheService.delMany(keys);
  }

  /**
   * Dashboard istatistikleri cache'lerini temizler
   */
  async invalidateDashboardCache(): Promise<void> {
    const keys = [
      'dashboard:stats',
      'dashboard:today',
      'dashboard:weekly',
      'dashboard:monthly',
    ];

    await this.cacheService.delMany(keys);
  }

  /**
   * Tüm cache'i temizler (dikkatli kullanın!)
   */
  async invalidateAllCache(): Promise<void> {
    console.warn('Tüm cache temizleniyor!');
    await this.cacheService.reset();
  }
}
