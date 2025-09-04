import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
  Inject,
} from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';

export interface QueryMetrics {
  query: string;
  params: string;
  duration: number;
  timestamp: Date;
}

export interface DatabaseStats {
  totalQueries: number;
  totalQueryTime: number;
  slowQueryCount: number;
  averageQueryTime: number;
  lastUpdated: Date;
}

/**
 * Prisma Service - Veritabanı bağlantısını yönetir
 * PrismaClient'ı extend ederek uygulama genelinde kullanılabilir hale getirir
 * Query performance monitoring ve logging özellikleri içerir
 */
@Injectable()
export class PrismaService
  extends PrismaClient<{
    log: [
      {
        emit: 'event';
        level: 'query';
      },
      {
        emit: 'stdout';
        level: 'error';
      },
      {
        emit: 'stdout';
        level: 'info';
      },
      {
        emit: 'stdout';
        level: 'warn';
      },
    ];
  }>
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);
  private readonly SLOW_QUERY_THRESHOLD = 1000; // 1 saniye

  constructor(@Inject(CACHE_MANAGER) private cacheManager?: Cache) {
    super({
      log: [
        {
          emit: 'event',
          level: 'query',
        },
        {
          emit: 'stdout',
          level: 'error',
        },
        {
          emit: 'stdout',
          level: 'info',
        },
        {
          emit: 'stdout',
          level: 'warn',
        },
      ],
    });

    // Query event listener'ı ekle
    this.$on('query', this.handleQueryEvent.bind(this));
  }

  /**
   * Modül başlatıldığında veritabanı bağlantısını kurar
   */
  async onModuleInit() {
    await this.$connect();
    this.logger.log('✅ Veritabanı bağlantısı kuruldu');

    // Query performance monitoring middleware'ini ekle (Prisma 5+ için client extensions kullanılabilir)
    // this.$use(this.queryPerformanceMiddleware.bind(this));
  }

  /**
   * Modül kapatıldığında veritabanı bağlantısını kapatır
   */
  async onModuleDestroy() {
    await this.$disconnect();
    this.logger.log('🔌 Veritabanı bağlantısı kapatıldı');
  }

  /**
   * Query event handler - Her query için çalışır
   * @param event Query event bilgileri
   */
  private async handleQueryEvent(event: {
    query: string;
    params: string;
    duration: number;
    timestamp?: Date;
  }): Promise<void> {
    try {
      const queryMetrics: QueryMetrics = {
        query: event.query,
        params: event.params,
        duration: event.duration,
        timestamp: new Date(),
      };

      // Slow query detection
      if (event.duration > this.SLOW_QUERY_THRESHOLD) {
        this.logger.warn(
          `🐌 Slow query detected (${event.duration}ms): ${event.query.substring(0, 100)}...`,
        );

        // Slow query'yi cache'e kaydet
        await this.logSlowQuery(queryMetrics);
      }

      // Query metriklerini güncelle
      await this.updateQueryStats(queryMetrics);
    } catch (error) {
      this.logger.error('Error handling query event:', error);
    }
  }

  /**
   * Query performance middleware - Her query öncesi ve sonrası çalışır
   * @param params Query parametreleri
   * @param next Next function
   * @returns Query sonucu
   */
  private async queryPerformanceMiddleware(
    params: { model: string; action: string },
    next: (params: unknown) => Promise<unknown>,
  ): Promise<unknown> {
    const startTime = Date.now();

    try {
      const result = await next(params);
      const duration = Date.now() - startTime;

      // Performance log
      if (duration > 100) {
        // 100ms üzeri logla
        this.logger.debug(
          `Query ${params.model}.${params.action} took ${duration}ms`,
        );
      }

      return result;
    } catch (error) {
      const duration = Date.now() - startTime;
      this.logger.error(
        `Query ${params.model}.${params.action} failed after ${duration}ms: ${error.message}`,
      );
      throw error;
    }
  }

  /**
   * Slow query'leri cache'e kaydeder
   * @param queryMetrics Query metrikleri
   */
  private async logSlowQuery(queryMetrics: QueryMetrics): Promise<void> {
    try {
      if (!this.cacheManager) return;

      const slowQueryKey = `slow_query:${Date.now()}`;
      await this.cacheManager.set(slowQueryKey, queryMetrics, 86400); // 24 saat TTL

      // Slow query sayısını artır
      const slowCountKey = 'slow_query_count';
      const currentCount =
        (await this.cacheManager.get<number>(slowCountKey)) || 0;
      await this.cacheManager.set(slowCountKey, currentCount + 1, 86400);
    } catch (error) {
      this.logger.error('Error logging slow query:', error);
    }
  }

  /**
   * Query istatistiklerini günceller
   * @param queryMetrics Query metrikleri
   */
  private async updateQueryStats(queryMetrics: QueryMetrics): Promise<void> {
    try {
      if (!this.cacheManager) return;

      const statsKey = 'database_performance_stats';
      const existingStats = (await this.cacheManager.get<DatabaseStats>(
        statsKey,
      )) || {
        totalQueries: 0,
        totalQueryTime: 0,
        slowQueryCount: 0,
        averageQueryTime: 0,
        lastUpdated: new Date(),
      };

      // İstatistikleri güncelle
      existingStats.totalQueries += 1;
      existingStats.totalQueryTime += queryMetrics.duration;
      existingStats.averageQueryTime =
        existingStats.totalQueryTime / existingStats.totalQueries;

      if (queryMetrics.duration > this.SLOW_QUERY_THRESHOLD) {
        existingStats.slowQueryCount += 1;
      }

      existingStats.lastUpdated = new Date();

      // Cache'e kaydet
      await this.cacheManager.set(statsKey, existingStats, 3600); // 1 saat TTL
    } catch (error) {
      this.logger.error('Error updating query stats:', error);
    }
  }

  /**
   * Prisma metrics'lerini JSON formatında getirir
   * @returns Prisma metrics
   */
  async getPrismaMetrics(): Promise<any> {
    try {
      if (!this.cacheManager) {
        return {
          totalQueries: 0,
          totalQueryTime: 0,
          slowQueryCount: 0,
          averageQueryTime: 0,
          lastUpdated: new Date(),
        };
      }

      // Prisma Client metrics özelliği henüz stable değil
      // Bu kısım gelecekte $metrics.json() ile değiştirilebilir
      const stats = await this.cacheManager.get<DatabaseStats>(
        'database_performance_stats',
      );
      return (
        stats || {
          totalQueries: 0,
          totalQueryTime: 0,
          slowQueryCount: 0,
          averageQueryTime: 0,
          lastUpdated: new Date(),
        }
      );
    } catch (error) {
      this.logger.error('Error getting Prisma metrics:', error);
      return null;
    }
  }

  /**
   * Son slow query'leri getirir
   * @param limit Limit
   * @returns Slow query'ler
   */
  getRecentSlowQueries(limit: number = 10): QueryMetrics[] {
    try {
      // Cache'den slow query'leri al
      // Bu basit bir implementasyon, production'da daha gelişmiş bir sistem kullanılabilir
      const slowQueries: QueryMetrics[] = [];

      // Son 24 saat içindeki slow query'leri bul
      // Bu kısım gerçek implementasyonda daha verimli olacak
      return slowQueries.slice(0, limit);
    } catch (error) {
      this.logger.error('Error getting recent slow queries:', error);
      return [];
    }
  }
}
