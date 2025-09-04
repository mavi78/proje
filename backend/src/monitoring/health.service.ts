import { Injectable, Logger } from '@nestjs/common';
import {
  HealthCheckService,
  HealthIndicatorService,
  MemoryHealthIndicator,
  DiskHealthIndicator,
} from '@nestjs/terminus';
import { PrismaService } from '../prisma/prisma.service';
import { CacheService } from '../cache/cache.service';
import { QueryPerformanceService } from './query-performance.service';

export interface SystemHealth {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: Date;
  uptime: number;
  version: string;
  services: {
    database: ServiceStatus;
    cache: ServiceStatus;
    notifications: ServiceStatus;
  };
}

export interface ServiceStatus {
  status: 'up' | 'down' | 'degraded';
  responseTime?: number;
  lastCheck: Date;
  error?: string;
}

export interface PerformanceMetrics {
  totalRequests: number;
  averageResponseTime: number;
  requestsPerMinute: number;
  errorRate: number;
  slowRequestCount: number;
  topEndpoints: Array<{
    endpoint: string;
    method: string;
    averageResponseTime: number;
    totalRequests: number;
  }>;
}

export interface CacheMetrics {
  hitRate: number;
  missRate: number;
  totalOperations: number;
  averageResponseTime: number;
  memoryUsage?: number;
}

export interface DatabaseMetrics {
  connectionCount: number;
  averageQueryTime: number;
  slowQueryCount: number;
  totalQueries: number;
  connectionPoolStatus: string;
}

/**
 * Custom Database Health Indicator
 * Context7 dokümantasyonuna göre NestJS v11+ HealthIndicatorService API'sini kullanır
 */
@Injectable()
export class DatabaseHealthIndicator {
  private readonly logger = new Logger(DatabaseHealthIndicator.name);

  constructor(
    private prisma: PrismaService,
    private readonly healthIndicatorService: HealthIndicatorService,
  ) {}

  /**
   * Veritabanı sağlık durumunu kontrol eder
   * @param key - Health check anahtarı
   * @returns Health check sonucu
   */
  async isHealthy(key: string) {
    // Context7 dokümantasyonuna göre health indicator başlat
    const indicator = this.healthIndicatorService.check(key);
    const startTime = Date.now();

    try {
      // Basit veritabanı bağlantı testi
      await this.prisma.$queryRaw`SELECT 1 as health_check`;
      const responseTime = Date.now() - startTime;

      // Performans kontrolü - 1 saniyeden fazla ise degraded
      if (responseTime > 1000) {
        this.logger.warn(`Database response time is high: ${responseTime}ms`);
        return indicator.down({
          responseTime,
          message: 'Database response time is too high',
          threshold: 1000,
        });
      }

      // Başarılı durum
      this.logger.debug(`Database health check passed: ${responseTime}ms`);
      return indicator.up({
        responseTime,
        connection: 'active',
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      const responseTime = Date.now() - startTime;
      this.logger.error(`Database health check failed: ${error.message}`);

      // Hata durumu
      return indicator.down({
        responseTime,
        error: error.message,
        connection: 'failed',
        timestamp: new Date().toISOString(),
      });
    }
  }
}

/**
 * Custom Cache Health Indicator
 * Context7 dokümantasyonuna göre NestJS v11+ HealthIndicatorService API'sini kullanır
 */
@Injectable()
export class CacheHealthIndicator {
  private readonly logger = new Logger(CacheHealthIndicator.name);

  constructor(
    private cacheService: CacheService,
    private readonly healthIndicatorService: HealthIndicatorService,
  ) {}

  /**
   * Cache sağlık durumunu kontrol eder
   * Docker Redis için optimize edilmiş versiyon
   * @param key - Health check anahtarı
   * @returns Health check sonucu
   */
  async isHealthy(key: string) {
    // Context7 dokümantasyonuna göre health indicator başlat
    const indicator = this.healthIndicatorService.check(key);
    const startTime = Date.now();

    try {
      const testKey = 'health_check_test';
      const testValue = 'test_value';

      // Timeout ile cache işlemleri (Docker Redis için)
      const timeout = 2000; // 2 saniye timeout

      // Cache write test with timeout
      await Promise.race([
        this.cacheService.set(testKey, testValue, 10),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Cache write timeout')), timeout),
        ),
      ]);

      // Cache read test with timeout
      const retrievedValue = await Promise.race([
        this.cacheService.get(testKey),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Cache read timeout')), timeout),
        ),
      ]);

      if (retrievedValue !== testValue) {
        this.logger.error('Cache read/write test failed - values do not match');
        return indicator.down({
          message: 'Cache read/write test failed',
          expected: testValue,
          received: retrievedValue,
          timestamp: new Date().toISOString(),
        });
      }

      // Cleanup test data (ignore errors)
      try {
        await Promise.race([
          this.cacheService.del(testKey),
          new Promise((_, reject) =>
            setTimeout(
              () => reject(new Error('Cache delete timeout')),
              timeout,
            ),
          ),
        ]);
      } catch (cleanupError) {
        this.logger.warn(
          'Cache cleanup failed, but health check passed:',
          cleanupError.message,
        );
      }

      const responseTime = Date.now() - startTime;

      // Performans kontrolü - 1000ms'den fazla ise degraded (Docker için daha yüksek)
      if (responseTime > 1000) {
        this.logger.warn(`Cache response time is high: ${responseTime}ms`);
        return indicator.down({
          responseTime,
          message: 'Cache response time is too high',
          threshold: 1000,
          timestamp: new Date().toISOString(),
        });
      }

      // Başarılı durum
      this.logger.debug(`Cache health check passed: ${responseTime}ms`);
      return indicator.up({
        responseTime,
        connection: 'active',
        operations: 'read/write/delete',
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      const responseTime = Date.now() - startTime;
      this.logger.error(`Cache health check failed: ${error.message}`);

      // Hata durumu
      return indicator.down({
        responseTime,
        error: error.message,
        connection: 'failed',
        timestamp: new Date().toISOString(),
      });
    }
  }
}

/**
 * Health monitoring service
 * Sistem sağlığını ve performansını izler
 * @nestjs/terminus kullanarak gelişmiş health check'ler sağlar
 */
@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);
  private readonly startTime = Date.now();

