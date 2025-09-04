import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { CacheService } from '../cache/cache.service';

export interface CacheOperationMetrics {
  operation: 'get' | 'set' | 'del' | 'hit' | 'miss';
  key: string;
  responseTime: number;
  timestamp: Date;
  success: boolean;
  error?: string;
}

/**
 * Cache Monitoring Interceptor
 * Cache işlemlerini izler ve hit/miss oranlarını takip eder
 */
@Injectable()
export class CacheMonitoringInterceptor implements NestInterceptor {
  private readonly logger = new Logger(CacheMonitoringInterceptor.name);

  constructor(private cacheService: CacheService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const startTime = Date.now();

    return next.handle().pipe(
      tap((_result) => {
        const responseTime = Date.now() - startTime;

        // Cache operation detection (bu basit bir örnek)
        // Gerçek implementasyonda cache service'i wrap etmek daha iyi olur
        void this.updateCacheStats(responseTime, true).catch((error) => {
          this.logger.error('Error updating cache stats:', error);
        });
      }),
    );
  }

  /**
   * Cache istatistiklerini günceller
   * @param responseTime Response süresi
   * @param success İşlem başarılı mı
   */
  private async updateCacheStats(
    responseTime: number,
    success: boolean,
  ): Promise<void> {
    try {
      const statsKey = 'cache_performance_stats';
      const existingStats = (await this.cacheService.get<any>(statsKey)) || {
        hits: 0,
        misses: 0,
        totalOperations: 0,
        totalResponseTime: 0,
        averageResponseTime: 0,
        errorCount: 0,
        lastUpdated: new Date(),
      };

      existingStats.totalOperations += 1;
      existingStats.totalResponseTime += responseTime;
      existingStats.averageResponseTime =
        existingStats.totalResponseTime / existingStats.totalOperations;

      if (success) {
        existingStats.hits += 1;
      } else {
        existingStats.misses += 1;
        existingStats.errorCount += 1;
      }

      existingStats.lastUpdated = new Date();

      await this.cacheService.set(statsKey, existingStats, 3600); // 1 saat TTL
    } catch (error) {
      this.logger.error('Error updating cache performance stats:', error);
    }
  }

  /**
   * Cache operation'ını loglar
   * @param metrics Cache operation metrikleri
   */
  async logCacheOperation(metrics: CacheOperationMetrics): Promise<void> {
    try {
      // Cache operation'ını kaydet
      const operationKey = `cache_operation:${Date.now()}:${Math.random()}`;
      await this.cacheService.set(operationKey, metrics, 3600); // 1 saat TTL

      // İstatistikleri güncelle
      await this.updateCacheOperationStats(metrics);

      // Slow cache operation detection
      if (metrics.responseTime > 100) {
        this.logger.warn(
          `🐌 Slow cache operation: ${metrics.operation} ${metrics.key} - ${metrics.responseTime}ms`,
        );
      }
    } catch (error) {
      this.logger.error('Error logging cache operation:', error);
    }
  }

  /**
   * Cache operation istatistiklerini günceller
   * @param metrics Cache operation metrikleri
   */
  private async updateCacheOperationStats(
    metrics: CacheOperationMetrics,
  ): Promise<void> {
    try {
      const statsKey = `cache_operation_stats:${metrics.operation}`;
      const existingStats = (await this.cacheService.get<any>(statsKey)) || {
        totalOperations: 0,
        totalResponseTime: 0,
        averageResponseTime: 0,
        successCount: 0,
        errorCount: 0,
        lastUpdated: new Date(),
      };

      existingStats.totalOperations += 1;
      existingStats.totalResponseTime += metrics.responseTime;
      existingStats.averageResponseTime =
        existingStats.totalResponseTime / existingStats.totalOperations;

      if (metrics.success) {
        existingStats.successCount += 1;
      } else {
        existingStats.errorCount += 1;
      }

      existingStats.lastUpdated = new Date();

      await this.cacheService.set(statsKey, existingStats, 86400); // 24 saat TTL
    } catch (error) {
      this.logger.error('Error updating cache operation stats:', error);
    }
  }
}

