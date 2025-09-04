import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { CacheService } from '../cache/cache.service';

export interface PerformanceMetrics {
  endpoint: string;
  method: string;
  responseTime: number;
  statusCode: number;
  timestamp: Date;
  userAgent?: string;
  ip?: string;
}

/**
 * Performance monitoring middleware
 * HTTP isteklerinin performansını izler ve metrikleri toplar
 */
@Injectable()
export class PerformanceMiddleware implements NestMiddleware {
  private readonly logger = new Logger(PerformanceMiddleware.name);

  constructor(private cacheService: CacheService) {}

  use(req: Request, res: Response, next: NextFunction) {
    const startTime = Date.now();
    const originalSend = res.send;
    const middlewareInstance = this;

    // Response'u intercept et
    res.send = function (body: any) {
      const endTime = Date.now();
      const responseTime = endTime - startTime;

      // Metrics oluştur
      const metrics: PerformanceMetrics = {
        endpoint: req.path,
        method: req.method,
        responseTime,
        statusCode: res.statusCode,
        timestamp: new Date(),
        userAgent: req.get('User-Agent'),
        ip: req.ip || req.connection.remoteAddress,
      };

      // Async olarak metrikleri kaydet
      setImmediate(() => {
        middlewareInstance.saveMetrics(metrics);
      });

      // Orijinal send fonksiyonunu çağır
      return originalSend.call(this, body);
    };

    next();
  }

  /**
   * Metrikleri cache'e kaydeder
   * @param metrics Performance metrikleri
   */
  private async saveMetrics(metrics: PerformanceMetrics): Promise<void> {
    try {
      // Slow query detection (500ms üzeri)
      if (metrics.responseTime > 500) {
        this.logger.warn(
          `Slow request detected: ${metrics.method} ${metrics.endpoint} - ${metrics.responseTime}ms`,
        );
      }

      // Metrikleri cache'e kaydet
      const metricsKey = `performance_metrics:${Date.now()}`;
      await this.cacheService.set(metricsKey, metrics, 3600); // 1 saat TTL

      // Endpoint bazlı istatistikleri güncelle
      await this.updateEndpointStats(metrics);

      // Genel istatistikleri güncelle
      await this.updateGeneralStats(metrics);
    } catch (error) {
      this.logger.error('Error saving performance metrics:', error);
    }
  }

  /**
   * Endpoint bazlı istatistikleri günceller
   * @param metrics Performance metrikleri
   */
  private async updateEndpointStats(
    metrics: PerformanceMetrics,
  ): Promise<void> {
    try {
      const statsKey = `endpoint_stats:${metrics.method}:${metrics.endpoint}`;
      const existingStats = (await this.cacheService.get<any>(statsKey)) || {
        totalRequests: 0,
        totalResponseTime: 0,
        averageResponseTime: 0,
        minResponseTime: Infinity,
        maxResponseTime: 0,
        errorCount: 0,
        lastUpdated: new Date(),
      };

      // İstatistikleri güncelle
      existingStats.totalRequests += 1;
      existingStats.totalResponseTime += metrics.responseTime;
      existingStats.averageResponseTime =
        existingStats.totalResponseTime / existingStats.totalRequests;
      existingStats.minResponseTime = Math.min(
        existingStats.minResponseTime,
        metrics.responseTime,
      );
      existingStats.maxResponseTime = Math.max(
        existingStats.maxResponseTime,
        metrics.responseTime,
      );

      if (metrics.statusCode >= 400) {
        existingStats.errorCount += 1;
      }

      existingStats.lastUpdated = new Date();

      // Cache'e kaydet (24 saat TTL)
      await this.cacheService.set(statsKey, existingStats, 86400);
    } catch (error) {
      this.logger.error('Error updating endpoint stats:', error);
    }
  }

  /**
   * Genel sistem istatistiklerini günceller
   * @param metrics Performance metrikleri
   */
  private async updateGeneralStats(metrics: PerformanceMetrics): Promise<void> {
    try {
      const statsKey = 'general_performance_stats';
      const existingStats = (await this.cacheService.get<any>(statsKey)) || {
        totalRequests: 0,
        totalResponseTime: 0,
        averageResponseTime: 0,
        requestsPerMinute: 0,
        errorRate: 0,
        slowRequestCount: 0,
        lastMinuteRequests: [],
        lastUpdated: new Date(),
      };

      // İstatistikleri güncelle
      existingStats.totalRequests += 1;
      existingStats.totalResponseTime += metrics.responseTime;
      existingStats.averageResponseTime =
        existingStats.totalResponseTime / existingStats.totalRequests;

      // Slow request sayısı
      if (metrics.responseTime > 500) {
        existingStats.slowRequestCount += 1;
      }

      // Son dakika istekleri (RPM hesabı için)
      const now = Date.now();
      existingStats.lastMinuteRequests =
        existingStats.lastMinuteRequests.filter(
          (timestamp: number) => now - timestamp < 60000, // Son 1 dakika
        );
      existingStats.lastMinuteRequests.push(now);
      existingStats.requestsPerMinute = existingStats.lastMinuteRequests.length;

      // Error rate hesabı
      const errorCount = await this.getErrorCount();
      existingStats.errorRate =
        (errorCount / existingStats.totalRequests) * 100;

      existingStats.lastUpdated = new Date();

      // Cache'e kaydet (1 saat TTL)
      await this.cacheService.set(statsKey, existingStats, 3600);
    } catch (error) {
      this.logger.error('Error updating general stats:', error);
    }
  }

  /**
   * Toplam hata sayısını getirir
   * @returns Hata sayısı
   */
  private async getErrorCount(): Promise<number> {
    try {
      const errorCountKey = 'total_error_count';
      return (await this.cacheService.get<number>(errorCountKey)) || 0;
    } catch {
      return 0;
    }
  }
}
