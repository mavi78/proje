import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { TerminusModule } from '@nestjs/terminus';
import { HttpModule } from '@nestjs/axios';
import { HealthController } from './health.controller';
import {
  HealthService,
  DatabaseHealthIndicator,
  CacheHealthIndicator,
} from './health.service';
import { PerformanceMiddleware } from './performance.middleware';
import { PerformanceInterceptor } from './performance.interceptor';
import {
  CacheMonitoringInterceptor,
  MonitoredCacheService,
} from './cache-monitoring.interceptor';
import { QueryPerformanceService } from './query-performance.service';
import { PerformanceBenchmarkService } from './performance.benchmark';
import { PrismaModule } from '../prisma/prisma.module';
import { CacheModule } from '../cache/cache.module';

/**
 * Monitoring modülü
 * Sistem performansı ve sağlık kontrolü için gerekli servisleri içerir
 * @nestjs/terminus ile gelişmiş health check desteği
 * Performance ve cache monitoring interceptor'ları içerir
 */
@Module({
  imports: [
    TerminusModule.forRoot({
      errorLogStyle: 'pretty', // Hata loglarını güzel formatta göster
      gracefulShutdownTimeoutMs: 1000, // Graceful shutdown timeout
    }),
    HttpModule,
    PrismaModule,
    CacheModule,
  ],
  controllers: [HealthController],
  providers: [
    HealthService,
    DatabaseHealthIndicator,
    CacheHealthIndicator,
    PerformanceMiddleware,
    PerformanceInterceptor,
    CacheMonitoringInterceptor,
    MonitoredCacheService,
    QueryPerformanceService,
    PerformanceBenchmarkService,
    {
      provide: APP_INTERCEPTOR,
      useClass: PerformanceInterceptor,
    },
  ],
  exports: [
    HealthService,
    PerformanceMiddleware,
    PerformanceInterceptor,
    CacheMonitoringInterceptor,
    MonitoredCacheService,
    QueryPerformanceService,
    PerformanceBenchmarkService,
  ],
})
export class MonitoringModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Performance middleware'ini tüm route'lara uygula
    consumer.apply(PerformanceMiddleware).forRoutes('*');
  }
}
