import { Injectable, Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';

/**
 * Cache servisi - Uygulama genelinde cache işlemlerini yönetir
 * Bu servis cache operasyonlarını kolaylaştırmak ve standardize etmek için kullanılır
 */
@Injectable()
export class CacheService {
  constructor(@Inject(CACHE_MANAGER) private cacheManager: Cache) {}

  /**
   * Cache'den veri alır
   * @param key - Cache anahtarı
   * @returns Promise<T | null> - Cache'deki veri veya null
   */
  async get<T>(key: string): Promise<T | null> {
    try {
      const result = await this.cacheManager.get<T>(key);
      return result ?? null;
    } catch (error) {
      console.error(`Cache get error for key ${key}:`, error);
      return null;
    }
  }

  /**
   * Cache'e veri kaydeder
   * @param key - Cache anahtarı
   * @param value - Kaydedilecek veri
   * @param ttl - Time to live (milliseconds), opsiyonel
   * @returns Promise<void>
   */
  async set<T>(key: string, value: T, ttl?: number): Promise<void> {
    try {
      if (ttl !== undefined) {
        await this.cacheManager.set(key, value, ttl);
      } else {
        await this.cacheManager.set(key, value);
      }
    } catch (error) {
      console.error(`Cache set error for key ${key}:`, error);
    }
  }

  /**
   * Cache'den veri siler
   * @param key - Silinecek cache anahtarı
   * @returns Promise<void>
   */
  async del(key: string): Promise<void> {
    try {
      await this.cacheManager.del(key);
    } catch (error) {
      console.error(`Cache delete error for key ${key}:`, error);
    }
  }

  /**
   * Tüm cache'i temizler
   * @returns Promise<void>
   */
  async clear(): Promise<void> {
    try {
      await this.cacheManager.clear();
    } catch (error) {
      console.error('Cache clear error:', error);
    }
  }

  /**
   * Cache anahtarının var olup olmadığını kontrol eder
   * @param key - Kontrol edilecek cache anahtarı
   * @returns Promise<boolean> - Anahtar varsa true, yoksa false
   */
  async has(key: string): Promise<boolean> {
    try {
      const value = await this.cacheManager.get(key);
      return value !== undefined && value !== null;
    } catch (error) {
      console.error(`Cache has error for key ${key}:`, error);
      return false;
    }
  }

  /**
   * Cache'den veri alır, yoksa callback fonksiyonunu çalıştırıp sonucu cache'ler
   * @param key - Cache anahtarı
   * @param callback - Cache miss durumunda çalışacak fonksiyon
   * @param ttl - Time to live (milliseconds), opsiyonel
   * @returns Promise<T> - Cache'deki veya callback'den dönen veri
   */
  async getOrSet<T>(
    key: string,
    callback: () => Promise<T>,
    ttl?: number,
  ): Promise<T> {
    try {
      // Önce cache'den kontrol et
      const cached = await this.get<T>(key);
      if (cached !== null) {
        return cached;
      }

      // Cache miss - callback'i çalıştır ve sonucu cache'le
      const result = await callback();
      await this.set(key, result, ttl);
      return result;
    } catch (error) {
      console.error(`Cache getOrSet error for key ${key}:`, error);
      // Hata durumunda callback'i çalıştır ama cache'leme
      return await callback();
    }
  }

  /**
   * Pattern'e göre cache anahtarlarını siler (Redis specific)
   * @param pattern - Silinecek anahtarların pattern'i (örn: "user:*")
   * @returns Promise<void>
   */
  deleteByPattern(pattern: string): void {
    try {
      // Bu implementasyon Redis store'a özel olabilir
      // Genel cache-manager interface'i pattern silmeyi desteklemeyebilir
      console.warn(`Pattern deletion not implemented for pattern: ${pattern}`);
    } catch (error) {
      console.error(
        `Cache deleteByPattern error for pattern ${pattern}:`,
        error,
      );
    }
  }

  /**
   * Cache istatistiklerini alır (eğer destekleniyorsa)
   * @returns Promise<any> - Cache istatistikleri
   */
  getStats(): any {
    try {
      // Bu implementasyon cache store'a özel olabilir
      return {
        message: 'Cache stats not implemented for current store',
      };
    } catch (error) {
      console.error('Cache getStats error:', error);
      return null;
    }
  }
}
