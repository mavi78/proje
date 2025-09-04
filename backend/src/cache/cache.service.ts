import { Injectable, Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';

/**
 * Gelişmiş Cache Service - Multi-level cache işlemlerini yönetir
 * Memory + Redis tabanlı performans optimizasyonu sağlar
 * Context7 dokümantasyonuna göre modern cache-manager kullanır
 */
@Injectable()
export class CacheService {
  // In-memory queue simülasyonu için
  private memoryQueues = new Map<string, string[]>();

  constructor(@Inject(CACHE_MANAGER) private cacheManager: Cache) {}

  /**
   * Cache'e veri ekler - Gelişmiş error handling ile
   * @param key - Cache anahtarı
   * @param value - Cache'lenecek değer
   * @param ttl - Time to live (milliseconds, opsiyonel)
   */
  async set(key: string, value: any, ttl?: number): Promise<void> {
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
   * Cache'den veri alır - Null safety ile
   * @param key - Cache anahtarı
   * @returns Promise<T | null> - Cache'deki değer veya null
   */
  async get<T>(key: string): Promise<T | null> {
    try {
      const value = await this.cacheManager.get<T>(key);
      return value !== undefined ? value : null;
    } catch (error) {
      console.error(`Cache get error for key ${key}:`, error);
      return null;
    }
  }

  /**
   * Cache'den veri siler - Error handling ile
   * @param key - Cache anahtarı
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
   */
  async reset(): Promise<void> {
    // Cache manager'da reset metodu yoksa store'u kullan
    if ('reset' in this.cacheManager) {
      await (this.cacheManager as any).reset();
    } else if ('store' in this.cacheManager && this.cacheManager.store) {
      await (this.cacheManager.store as any).reset?.();
    }
  }

  /**
   * Cache'de anahtar var mı kontrol eder
   * @param key - Cache anahtarı
   * @returns Promise<boolean> - Anahtar var mı?
   */
  async has(key: string): Promise<boolean> {
    try {
      const value = await this.get(key);
      return value !== null && value !== undefined;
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
   * Tüm cache'i temizler - Gelişmiş error handling ile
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
   * Birden fazla anahtarı siler
   * @param keys - Silinecek anahtarlar
   */
  async delMany(keys: string[]): Promise<void> {
    await Promise.all(keys.map((key) => this.del(key)));
  }

  /**
   * Cache anahtarı oluşturur
   * @param prefix - Anahtar öneki
   * @param identifier - Tanımlayıcı
   * @returns string - Oluşturulan anahtar
   */
  generateKey(prefix: string, identifier: string | number): string {
    return `${prefix}:${identifier}`;
  }

  /**
   * Kullanıcı cache anahtarları oluşturur
   * @param userId - Kullanıcı ID'si
   * @param suffix - Anahtar soneki
   * @returns string - Kullanıcı cache anahtarı
   */
  generateUserKey(userId: number, suffix: string): string {
    return this.generateKey('user', `${userId}:${suffix}`);
  }

  /**
   * Randevu cache anahtarları oluşturur
   * @param identifier - Randevu tanımlayıcısı
   * @returns string - Randevu cache anahtarı
   */
  generateAppointmentKey(identifier: string | number): string {
    return this.generateKey('appointment', identifier);
  }

  /**
   * Hizmet cache anahtarları oluşturur
   * @param identifier - Hizmet tanımlayıcısı
   * @returns string - Hizmet cache anahtarı
   */
  generateServiceKey(identifier: string | number): string {
    return this.generateKey('service', identifier);
  }

  /**
   * Mevcut slot cache anahtarları oluşturur
   * @param date - Tarih
   * @param serviceId - Hizmet ID'si
   * @param staffId - Çalışan ID'si (opsiyonel)
   * @returns string - Slot cache anahtarı
   */
  generateSlotsKey(date: string, serviceId: number, staffId?: number): string {
    const suffix = staffId
      ? `${date}:${serviceId}:${staffId}`
      : `${date}:${serviceId}`;
    return this.generateKey('slots', suffix);
  }

  /**
   * Redis list'inin başına eleman ekler (LPUSH)
   * @param key - List anahtarı
   * @param value - Eklenecek değer
   * @returns Promise<number> - List'in yeni uzunluğu
   */
  async lpush(key: string, value: string): Promise<number> {
    const cacheManager = this.cacheManager as any;
    if (
      cacheManager &&
      cacheManager.store &&
      cacheManager.store.client &&
      typeof cacheManager.store.client.lpush === 'function'
    ) {
      return await cacheManager.store.client.lpush(key, value);
    }

    // In-memory fallback: Queue simülasyonu
    if (!this.memoryQueues.has(key)) {
      this.memoryQueues.set(key, []);
    }
    const queue = this.memoryQueues.get(key)!;
    queue.unshift(value); // Başa ekle (LPUSH)
    return queue.length;
  }

  /**
   * Redis list'inin sonundan eleman alır (RPOP)
   * @param key - List anahtarı
   * @returns Promise<string | null> - Alınan değer veya null
   */
  async rpop(key: string): Promise<string | null> {
    const cacheManager = this.cacheManager as any;
    if (
      cacheManager &&
      cacheManager.store &&
      cacheManager.store.client &&
      typeof cacheManager.store.client.rpop === 'function'
    ) {
      return await cacheManager.store.client.rpop(key);
    }

    // In-memory fallback: Queue simülasyonu
    const queue = this.memoryQueues.get(key);
    if (!queue || queue.length === 0) {
      return null;
    }
    return queue.pop() || null; // Sondan al (RPOP)
  }

  /**
   * Redis list'inin uzunluğunu döner (LLEN)
   * @param key - List anahtarı
   * @returns Promise<number> - List uzunluğu
   */
  async llen(key: string): Promise<number> {
    const cacheManager = this.cacheManager as any;
    if (
      cacheManager &&
      cacheManager.store &&
      cacheManager.store.client &&
      typeof cacheManager.store.client.llen === 'function'
    ) {
      return await cacheManager.store.client.llen(key);
    }

    // In-memory fallback: Queue simülasyonu
    const queue = this.memoryQueues.get(key);
    return queue ? queue.length : 0;
  }

  /**
   * Redis list'inin belirli aralığındaki elemanları getirir (LRANGE)
   * @param key - List anahtarı
   * @param start - Başlangıç indeksi
   * @param stop - Bitiş indeksi
   * @returns Promise<string[]> - List elemanları
   */
  async lrange(key: string, start: number, stop: number): Promise<string[]> {
    const cacheManager = this.cacheManager as any;
    if (
      cacheManager &&
      cacheManager.store &&
      cacheManager.store.client &&
      typeof cacheManager.store.client.lrange === 'function'
    ) {
      return await cacheManager.store.client.lrange(key, start, stop);
    }

    // In-memory fallback: Queue simülasyonu
    const queue = this.memoryQueues.get(key);
    if (!queue) {
      return [];
    }

    // Redis LRANGE mantığını simüle et
    const length = queue.length;
    let startIndex = start < 0 ? Math.max(0, length + start) : start;
    let stopIndex = stop < 0 ? Math.max(0, length + stop) : stop;

    startIndex = Math.max(0, Math.min(startIndex, length - 1));
    stopIndex = Math.max(0, Math.min(stopIndex, length - 1));

    if (startIndex > stopIndex) {
      return [];
    }

    return queue.slice(startIndex, stopIndex + 1);
  }

  /**
   * Redis list'ini temizler (DEL)
   * @param key - List anahtarı
   */
  async clearList(key: string): Promise<void> {
    // Memory queue'yu da temizle
    this.memoryQueues.delete(key);
    await this.del(key);
  }

  /**
   * Pattern'e uyan cache anahtarlarını getirir (KEYS)
   * @param pattern - Arama pattern'i (örn: "user:*")
   * @returns Promise<string[]> - Bulunan anahtarlar
   */
  async keys(pattern: string): Promise<string[]> {
    const cacheManager = this.cacheManager as any;
    if (
      cacheManager &&
      cacheManager.store &&
      cacheManager.store.client &&
      typeof cacheManager.store.client.keys === 'function'
    ) {
      return await cacheManager.store.client.keys(pattern);
    }

    // Fallback: Memory cache için basit implementasyon
    // Production'da Redis kullanılması önerilir
    return [];
  }

  /**
   * Pattern'e uyan cache anahtarlarını getirir (alias for keys)
   * @param pattern - Arama pattern'i (örn: "user:*")
   * @returns Promise<string[]> - Bulunan anahtarlar
   */
  async getKeys(pattern: string): Promise<string[]> {
    return this.keys(pattern);
  }

  /**
   * Cache'deki toplam anahtar sayısını getirir
   * @returns Promise<number> - Toplam anahtar sayısı
   */
  async getKeyCount(): Promise<number> {
    try {
      const keys = await this.keys('*');
      return keys.length;
    } catch {
      return 0;
    }
  }

  /**
   * Cache istatistiklerini getirir
   * @returns Promise<object> - Cache istatistikleri
   */
  async getStats(): Promise<any> {
    const cacheManager = this.cacheManager as any;

    try {
      // Redis client'dan istatistikleri al
      if (
        cacheManager &&
        cacheManager.store &&
        cacheManager.store.client &&
        typeof cacheManager.store.client.info === 'function'
      ) {
        const info = await cacheManager.store.client.info('stats');
        return { redis_stats: info };
      }

      // Fallback: Basit istatistikler
      const keyCount = await this.getKeyCount();
      return {
        total_keys: keyCount,
        cache_type: 'memory',
      };
    } catch {
      return {
        error: 'Unable to retrieve cache stats',
        cache_type: 'unknown',
      };
    }
  }
}
