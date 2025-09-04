import { SetMetadata } from '@nestjs/common';

/**
 * Cache Key Decorator - Endpoint için cache anahtarı belirler
 * @param key - Cache anahtarı
 */
export const CacheKey = (key: string) => SetMetadata('cacheKey', key);