/**
 * Cache Service Wrapper
 * CacheService'i wrap ederek tüm cache işlemlerini monitor eder
 */
@Injectable()
export class MonitoredCacheService {
  private readonly logger = new Logger(MonitoredCacheService.name);

  constructor(
    private cacheService: CacheService,
    private cacheMonitoring: CacheMonitoringInterceptor,
  ) {}

  /**
   * Monitored cache get operation
   * @param key Cache anahtarı
   * @returns Cache değeri
   */
  async get<T>(key: string): Promise<T | undefined> {
    const startTime = Date.now();
    let success = false;
    let error: string | undefined;

    try {
      const result = await this.cacheService.get<T>(key);
      success = result !== undefined;

      const metrics: CacheOperationMetrics = {
        operation: success ? 'hit' : 'miss',
        key,
        responseTime: Date.now() - startTime,
        timestamp: new Date(),
        success,
      };

      await this.cacheMonitoring.logCacheOperation(metrics);
      return result ?? undefined;
    } catch (err) {
      error = err.message;
      success = false;

      const metrics: CacheOperationMetrics = {
        operation: 'get',
        key,
        responseTime: Date.now() - startTime,
        timestamp: new Date(),
        success,
        error,
      };

      await this.cacheMonitoring.logCacheOperation(metrics);
      throw err;
    }
  }

  /**
   * Monitored cache set operation
   * @param key Cache anahtarı
   * @param value Cache değeri
   * @param ttl TTL (opsiyonel)
   */
  async set(key: string, value: any, ttl?: number): Promise<void> {
    const startTime = Date.now();
    let success = false;
    let error: string | undefined;

    try {
      await this.cacheService.set(key, value, ttl);
      success = true;

      const metrics: CacheOperationMetrics = {
        operation: 'set',
        key,
        responseTime: Date.now() - startTime,
        timestamp: new Date(),
        success,
      };

      await this.cacheMonitoring.logCacheOperation(metrics);
    } catch (err) {
      error = err.message;
      success = false;

      const metrics: CacheOperationMetrics = {
        operation: 'set',
        key,
        responseTime: Date.now() - startTime,
        timestamp: new Date(),
        success,
        error,
      };

      await this.cacheMonitoring.logCacheOperation(metrics);
      throw err;
    }
  }

  /**
   * Monitored cache delete operation
   * @param key Cache anahtarı
   */
  async del(key: string): Promise<void> {
    const startTime = Date.now();
    let success = false;
    let error: string | undefined;

    try {
      await this.cacheService.del(key);
      success = true;

      const metrics: CacheOperationMetrics = {
        operation: 'del',
        key,
        responseTime: Date.now() - startTime,
        timestamp: new Date(),
        success,
      };

      await this.cacheMonitoring.logCacheOperation(metrics);
    } catch (err) {
      error = err.message;
      success = false;

      const metrics: CacheOperationMetrics = {
        operation: 'del',
        key,
        responseTime: Date.now() - startTime,
        timestamp: new Date(),
        success,
        error,
      };

      await this.cacheMonitoring.logCacheOperation(metrics);
      throw err;
    }
  }

  /**
   * Diğer cache service metodlarını proxy et
   */
  async has(key: string): Promise<boolean> {
    return this.cacheService.has(key);
  }

  async reset(): Promise<void> {
    return this.cacheService.reset();
  }

  generateKey(prefix: string, identifier: string | number): string {
    return this.cacheService.generateKey(prefix, identifier);
  }

  generateUserKey(userId: number, suffix: string): string {
    return this.cacheService.generateUserKey(userId, suffix);
  }

  generateAppointmentKey(identifier: string | number): string {
    return this.cacheService.generateAppointmentKey(identifier);
  }

  generateServiceKey(identifier: string | number): string {
    return this.cacheService.generateServiceKey(identifier);
  }

  generateSlotsKey(date: string, serviceId: number, staffId?: number): string {
    return this.cacheService.generateSlotsKey(date, serviceId, staffId);
  }
}
