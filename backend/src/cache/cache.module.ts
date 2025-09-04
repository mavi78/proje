import { Module, Global } from '@nestjs/common';
import { CacheModule as NestCacheModule } from '@nestjs/cache-manager';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { createKeyv } from '@keyv/redis';
import { Keyv } from 'keyv';
import { CacheableMemory } from 'cacheable';
import { CacheService } from './cache.service';
import { CacheInvalidationService } from './cache-invalidation.service';
import { CacheInterceptor } from './interceptors/cache.interceptor';
import { CacheInvalidationInterceptor } from './interceptors/cache-invalidation.interceptor';

/**
 * Gelişmiş Cache Module - Multi-level caching infrastructure
 * Memory + Redis tabanlı performans optimizasyonu sağlar
 * Context7 dokümantasyonuna göre modern NestJS cache-manager kullanır
 */
@Global()
@Module({
  imports: [
    NestCacheModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => {
        const redisUrl = configService.get<string>(
          'REDIS_URL',
          'redis://localhost:6379',
        );
        const defaultTtl = configService.get<number>('CACHE_TTL', 300000); // 5 dakika default
        const memoryLruSize = configService.get<number>(
          'CACHE_MEMORY_LRU_SIZE',
          5000,
        );

        try {
          console.log('🚀 Initializing multi-level cache infrastructure...');

          return {
            stores: [
              // Level 1: Memory cache - En hızlı erişim için
              new Keyv({
                store: new CacheableMemory({
                  ttl: defaultTtl,
                  lruSize: memoryLruSize, // Maksimum item sayısı memory'de
                }),
              }),
              // Level 2: Redis cache - Persistent ve distributed caching için
              createKeyv(redisUrl),
            ],
            ttl: defaultTtl,
            isGlobal: true,
          };
        } catch (error: any) {
          console.warn(
            '⚠️  Redis bağlantısı kurulamadı, sadece in-memory cache kullanılıyor:',
            error?.message,
          );

          // Fallback: Sadece in-memory cache
          return {
            stores: [
              new Keyv({
                store: new CacheableMemory({
                  ttl: defaultTtl,
                  lruSize: memoryLruSize,
                }),
              }),
            ],
            ttl: defaultTtl,
            isGlobal: true,
          };
        }
      },
      inject: [ConfigService],
    }),
  ],
  providers: [
    CacheService,
    CacheInvalidationService,
    CacheInterceptor,
    CacheInvalidationInterceptor,
  ],
  exports: [
    NestCacheModule,
    CacheService,
    CacheInvalidationService,
    CacheInterceptor,
    CacheInvalidationInterceptor,
  ],
})
export class CacheModule {}
