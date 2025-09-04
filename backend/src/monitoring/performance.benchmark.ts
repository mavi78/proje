import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CacheService } from '../cache/cache.service';
import { QueryPerformanceService } from './query-performance.service';

export interface BenchmarkResult {
  testName: string;
  iterations: number;
  totalTime: number;
  averageTime: number;
  minTime: number;
  maxTime: number;
  p50: number;
  p95: number;
  p99: number;
  throughput: number; // operations per second
  timestamp: Date;
}

export interface BenchmarkSuite {
  suiteName: string;
  results: BenchmarkResult[];
  summary: {
    totalTests: number;
    totalTime: number;
    averageTime: number;
    fastestTest: string;
    slowestTest: string;
  };
  timestamp: Date;
}

/**
 * Performance Benchmark Service
 * Sistem performansını ölçmek için benchmark testleri çalıştırır
 * Context7 dokümantasyonuna göre modern performance testing yaklaşımları kullanır
 */
@Injectable()
export class PerformanceBenchmarkService {
  private readonly logger = new Logger(PerformanceBenchmarkService.name);

  constructor(
    private prismaService: PrismaService,
    private cacheService: CacheService,
    private queryPerformanceService: QueryPerformanceService,
  ) {}

  /**
   * Tam benchmark suite'ini çalıştırır
   * @param iterations Test iterasyon sayısı (varsayılan: 100)
   * @returns Benchmark sonuçları
   */
  async runFullBenchmarkSuite(
    iterations: number = 100,
  ): Promise<BenchmarkSuite> {
    this.logger.log(
      `🚀 Starting full benchmark suite with ${iterations} iterations`,
    );
    const startTime = Date.now();

    const results: BenchmarkResult[] = [];

    // Database benchmarks
    results.push(await this.benchmarkDatabaseRead(iterations));
    results.push(await this.benchmarkDatabaseWrite(iterations));
    results.push(await this.benchmarkComplexQuery(iterations / 10)); // Daha az iterasyon

    // Cache benchmarks
    results.push(await this.benchmarkCacheRead(iterations));
    results.push(await this.benchmarkCacheWrite(iterations));

    // API endpoint benchmarks
    results.push(await this.benchmarkApiResponse(iterations / 5)); // Daha az iterasyon

    const totalTime = Date.now() - startTime;
    const averageTime =
      results.reduce((sum, r) => sum + r.averageTime, 0) / results.length;

    // En hızlı ve en yavaş testleri bul
    const sortedByAverage = [...results].sort(
      (a, b) => a.averageTime - b.averageTime,
    );
    const fastestTest = sortedByAverage[0]?.testName || 'N/A';
    const slowestTest =
      sortedByAverage[sortedByAverage.length - 1]?.testName || 'N/A';

    const suite: BenchmarkSuite = {
      suiteName: 'Full Performance Benchmark Suite',
      results,
      summary: {
        totalTests: results.length,
        totalTime,
        averageTime,
        fastestTest,
        slowestTest,
      },
      timestamp: new Date(),
    };

    this.logger.log(`✅ Benchmark suite completed in ${totalTime}ms`);
    this.logger.log(`📊 Fastest: ${fastestTest}, Slowest: ${slowestTest}`);

    // Sonuçları cache'e kaydet
    await this.saveBenchmarkResults(suite);

    return suite;
  }

  /**
   * Database read performance benchmark
   * @param iterations Test iterasyon sayısı
   * @returns Benchmark sonucu
   */
  async benchmarkDatabaseRead(iterations: number): Promise<BenchmarkResult> {
    this.logger.log(
      `📖 Running database read benchmark (${iterations} iterations)`,
    );

    const times: number[] = [];

    for (let i = 0; i < iterations; i++) {
      const startTime = performance.now();

      try {
        // Basit bir read query
        await this.prismaService.user.findFirst({
          select: { id: true, email: true },
        });
      } catch (error) {
        // Hata durumunda da süreyi kaydet
        this.logger.warn(
          `Database read error in iteration ${i}: ${error.message}`,
        );
      }

      const endTime = performance.now();
      times.push(endTime - startTime);
    }

    return this.calculateBenchmarkResult('Database Read', iterations, times);
  }

