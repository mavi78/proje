import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CacheService } from '../cache/cache.service';

/**
 * Query metrikleri interface'i
 */
export interface QueryMetrics {
  query: string;
  params?: string;
  duration: number;
  timestamp: Date;
  model?: string;
  action?: string;
  isSlowQuery: boolean;
}

/**
 * Query Performance Monitoring Service
 * Veritabanı sorgu performansını izler ve raporlar
 */
@Injectable()
export class QueryPerformanceService {
  private readonly logger = new Logger(QueryPerformanceService.name);
  private readonly SLOW_QUERY_THRESHOLD = 1000; // 1 saniye
  private readonly VERY_SLOW_QUERY_THRESHOLD = 5000; // 5 saniye

  constructor(
    private readonly prismaService: PrismaService,
    private readonly cacheService: CacheService,
  ) {
    this.setupPrismaMiddleware();
  }

  /**
   * Prisma middleware'ini kurar
   * Not: Prisma v5+ için $use middleware deprecated oldu
   * TODO: Prisma Client Extensions ile yeniden implement edilecek
   */
  private setupPrismaMiddleware(): void {
    this.logger.warn(
      'Prisma middleware setup disabled - needs migration to Client Extensions',
    );
  }

  /**
   * Query metriklerini kaydeder
   * @param metrics Query metrikleri
   * @param error Hata mesajı (opsiyonel)
   */
  private async saveQueryMetrics(
    metrics: QueryMetrics,
    error?: string,
  ): Promise<void> {
    try {
      // Slow query'leri ayrı olarak kaydet
      if (metrics.isSlowQuery) {
        const slowQueryKey = `slow_query:${Date.now()}`;
        await this.cacheService.set(slowQueryKey, { ...metrics, error }, 86400); // 24 saat
      }

      // Genel istatistikleri güncelle
      await this.updateQueryStats(metrics);
    } catch (error) {
      this.logger.error('Error saving query metrics:', error);
    }
  }

  /**
   * Query istatistiklerini günceller
   * @param metrics Query metrikleri
   */
  private async updateQueryStats(metrics: QueryMetrics): Promise<void> {
    try {
      const statsKey = 'query_performance_stats';
      const existingStats = (await this.cacheService.get<any>(statsKey)) || {
        totalQueries: 0,
        totalDuration: 0,
        averageDuration: 0,
        slowQueryCount: 0,
        lastUpdated: new Date(),
      };

      // İstatistikleri güncelle
      existingStats.totalQueries += 1;
      existingStats.totalDuration += metrics.duration;
      existingStats.averageDuration =
        existingStats.totalDuration / existingStats.totalQueries;

      if (metrics.isSlowQuery) {
        existingStats.slowQueryCount += 1;
      }

      existingStats.lastUpdated = new Date();

      // Cache'e kaydet (1 saat TTL)
      await this.cacheService.set(statsKey, existingStats, 3600);
    } catch (error) {
      this.logger.error('Error updating query stats:', error);
    }
  }

  /**
   * Query performans istatistiklerini getirir
   * @returns Promise<any> - Performans istatistikleri
   */
  async getQueryPerformanceStats(): Promise<any> {
    try {
      const stats = await this.cacheService.get('query_performance_stats');
      return (
        stats || {
          totalQueries: 0,
          totalDuration: 0,
          averageDuration: 0,
          slowQueryCount: 0,
          lastUpdated: null,
        }
      );
    } catch (error) {
      this.logger.error('Error getting query performance stats:', error);
      return null;
    }
  }

  /**
   * Yavaş sorguları getirir
   * @param limit Maksimum kayıt sayısı
   * @returns Promise<QueryMetrics[]> - Yavaş sorgular
   */
  getSlowQueries(limit: number = 50): QueryMetrics[] {
    try {
      // Bu method cache service'in getKeys method'una ihtiyaç duyuyor
      // Şimdilik boş array döndürüyoruz
      this.logger.warn(
        `getSlowQueries method needs cache service getKeys implementation (limit: ${limit})`,
      );
      return [];
    } catch (error) {
      this.logger.error('Error getting slow queries:', error);
      return [];
    }
  }

  /**
   * Prisma metriklerini getirir
   * @returns Promise<any> - Prisma metrikleri
   */
  getPrismaMetrics(): any {
    try {
      // Prisma metrics feature flag kontrolü
      // Not: Prisma v5+ ile metrics API değişti
      this.logger.warn('Prisma metrics API needs update for v5+');
      return {
        message: 'Prisma metrics not available - needs v5+ implementation',
        timestamp: new Date(),
      };
    } catch (error) {
      this.logger.error('Error getting Prisma metrics:', error);
      return null;
    }
  }

  /**
   * Performans raporu oluşturur
   * @returns Promise<any> - Detaylı performans raporu
   */
  async getPerformanceReport(): Promise<any> {
    try {
      const queryStats = await this.getQueryPerformanceStats();
      const slowQueries = this.getSlowQueries(10);

      return {
        summary: queryStats,
        topSlowQueries: slowQueries,
        generatedAt: new Date(),
      };
    } catch (error) {
      this.logger.error('Error generating performance report:', error);
      return null;
    }
  }
}
