import { Module } from '@nestjs/common';
import { CacheModule as NestCacheModule } from '@nestjs/cache-manager';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { createKeyv } from '@keyv/redis';
import { Keyv } from 'keyv';
import { CacheableMemory } from 'cacheable';

/**
 * Cache modülü - Redis ve memory tabanlı multi-level caching sistemi
 * Bu modül performans optimizasyonu için hem memory hem de Redis caching sağlar
 */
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

        return {
          stores: [
            // Level 1: Memory cache - En hızlı erişim için
            new Keyv({
              store: new CacheableMemory({
                ttl: defaultTtl,
                lruSize: 5000, // Maksimum 5000 item memory'de tutulur
              }),
            }),
            // Level 2: Redis cache - Persistent ve distributed caching için
            createKeyv(redisUrl),
          ],
          ttl: defaultTtl,
        };
      },
      inject: [ConfigService],
    }),
  ],
  exports: [NestCacheModule],
})
export class CacheModule {}