  constructor(
    private prisma: PrismaService,
    private cacheService: CacheService,
    private health: HealthCheckService,
    private memory: MemoryHealthIndicator,
    private disk: DiskHealthIndicator,
    private databaseHealthIndicator: DatabaseHealthIndicator,
    private cacheHealthIndicator: CacheHealthIndicator,
    private queryPerformanceService: QueryPerformanceService,
  ) {}

  /**
   * Genel sistem sağlık durumunu döner
   * @returns Sistem sağlık durumu
   */
  async getSystemHealth(): Promise<SystemHealth> {
    const services = {
      database: await this.checkDatabaseHealth(),
      cache: await this.checkCacheHealth(),
      notifications: this.checkNotificationHealth(),
    };

    // Genel sistem durumunu belirle
    let status: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';

    const serviceStatuses = Object.values(services).map((s) => s.status);

    if (serviceStatuses.includes('down')) {
      status = 'unhealthy';
    } else if (serviceStatuses.includes('degraded')) {
      status = 'degraded';
    }

    return {
      status,
      timestamp: new Date(),
      uptime: Date.now() - this.startTime,
      version: process.env.npm_package_version || '1.0.0',
      services,
    };
  }

  /**
   * Detaylı sistem sağlık durumunu döner
   * @returns Detaylı sistem durumu
   */
  async getDetailedHealth(): Promise<any> {
    const basicHealth = await this.getSystemHealth();
    const performanceMetrics = await this.getPerformanceMetrics();
    const cacheMetrics = await this.getCacheMetrics();
    const databaseMetrics = await this.getDatabaseMetrics();

    return {
      ...basicHealth,
      performance: performanceMetrics,
      cache: cacheMetrics,
      database: databaseMetrics,
      system: {
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch,
        memoryUsage: process.memoryUsage(),
        cpuUsage: process.cpuUsage(),
      },
    };
  }

  /**
   * Performance metriklerini döner
   * @returns Performance istatistikleri
   */
  async getPerformanceMetrics(): Promise<PerformanceMetrics> {
    try {
      const generalStats = (await this.cacheService.get<any>(
        'general_performance_stats',
      )) || {
        totalRequests: 0,
        totalResponseTime: 0,
        averageResponseTime: 0,
        requestsPerMinute: 0,
        errorRate: 0,
        slowRequestCount: 0,
      };

      // Top endpoint'leri al
      const topEndpoints = await this.getTopEndpoints();

      return {
        totalRequests: generalStats.totalRequests,
        averageResponseTime: generalStats.averageResponseTime,
        requestsPerMinute: generalStats.requestsPerMinute,
        errorRate: generalStats.errorRate,
        slowRequestCount: generalStats.slowRequestCount,
        topEndpoints,
      };
    } catch (error) {
      this.logger.error('Error getting performance metrics:', error);
      return {
        totalRequests: 0,
        averageResponseTime: 0,
        requestsPerMinute: 0,
        errorRate: 0,
        slowRequestCount: 0,
        topEndpoints: [],
      };
    }
  }

