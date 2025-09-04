import { Controller, Get, Query, Post } from '@nestjs/common';
import { HealthCheck } from '@nestjs/terminus';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { Public } from '../auth/decorators/public.decorator';
import { HealthService } from './health.service';
import { PerformanceBenchmarkService } from './performance.benchmark';

/**
 * Health check controller
 * Sistem sağlığını kontrol eden endpoint'ler
 * @nestjs/terminus ile gelişmiş health check desteği
 */
@ApiTags('health')
@Controller({ path: 'health', version: '1' })
export class HealthController {
  constructor(
    private healthService: HealthService,
    private benchmarkService: PerformanceBenchmarkService,
  ) {}

  /**
   * Ana sistem sağlık kontrolü
   * @returns Sistem sağlık durumu
   */
  @Public()
  @Get()
  @ApiOperation({
    summary: 'Sistem sağlık kontrolü',
    description: 'Ana sistem sağlık durumu ve temel bileşen kontrolü',
  })
  @ApiResponse({
    status: 200,
    description: 'Sistem sağlıklı durumda',
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', example: 'ok' },
        timestamp: { type: 'string', format: 'date-time' },
        uptime: { type: 'number', example: 3600 },
        version: { type: 'string', example: '1.0.0' },
        services: {
          type: 'object',
          properties: {
            database: {
              type: 'object',
              properties: {
                status: { type: 'string', example: 'up' },
                responseTime: { type: 'number', example: 25 },
              },
            },
            cache: {
              type: 'object',
              properties: {
                status: { type: 'string', example: 'up' },
                responseTime: { type: 'number', example: 15 },
              },
            },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 503,
    description: 'Sistem sağlıksız durumda',
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', example: 'error' },
        timestamp: { type: 'string', format: 'date-time' },
        services: {
          type: 'object',
          properties: {
            database: {
              type: 'object',
              properties: {
                status: { type: 'string', example: 'down' },
                error: { type: 'string', example: 'Connection failed' },
              },
            },
          },
        },
      },
    },
  })
  getHealth() {
    try {
      return {
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: Math.floor(process.uptime()),
        version: '1.0.0',
        service: 'Beauty Salon Management API',
        environment: process.env.NODE_ENV || 'development',
      };
    } catch (error) {
      return {
        status: 'error',
        timestamp: new Date().toISOString(),
        error: 'Health check failed',
        message: error.message,
      };
    }
  }

  /**
   * Terminus tabanlı gelişmiş health check
   * @returns Terminus health check sonucu
   */
  @Public()
  @Get('terminus')
  @HealthCheck()
  @ApiOperation({
    summary: 'Terminus sağlık kontrolü',
    description: 'Terminus tabanlı gelişmiş sistem sağlık kontrolü',
  })
  @ApiResponse({
    status: 200,
    description: 'Terminus health check başarılı',
  })
  @ApiResponse({
    status: 503,
    description: 'Terminus health check başarısız',
  })
  async getTerminusHealth() {
    return this.healthService.getTerminusHealthCheck();
  }

  /**
   * Genel sistem sağlık kontrolü (legacy)
   * @returns Sistem durumu
   */
  @Public()
  @Get('legacy')
  @ApiOperation({
    summary: 'Genel sistem sağlık kontrolü (legacy)',
    description: 'Basit sistem sağlık durumu kontrolü',
  })
  @ApiResponse({
    status: 200,
    description: 'Sistem sağlık durumu',
  })
  async getLegacyHealth() {
    return this.healthService.getSystemHealth();
  }

  /**
   * Detaylı sistem sağlık kontrolü
   * @returns Detaylı sistem durumu
   */
  @Public()
  @Get('detailed')
  @ApiOperation({
    summary: 'Detaylı sistem sağlık kontrolü',
    description: 'Tüm sistem bileşenlerinin detaylı sağlık durumu',
  })
  @ApiResponse({
    status: 200,
    description: 'Detaylı sistem sağlık durumu',
  })
  async getDetailedHealth() {
    return this.healthService.getDetailedHealth();
  }

  /**
   * Performance metrikleri
   * @returns Performance istatistikleri
   */
  @Get('performance')
  @Public()
  @ApiOperation({
    summary: 'Performance metrikleri',
    description: 'Sistem performance istatistiklerini getirir',
  })
  @ApiResponse({
    status: 200,
    description: 'Performance metrikleri başarıyla getirildi',
  })
  async getPerformanceMetrics() {
    return this.healthService.getPerformanceMetrics();
  }

