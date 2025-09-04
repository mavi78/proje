import { SetMetadata } from '@nestjs/common';

// Metadata key'leri
export const CACHE_KEY_METADATA = 'cache:key';
export const CACHE_TTL_METADATA = 'cache:ttl';
export const CACHE_INVALIDATE_METADATA = 'cache:invalidate';

/**
 * Custom cache key decorator
 * Belirli bir method için özel cache key tanımlar
 * @param key - Kullanılacak cache key
 */
export const CacheKey = (key: string) => SetMetadata(CACHE_KEY_METADATA, key);

/**
 * Custom cache TTL decorator
 * Belirli bir method için özel TTL (Time To Live) tanımlar
 * @param ttl - TTL değeri (milliseconds)
 */
export const CacheTTL = (ttl: number) => SetMetadata(CACHE_TTL_METADATA, ttl);

/**
 * Cache invalidation decorator
 * Method çalıştıktan sonra belirtilen pattern'lere göre cache'i temizler
 * @param patterns - Temizlenecek cache pattern'leri
 */
export const CacheInvalidate = (patterns: string[]) =>
  SetMetadata(CACHE_INVALIDATE_METADATA, patterns);

/**
 * Composite cache decorator - Hem key hem TTL'yi birlikte set eder
 * @param key - Cache key
 * @param ttl - TTL değeri (milliseconds)
 */
export const Cache = (key: string, ttl?: number) => {
  return (target: any, propertyKey: string, descriptor: PropertyDescriptor) => {
    SetMetadata(CACHE_KEY_METADATA, key)(target, propertyKey, descriptor);
    if (ttl !== undefined) {
      SetMetadata(CACHE_TTL_METADATA, ttl)(target, propertyKey, descriptor);
    }
  };
};

/**
 * No cache decorator - Bu method'u cache'leme
 */
export const NoCache = () => SetMetadata('no-cache', true);

// Backward compatibility için eski decorator'ları da export et
export const cacheKey = CacheKey;
export const cacheTTL = CacheTTL;