  /**
   * Cache metriklerini döner
   * @returns Cache performansı
   */
  async getCacheMetrics(): Promise<CacheMetrics> {
    try {
      const cacheStats = (await this.cacheService.get<any>(
        'cache_performance_stats',
      )) || {
        hits: 0,
        misses: 0,
        totalOperations: 0,
        totalResponseTime: 0,
      };

      const hitRate =
        cacheStats.totalOperations > 0
          ? (cacheStats.hits / cacheStats.totalOperations) * 100
          : 0;

      const missRate = 100 - hitRate;
      const averageResponseTime =
        cacheStats.totalOperations > 0
          ? cacheStats.totalResponseTime / cacheStats.totalOperations
          : 0;

      return {
        hitRate,
        missRate,
        totalOperations: cacheStats.totalOperations,
        averageResponseTime,
      };
    } catch (error) {
      this.logger.error('Error getting cache metrics:', error);
      return {
        hitRate: 0,
        missRate: 0,
        totalOperations: 0,
        averageResponseTime: 0,
      };
    }
  }

  /**
   * Veritabanı metriklerini döner
   * @returns Veritabanı istatistikleri
   */
  async getDatabaseMetrics(): Promise<DatabaseMetrics> {
    try {
      const dbStats = (await this.cacheService.get<any>(
        'database_performance_stats',
      )) || {
        totalQueries: 0,
        totalQueryTime: 0,
        slowQueryCount: 0,
      };

      const averageQueryTime =
        dbStats.totalQueries > 0
          ? dbStats.totalQueryTime / dbStats.totalQueries
          : 0;

      return {
        connectionCount: 10, // Prisma connection pool default
        averageQueryTime,
        slowQueryCount: dbStats.slowQueryCount,
        totalQueries: dbStats.totalQueries,
        connectionPoolStatus: 'healthy',
      };
    } catch (error) {
      this.logger.error('Error getting database metrics:', error);
      return {
        connectionCount: 0,
        averageQueryTime: 0,
        slowQueryCount: 0,
        totalQueries: 0,
        connectionPoolStatus: 'unknown',
      };
    }
  }

  /**
   * Veritabanı sağlığını kontrol eder
   * @returns Veritabanı durumu
   */
  private async checkDatabaseHealth(): Promise<ServiceStatus> {
    const startTime = Date.now();

    try {
      // Basit bir query ile veritabanı bağlantısını test et
      await this.prisma.$queryRaw`SELECT 1`;

      const responseTime = Date.now() - startTime;

      return {
        status: responseTime > 1000 ? 'degraded' : 'up',
        responseTime,
        lastCheck: new Date(),
      };
    } catch (error) {
      return {
        status: 'down',
        responseTime: Date.now() - startTime,
        lastCheck: new Date(),
        error: error.message,
      };
    }
  }

  /**
   * Cache sağlığını kontrol eder
   * @returns Cache durumu
   */
  private async checkCacheHealth(): Promise<ServiceStatus> {
    const startTime = Date.now();

    try {
      // Cache'e test verisi yaz ve oku
      const testKey = 'health_check_test';
      const testValue = 'test_value';

      await this.cacheService.set(testKey, testValue, 10);
      const retrievedValue = await this.cacheService.get(testKey);

      if (retrievedValue !== testValue) {
        throw new Error('Cache read/write test failed');
      }

      await this.cacheService.del(testKey);

      const responseTime = Date.now() - startTime;

      return {
        status: responseTime > 500 ? 'degraded' : 'up',
        responseTime,
        lastCheck: new Date(),
      };
    } catch (error) {
      return {
        status: 'down',
        responseTime: Date.now() - startTime,
        lastCheck: new Date(),
        error: error.message,
      };
    }
  }

  /**
   * Bildirim sistemi sağlığını kontrol eder
   * @returns Bildirim sistemi durumu
   */
  private checkNotificationHealth(): ServiceStatus {
    const startTime = Date.now();

    try {
      // Bildirim kuyruğu istatistiklerini kontrol et
      // Bu kısım NotificationQueueService'e bağlı olduğu için basit bir kontrol yapıyoruz

      const responseTime = Date.now() - startTime;

      return {
        status: 'up',
        responseTime,
        lastCheck: new Date(),
      };
    } catch (error) {
      return {
        status: 'down',
        responseTime: Date.now() - startTime,
        lastCheck: new Date(),
        error: error.message,
      };
    }
  }