  /**
   * Cache hit rate istatistikleri
   * @returns Cache performansı
   */
  @Get('cache')
  @Public()
  @ApiOperation({
    summary: 'Cache performans metrikleri',
    description: 'Cache hit rate ve performans istatistikleri',
  })
  @ApiResponse({
    status: 200,
    description: 'Cache metrikleri başarıyla getirildi',
  })
  async getCacheMetrics() {
    return this.healthService.getCacheMetrics();
  }

  /**
   * Veritabanı performans metrikleri
   * @returns Veritabanı istatistikleri
   */
  @Get('database')
  @Public()
  @ApiOperation({
    summary: 'Veritabanı performans metrikleri',
    description: 'Veritabanı bağlantı ve performans istatistikleri',
  })
  @ApiResponse({
    status: 200,
    description: 'Veritabanı metrikleri başarıyla getirildi',
  })
  async getDatabaseMetrics() {
    return this.healthService.getDatabaseMetrics();
  }

  /**
   * Slow query'leri getirir
   * @returns Slow query listesi
   */
  @Get('slow-queries')
  @Public()
  @ApiOperation({
    summary: 'Yavaş sorguları listele',
    description:
      'Performans sorunlarına neden olan yavaş veritabanı sorgularını listeler',
  })
  @ApiResponse({
    status: 200,
    description: 'Yavaş sorgular başarıyla getirildi',
  })
  getSlowQueries() {
    return this.healthService.getSlowQueries();
  }

  /**
   * Prisma metrics'lerini getirir
   * @returns Prisma performance metrikleri
   */
  @Get('prisma-metrics')
  @Public()
  @ApiOperation({
    summary: 'Prisma performans metrikleri',
    description: 'Prisma ORM performans ve bağlantı havuzu metrikleri',
  })
  @ApiResponse({
    status: 200,
    description: 'Prisma metrikleri başarıyla getirildi',
  })
  getPrismaMetrics() {
    return this.healthService.getPrismaMetrics();
  }

  /**
   * Sistem kaynak kullanımını getirir
   * @returns Sistem kaynakları
   */
  @Get('system-resources')
  @Public()
  @ApiOperation({
    summary: 'Sistem kaynak kullanımı',
    description: 'CPU, bellek ve disk kullanım istatistikleri',
  })
  @ApiResponse({
    status: 200,
    description: 'Sistem kaynakları başarıyla getirildi',
  })
  getSystemResources() {
    return this.healthService.getSystemResources();
  }

  /**
   * Performance benchmark'ını çalıştırır
   * @param iterations İterasyon sayısı (opsiyonel)
   * @returns Benchmark sonuçları
   */
  @Post('benchmark')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Performance benchmark çalıştır',
    description: 'Sistem performance benchmark testini çalıştırır',
  })
  @ApiQuery({
    name: 'iterations',
    required: false,
    description: 'İterasyon sayısı',
    example: 100,
  })
  @ApiResponse({
    status: 200,
    description: 'Benchmark başarıyla çalıştırıldı',
  })
  async runBenchmark(@Query('iterations') iterations?: string) {
    const iterationCount = iterations ? parseInt(iterations, 10) : 100;
    return this.benchmarkService.runFullBenchmarkSuite(iterationCount);
  }

  /**
   * Hızlı performance check'i çalıştırır
   * @returns Hızlı benchmark sonuçları
   */
  @Post('benchmark/quick')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Hızlı performans testi',
    description: 'Kısa süreli performans benchmark testi çalıştırır',
  })
  @ApiResponse({
    status: 200,
    description: 'Hızlı benchmark başarıyla çalıştırıldı',
  })
  async runQuickBenchmark() {
    return this.benchmarkService.runQuickPerformanceCheck();
  }

  /**
   * Son benchmark sonuçlarını getirir
   * @returns Son benchmark sonuçları
   */
  @Get('benchmark/latest')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Son benchmark sonuçları',
    description: 'En son çalıştırılan benchmark test sonuçlarını getirir',
  })
  @ApiResponse({
    status: 200,
    description: 'Son benchmark sonuçları başarıyla getirildi',
  })
  async getLatestBenchmark() {
    return this.benchmarkService.getLatestBenchmarkResults();
  }

  /**
   * Benchmark geçmişini getirir
   * @param limit Limit (opsiyonel)
   * @returns Benchmark geçmişi
   */
  @Get('benchmark/history')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Benchmark geçmişi',
    description: 'Geçmiş benchmark test sonuçlarını listeler',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Sonuç sayısı limiti',
    example: 10,
  })
  @ApiResponse({
    status: 200,
    description: 'Benchmark geçmişi başarıyla getirildi',
  })
  async getBenchmarkHistory(@Query('limit') limit?: string) {
    const limitCount = limit ? parseInt(limit, 10) : 10;
    return this.benchmarkService.getBenchmarkHistory(limitCount);
  }
}
