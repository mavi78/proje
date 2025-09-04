import { Controller, Get, Param, UseInterceptors } from '@nestjs/common';
import { CacheService } from '../cache.service';
import { CacheInvalidationService } from '../cache-invalidation.service';
import { CacheInterceptor } from '../interceptors/cache.interceptor';
import { CacheKey } from '../decorators/cache-key.decorator';
import { CacheTTL } from '../decorators/cache-ttl.decorator';

/**
 * Cache Example Controller
 * Cache sisteminin nasıl kullanılacağını gösteren örnek controller
 * Bu controller sadece örnek amaçlıdır, production'da kullanılmamalıdır
 */
@Controller('cache-example')
export class CacheExampleController {
  constructor(
    private cacheService: CacheService,
    private cacheInvalidationService: CacheInvalidationService,
  ) {}

  /**
   * Cache'li veri getirme örneği
   * Bu endpoint otomatik olarak cache'lenir
   */
  @Get('services')
  @UseInterceptors(CacheInterceptor)
  @CacheKey('services:list')
  @CacheTTL(600) // 10 dakika cache
  async getServices() {
    // Simüle edilmiş veri - gerçek uygulamada database'den gelir
    await this.simulateDelay(1000); // 1 saniye gecikme simülasyonu

    return {
      services: [
        { id: 1, name: 'Saç Kesimi', price: 100, duration: 30 },
        { id: 2, name: 'Saç Boyama', price: 200, duration: 90 },
        { id: 3, name: 'Makyaj', price: 150, duration: 45 },
      ],
      cached: false, // İlk çağrıda false, sonrakiler true olacak
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Kullanıcıya özel cache'li veri örneği
   * URL parametresi cache key'ine dahil edilir
   */
  @Get('user/:id/appointments')
  @UseInterceptors(CacheInterceptor)
  @CacheKey('user:appointments')
  @CacheTTL(300) // 5 dakika cache
  async getUserAppointments(@Param('id') userId: string) {
    await this.simulateDelay(800);

    return {
      userId: parseInt(userId),
      appointments: [
        {
          id: 1,
          service: 'Saç Kesimi',
          date: '2024-01-20',
          time: '10:00',
          status: 'confirmed',
        },
        {
          id: 2,
          service: 'Makyaj',
          date: '2024-01-25',
          time: '14:30',
          status: 'pending',
        },
      ],
      cached: false,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Manuel cache işlemleri örneği
   */
  @Get('manual-cache/:key')
  async manualCacheExample(@Param('key') key: string) {
    // Cache'den veri al
    const cachedData = await this.cacheService.get(`manual:${key}`);

    if (cachedData) {
      return {
        data: cachedData,
        source: 'cache',
        timestamp: new Date().toISOString(),
      };
    }

    // Veri yoksa oluştur ve cache'le
    const newData = {
      key,
      value: `Generated data for ${key}`,
      generatedAt: new Date().toISOString(),
    };

    // 5 dakika cache'le
    await this.cacheService.set(`manual:${key}`, newData, 300);

    return {
      data: newData,
      source: 'database',
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Cache temizleme örneği
   */
  @Get('invalidate/:type')
  async invalidateCache(@Param('type') type: string) {
    switch (type) {
      case 'services':
        await this.cacheInvalidationService.invalidateServiceCache();
        break;
      case 'user':
        await this.cacheInvalidationService.invalidateUserCache(1);
        break;
      case 'appointments':
        await this.cacheInvalidationService.invalidateAppointmentCache(1);
        break;
      case 'all':
        await this.cacheInvalidationService.invalidateAllCache();
        break;
      default:
        return { error: 'Invalid cache type' };
    }

    return {
      message: `${type} cache invalidated successfully`,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Cache istatistikleri örneği
   */
  @Get('stats')
  async getCacheStats() {
    const keys = [
      'services:list',
      'user:1:appointments',
      'manual:test',
      'slots:2024-01-20:1',
    ];

    const stats = await Promise.all(
      keys.map(async (key) => ({
        key,
        exists: await this.cacheService.has(key),
        value: await this.cacheService.get(key),
      })),
    );

    return {
      stats,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Gecikme simülasyonu için yardımcı fonksiyon
   * @param ms - Milisaniye cinsinden gecikme
   */
  private simulateDelay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