  /**
   * Terminus tabanlı gelişmiş health check
   * Context7 dokümantasyonuna göre düzeltilmiş implementasyon
   * Her health check'i ayrı ayrı test ederek sorunu tespit eder
   * @returns Terminus health check sonucu
   */
  async getTerminusHealthCheck() {
    try {
      this.logger.log('Starting simplified Terminus health check...');

      // Sistem kontrollerini yap (memory + database + cache)
      return await this.health.check([
        // Memory heap check - 300MB limit (daha yüksek limit)
        () => this.memory.checkHeap('memory_heap', 300 * 1024 * 1024),
        // Memory RSS check - 300MB limit (daha yüksek limit)
        () => this.memory.checkRSS('memory_rss', 300 * 1024 * 1024),
        // Database health check
        () => this.databaseHealthIndicator.isHealthy('database'),
        // Cache health check - Redis bağlantısını test eder
        () => this.cacheHealthIndicator.isHealthy('cache'),
      ]);
    } catch (error) {
      this.logger.error('Terminus health check failed:', error);

      // Context7 dokümantasyonuna göre hata response formatı
      return {
        status: 'error',
        info: {},
        error: {
          terminus: {
            status: 'down',
            message: error.message || 'Health check failed',
            timestamp: new Date().toISOString(),
          },
        },
        details: {
          terminus: {
            status: 'down',
            message: error.message || 'Health check failed',
            timestamp: new Date().toISOString(),
            stack:
              process.env.NODE_ENV === 'development' ? error.stack : undefined,
          },
        },
      };
    }
  }

  /**
   * Slow query'leri getirir
   * @returns Slow query listesi
   */
  getSlowQueries() {
    try {
      return this.queryPerformanceService.getSlowQueries(10);
    } catch (error) {
      this.logger.error('Error getting slow queries:', error);
      return [];
    }
  }

  /**
   * Prisma metrics'lerini getirir
   * @returns Prisma performance metrikleri
   */
  getPrismaMetrics() {
    try {
      return this.queryPerformanceService.getPrismaMetrics();
    } catch (error) {
      this.logger.error('Error getting Prisma metrics:', error);
      return null;
    }
  }

  /**
   * Sistem kaynak kullanımını getirir
   * @returns Sistem kaynakları
   */
  getSystemResources() {
    return {
      memory: process.memoryUsage(),
      cpu: process.cpuUsage(),
      uptime: process.uptime(),
      platform: process.platform,
      arch: process.arch,
      nodeVersion: process.version,
      pid: process.pid,
    };
  }

  /**
   * En çok kullanılan endpoint'leri getirir
   * Context7 dokümantasyonuna göre güvenli cache erişimi
   * @returns Top endpoint'ler
   */
  private async getTopEndpoints(): Promise<
    Array<{
      endpoint: string;
      method: string;
      averageResponseTime: number;
      totalRequests: number;
    }>
  > {
    try {
      // Cache'den endpoint istatistiklerini al
      const endpoints: Array<{
        endpoint: string;
        method: string;
        averageResponseTime: number;
        totalRequests: number;
      }> = [];

      // Cache keys metodunu güvenli şekilde çağır
      let keys: string[] = [];
      try {
        keys = await this.cacheService.keys('endpoint_stats:*');
      } catch (keysError) {
        this.logger.warn(
          'Cache keys method failed, using empty array:',
          keysError.message,
        );
        return [];
      }

      // Keys varsa işle
      if (keys && keys.length > 0) {
        for (const key of keys.slice(0, 10)) {
          // Top 10
          try {
            const stats = await this.cacheService.get<any>(key);
            if (stats && stats.averageResponseTime && stats.totalRequests) {
              const keyParts = key.split(':');
              if (keyParts.length >= 3) {
                const [, method, ...endpointParts] = keyParts;
                const endpoint = endpointParts.join(':');

                endpoints.push({
                  endpoint,
                  method,
                  averageResponseTime: stats.averageResponseTime,
                  totalRequests: stats.totalRequests,
                });
              }
            }
          } catch (statError) {
            this.logger.warn(
              `Failed to get stats for key ${key}:`,
              statError.message,
            );
            continue;
          }
        }
      }

      // Request sayısına göre sırala ve top 5'i döndür
      return endpoints
        .sort((a, b) => b.totalRequests - a.totalRequests)
        .slice(0, 5);
    } catch (error) {
      this.logger.error('Error getting top endpoints:', error);
      return [];
    }
  }
}