  /**
   * Database write performance benchmark
   * @param iterations Test iterasyon sayısı
   * @returns Benchmark sonucu
   */
  async benchmarkDatabaseWrite(iterations: number): Promise<BenchmarkResult> {
    this.logger.log(
      `✍️ Running database write benchmark (${iterations} iterations)`,
    );

    const times: number[] = [];

    for (let i = 0; i < iterations; i++) {
      const startTime = performance.now();

      try {
        // Test verisi oluştur ve sil
        const testUser = await this.prismaService.user.create({
          data: {
            email: `benchmark-test-${Date.now()}-${i}@example.com`,
            password: 'test-password',
            firstName: 'Benchmark',
            lastName: 'Test',
            role: 'CUSTOMER',
          },
        });

        // Hemen sil (cleanup)
        await this.prismaService.user.delete({
          where: { id: testUser.id },
        });
      } catch (error) {
        this.logger.warn(
          `Database write error in iteration ${i}: ${error.message}`,
        );
      }

      const endTime = performance.now();
      times.push(endTime - startTime);
    }

    return this.calculateBenchmarkResult('Database Write', iterations, times);
  }

  /**
   * Complex query performance benchmark
   * @param iterations Test iterasyon sayısı
   * @returns Benchmark sonucu
   */
  async benchmarkComplexQuery(iterations: number): Promise<BenchmarkResult> {
    this.logger.log(
      `🔍 Running complex query benchmark (${iterations} iterations)`,
    );

    const times: number[] = [];

    for (let i = 0; i < iterations; i++) {
      const startTime = performance.now();

      try {
        // Karmaşık bir query (join'li)
        await this.prismaService.appointment.findMany({
          where: {
            status: 'CONFIRMED',
            appointmentDate: {
              gte: new Date(),
            },
          },
          include: {
            user: {
              select: { id: true, firstName: true, lastName: true },
            },
            service: {
              select: { id: true, name: true, price: true },
            },
            staff: {
              include: {
                user: {
                  select: { id: true, firstName: true, lastName: true },
                },
              },
            },
          },
          take: 10,
          orderBy: {
            appointmentDate: 'asc',
          },
        });
      } catch (error) {
        this.logger.warn(
          `Complex query error in iteration ${i}: ${error.message}`,
        );
      }

      const endTime = performance.now();
      times.push(endTime - startTime);
    }

    return this.calculateBenchmarkResult('Complex Query', iterations, times);
  }

  /**
   * Cache read performance benchmark
   * @param iterations Test iterasyon sayısı
   * @returns Benchmark sonucu
   */
  async benchmarkCacheRead(iterations: number): Promise<BenchmarkResult> {
    this.logger.log(
      `📚 Running cache read benchmark (${iterations} iterations)`,
    );

    // Test verisi hazırla
    const testKey = 'benchmark-test-key';
    const testValue = { data: 'benchmark test data', timestamp: Date.now() };
    await this.cacheService.set(testKey, testValue, 300); // 5 dakika TTL

    const times: number[] = [];

    for (let i = 0; i < iterations; i++) {
      const startTime = performance.now();

      try {
        await this.cacheService.get(testKey);
      } catch (error) {
        this.logger.warn(
          `Cache read error in iteration ${i}: ${error.message}`,
        );
      }

      const endTime = performance.now();
      times.push(endTime - startTime);
    }

    // Cleanup
    await this.cacheService.del(testKey);

    return this.calculateBenchmarkResult('Cache Read', iterations, times);
  }

