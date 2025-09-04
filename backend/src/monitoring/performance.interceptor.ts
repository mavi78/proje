import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable, throwError } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { CacheService } from '../cache/cache.service';

export interface RequestMetrics {
  method: string;
  url: string;
  statusCode: number;
  responseTime: number;
  timestamp: Date;
  userAgent?: string;
  ip?: string;
  userId?: number;
  error?: string;
}

/**
 * Performance Interceptor
 * HTTP isteklerinin performansını izler ve metrikleri toplar
 * Interceptor pattern kullanarak tüm request/response cycle'ını monitor eder
 */
@Injectable()
export class PerformanceInterceptor implements NestInterceptor {
  private readonly logger = new Logger(PerformanceInterceptor.name);
  private readonly SLOW_REQUEST_THRESHOLD = 1000; // 1 saniye

  constructor(private cacheService: CacheService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const startTime = Date.now();
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();

    // Request bilgilerini al
    const method = request.method;
    const url = request.url;
    const userAgent = request.get('User-Agent');
    const ip = request.ip || request.connection.remoteAddress;
    const userId = request.user?.id;

    this.logger.debug(`📥 Incoming Request: ${method} ${url}`);

    return next.handle().pipe(
      tap(() => {
        const responseTime = Date.now() - startTime;
        const statusCode = response.statusCode;

        // Metrics oluştur
        const metrics: RequestMetrics = {
          method,
          url,
          statusCode,
          responseTime,
          timestamp: new Date(),
          userAgent,
          ip,
          userId,
        };

        // Slow request detection
        if (responseTime > this.SLOW_REQUEST_THRESHOLD) {
          this.logger.warn(
            `🐌 Slow request detected: ${method} ${url} - ${responseTime}ms`,
          );
        }

        // Success log
        this.logger.debug(
          `📤 Request completed: ${method} ${url} - ${responseTime}ms - ${statusCode}`,
        );

        // Async olarak metrikleri kaydet
        setImmediate(() => {
          void this.saveRequestMetrics(metrics).catch((error) => {
            console.error('Metrics kaydetme hatası:', error);
          });
        });
      }),
      catchError((error) => {
        const responseTime = Date.now() - startTime;
        const statusCode = error.status || 500;

        // Error metrics oluştur
        const errorMetrics: RequestMetrics = {
          method,
          url,
          statusCode,
          responseTime,
          timestamp: new Date(),
          userAgent,
          ip,
          userId,
          error: error.message,
        };

        this.logger.error(
          `❌ Request failed: ${method} ${url} - ${responseTime}ms - ${statusCode} - ${error.message}`,
        );

        // Async olarak error metrikleri kaydet
        setImmediate(() => {
          void this.saveRequestMetrics(errorMetrics).catch((error) => {
            console.error('Error metrics kaydetme hatası:', error);
          });
        });

        return throwError(() => error);
      }),
    );
  }

  /**
   * Request metriklerini cache'e kaydeder
   * @param metrics Request metrikleri
   */
  private async saveRequestMetrics(metrics: RequestMetrics): Promise<void> {
    try {
      // Metrics'i cache'e kaydet
      const metricsKey = `request_metrics:${Date.now()}:${Math.random()}`;
      await this.cacheService.set(metricsKey, metrics, 3600); // 1 saat TTL

      // Endpoint istatistiklerini güncelle
      await this.updateEndpointStats(metrics);

      // Genel istatistikleri güncelle
      await this.updateGeneralStats(metrics);

      // Error tracking
      if (metrics.error) {
        await this.trackError(metrics);
      }
    } catch (error) {
      this.logger.error('Error saving request metrics:', error);
    }
  }

  /**
   * Endpoint bazlı istatistikleri günceller
   * @param metrics Request metrikleri
   */
  private async updateEndpointStats(metrics: RequestMetrics): Promise<void> {
    try {
      const statsKey = `endpoint_stats:${metrics.method}:${metrics.url}`;
      const existingStats = (await this.cacheService.get<any>(statsKey)) || {
        totalRequests: 0,
        totalResponseTime: 0,
        averageResponseTime: 0,
        minResponseTime: Infinity,
        maxResponseTime: 0,
        errorCount: 0,
        successCount: 0,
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
      } else {
        existingStats.successCount += 1;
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
   * @param metrics Request metrikleri
   */
  private async updateGeneralStats(metrics: RequestMetrics): Promise<void> {
    try {
      const statsKey = 'general_performance_stats';
      const existingStats = (await this.cacheService.get<any>(statsKey)) || {
        totalRequests: 0,
        totalResponseTime: 0,
        averageResponseTime: 0,
        requestsPerMinute: 0,
        errorRate: 0,
        slowRequestCount: 0,
        successCount: 0,
        errorCount: 0,
        lastMinuteRequests: [],
        lastUpdated: new Date(),
      };

      // İstatistikleri güncelle
      existingStats.totalRequests += 1;
      existingStats.totalResponseTime += metrics.responseTime;
      existingStats.averageResponseTime =
        existingStats.totalResponseTime / existingStats.totalRequests;

      // Slow request sayısı
      if (metrics.responseTime > this.SLOW_REQUEST_THRESHOLD) {
        existingStats.slowRequestCount += 1;
      }

      // Success/Error count
      if (metrics.statusCode >= 400) {
        existingStats.errorCount += 1;
      } else {
        existingStats.successCount += 1;
      }

      // Error rate hesabı
      existingStats.errorRate =
        (existingStats.errorCount / existingStats.totalRequests) * 100;

      // Son dakika istekleri (RPM hesabı için)
      const now = Date.now();
      existingStats.lastMinuteRequests =
        existingStats.lastMinuteRequests.filter(
          (timestamp: number) => now - timestamp < 60000, // Son 1 dakika
        );
      existingStats.lastMinuteRequests.push(now);
      existingStats.requestsPerMinute = existingStats.lastMinuteRequests.length;

      existingStats.lastUpdated = new Date();

      // Cache'e kaydet (1 saat TTL)
      await this.cacheService.set(statsKey, existingStats, 3600);
    } catch (error) {
      this.logger.error('Error updating general stats:', error);
    }
  }

  /**
   * Error tracking
   * @param metrics Error metrikleri
   */
  private async trackError(metrics: RequestMetrics): Promise<void> {
    try {
      // Error'ı ayrı bir key'de sakla
      const errorKey = `error_log:${Date.now()}:${Math.random()}`;
      await this.cacheService.set(errorKey, metrics, 86400); // 24 saat TTL

      // Error count'u artır
      const errorCountKey = 'total_error_count';
      const currentCount =
        (await this.cacheService.get<number>(errorCountKey)) || 0;
      await this.cacheService.set(errorCountKey, currentCount + 1, 86400);

      // Error type tracking
      const errorTypeKey = `error_type:${metrics.statusCode}`;
      const currentTypeCount =
        (await this.cacheService.get<number>(errorTypeKey)) || 0;
      await this.cacheService.set(errorTypeKey, currentTypeCount + 1, 86400);
    } catch (error) {
      this.logger.error('Error tracking error:', error);
    }
  }
}
