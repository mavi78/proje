import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CacheModule as NestCacheModule } from '@nestjs/cache-manager';
import { TerminusModule } from '@nestjs/terminus';
import { HttpModule } from '@nestjs/axios';
import { PrismaService } from './prisma/prisma.service';
import { CacheService } from './cache/cache.service';
import { HealthService } from './monitoring/health.service';
import { HealthController } from './monitoring/health.controller';

/**
 * Test App Module - Test ortamı için basitleştirilmiş module
 * Cache ve diğer bağımlılıkları test için yapılandırır
 */
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    // Test için basit in-memory cache
    NestCacheModule.registerAsync({
      useFactory: () => ({
        ttl: 300,
        max: 100,
        isGlobal: true,
      }),
    }),
    TerminusModule,
    HttpModule,
  ],
  controllers: [HealthController],
  providers: [PrismaService, CacheService, HealthService],
  exports: [PrismaService, CacheService, HealthService],
})
export class TestAppModule {}