  /**
   * Cache write performance benchmark
   * @param iterations Test iterasyon sayısı
   * @returns Benchmark sonucu
   */
  async benchmarkCacheWrite(iterations: number): Promise<BenchmarkResult> {
    this.logger.log(
      `💾 Running cache write benchmark (${iterations} iterations)`,
    );

    const times: number[] = [];
    const keysToCleanup: string[] = [];

    for (let i = 0; i < iterations; i++) {
      const startTime = performance.now();

      try {
        const testKey = `benchmark-write-test-${i}`;
        const testValue = { data: `test data ${i}`, timestamp: Date.now() };

        await this.cacheService.set(testKey, testValue, 60); // 1 dakika TTL
        keysToCleanup.push(testKey);
      } catch (error) {
        this.logger.warn(
          `Cache write error in iteration ${i}: ${error.message}`,
        );
      }

      const endTime = performance.now();
      times.push(endTime - startTime);
    }

    // Cleanup
    await Promise.all(keysToCleanup.map((key) => this.cacheService.del(key)));

    return this.calculateBenchmarkResult('Cache Write', iterations, times);
  }

  /**
   * API response time benchmark (simulated)
   * @param iterations Test iterasyon sayısı
   * @returns Benchmark sonucu
   */
  async benchmarkApiResponse(iterations: number): Promise<BenchmarkResult> {
    this.logger.log(
      `🌐 Running API response benchmark (${iterations} iterations)`,
    );

    const times: number[] = [];

    for (let i = 0; i < iterations; i++) {
      const startTime = performance.now();

      try {
        // Basit bir service call simülasyonu
        await this.simulateApiCall();
      } catch (error) {
        this.logger.warn(`API call error in iteration ${i}: ${error.message}`);
      }

      const endTime = performance.now();
      times.push(endTime - startTime);
    }

    return this.calculateBenchmarkResult('API Response', iterations, times);
  }

  /**
   * API call simülasyonu
   * @returns Promise<void>
   */
  private async simulateApiCall(): Promise<void> {
    // Basit bir database query + cache operation simülasyonu
    const users = await this.prismaService.user.findMany({
      take: 5,
      select: { id: true, email: true },
    });

    const cacheKey = `api-sim-${Date.now()}`;
    await this.cacheService.set(cacheKey, users, 30);
    await this.cacheService.get(cacheKey);
    await this.cacheService.del(cacheKey);
  }

  /**
   * Benchmark sonuçlarını hesaplar
   * @param testName Test adı
   * @param iterations İterasyon sayısı
   * @param times Süre dizisi
   * @returns Benchmark sonucu
   */
  private calculateBenchmarkResult(
    testName: string,
    iterations: number,
    times: number[],
  ): BenchmarkResult {
    if (times.length === 0) {
      return {
        testName,
        iterations,
        totalTime: 0,
        averageTime: 0,
        minTime: 0,
        maxTime: 0,
        p50: 0,
        p95: 0,
        p99: 0,
        throughput: 0,
        timestamp: new Date(),
      };
    }

    const sortedTimes = [...times].sort((a, b) => a - b);
    const totalTime = times.reduce((sum, time) => sum + time, 0);
    const averageTime = totalTime / times.length;
    const minTime = sortedTimes[0];
    const maxTime = sortedTimes[sortedTimes.length - 1];

    // Percentile hesaplamaları
    const p50 = this.calculatePercentile(sortedTimes, 50);
    const p95 = this.calculatePercentile(sortedTimes, 95);
    const p99 = this.calculatePercentile(sortedTimes, 99);

    // Throughput (operations per second)
    const throughput = averageTime > 0 ? 1000 / averageTime : 0;

    return {
      testName,
      iterations,
      totalTime,
      averageTime,
      minTime,
      maxTime,
      p50,
      p95,
      p99,
      throughput,
      timestamp: new Date(),
    };
  }

