import { SetMetadata } from '@nestjs/common';

/**
 * Cache TTL Decorator - Cache için TTL (Time To Live) belirler
 * @param ttl - TTL süresi (saniye)
 */
export const CacheTTL = (ttl: number) => SetMetadata('cacheTTL', ttl);