  /**
   * Percentile hesaplar
   * @param sortedArray Sıralanmış dizi
   * @param percentile Percentile değeri (0-100)
   * @returns Percentile değeri
   */
  private calculatePercentile(
    sortedArray: number[],
    percentile: number,
  ): number {
    if (sortedArray.length === 0) return 0;

    const index = (percentile / 100) * (sortedArray.length - 1);

    if (Number.isInteger(index)) {
      return sortedArray[index];
    }

    const lower = Math.floor(index);
    const upper = Math.ceil(index);
    const weight = index - lower;

    return sortedArray[lower] * (1 - weight) + sortedArray[upper] * weight;
  }

  /**
   * Benchmark sonuçlarını cache'e kaydeder
   * @param suite Benchmark suite sonuçları
   */
  private async saveBenchmarkResults(suite: BenchmarkSuite): Promise<void> {
    try {
      const resultsKey = `benchmark_results:${Date.now()}`;
      await this.cacheService.set(resultsKey, suite, 86400); // 24 saat TTL

      // Son benchmark sonuçlarını da kaydet
      await this.cacheService.set('latest_benchmark_results', suite, 86400);

      this.logger.log(`💾 Benchmark results saved to cache: ${resultsKey}`);
    } catch (error) {
      this.logger.error('Error saving benchmark results:', error);
    }
  }

  /**
   * Son benchmark sonuçlarını getirir
   * @returns Son benchmark sonuçları
   */
  async getLatestBenchmarkResults(): Promise<BenchmarkSuite | null> {
    try {
      return await this.cacheService.get<BenchmarkSuite>(
        'latest_benchmark_results',
      );
    } catch (error) {
      this.logger.error('Error getting latest benchmark results:', error);
      return null;
    }
  }

  /**
   * Tüm benchmark geçmişini getirir
   * @param limit Limit (varsayılan: 10)
   * @returns Benchmark geçmişi
   */
  async getBenchmarkHistory(limit: number = 10): Promise<BenchmarkSuite[]> {
    try {
      const keys = await this.cacheService.getKeys('benchmark_results:*');
      const results: BenchmarkSuite[] = [];

      // Son N sonucu al
      const sortedKeys = keys
        .sort((a, b) => {
          const timestampA = parseInt(a.split(':')[1]);
          const timestampB = parseInt(b.split(':')[1]);
          return timestampB - timestampA; // En yeniden en eskiye
        })
        .slice(0, limit);

      for (const key of sortedKeys) {
        const result = await this.cacheService.get<BenchmarkSuite>(key);
        if (result) {
          results.push(result);
        }
      }

      return results;
    } catch (error) {
      this.logger.error('Error getting benchmark history:', error);
      return [];
    }
  }

  /**
   * Hızlı performance check (az iterasyonlu)
   * @returns Hızlı benchmark sonuçları
   */
  async runQuickPerformanceCheck(): Promise<BenchmarkSuite> {
    this.logger.log('⚡ Running quick performance check');

    const results: BenchmarkResult[] = [];

    // Hızlı testler (az iterasyon)
    results.push(await this.benchmarkDatabaseRead(10));
    results.push(await this.benchmarkCacheRead(50));
    results.push(await this.benchmarkApiResponse(5));

    const totalTime = results.reduce((sum, r) => sum + r.totalTime, 0);
    const averageTime =
      results.reduce((sum, r) => sum + r.averageTime, 0) / results.length;

    const sortedByAverage = [...results].sort(
      (a, b) => a.averageTime - b.averageTime,
    );
    const fastestTest = sortedByAverage[0]?.testName || 'N/A';
    const slowestTest =
      sortedByAverage[sortedByAverage.length - 1]?.testName || 'N/A';

    return {
      suiteName: 'Quick Performance Check',
      results,
      summary: {
        totalTests: results.length,
        totalTime,
        averageTime,
        fastestTest,
        slowestTest,
      },
      timestamp: new Date(),
    };
  }
}
