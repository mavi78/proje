import { Test, TestingModule } from '@nestjs/testing';
import { PerformanceBenchmarkService } from './performance.benchmark';
import { PrismaService } from '../prisma/prisma.service';
import { CacheService } from '../cache/cache.service';
import { QueryPerformanceService } from './query-performance.service';

/**
 * Performance Benchmark Test Suite
 * Performance monitoring ve benchmark sisteminin test edilmesi
 * Context7 dokümantasyonuna göre modern testing yaklaşımları kullanır
 */
describe('PerformanceBenchmarkService', () => {
  let service: PerformanceBenchmarkService;
  let prismaService: PrismaService;
  let cacheService: CacheService;

  // Mock services
  const mockPrismaService = {
    user: {
      findFirst: jest
        .fn()
        .mockResolvedValue({ id: 1, email: 'test@example.com' }),
      create: jest.fn().mockResolvedValue({ id: 1, email: 'test@example.com' }),
      delete: jest.fn().mockResolvedValue({ id: 1 }),
    },
    appointment: {
      findMany: jest.fn().mockResolvedValue([]),
    },
  };

  const mockCacheService = {
    set: jest.fn().mockResolvedValue(undefined),
    get: jest.fn().mockResolvedValue({ data: 'test' }),
    del: jest.fn().mockResolvedValue(undefined),
    getKeys: jest.fn().mockResolvedValue([]),
  };

  const mockQueryPerformanceService = {
    getQueryPerformanceStats: jest.fn().mockResolvedValue({}),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PerformanceBenchmarkService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: CacheService,
          useValue: mockCacheService,
        },
        {
          provide: QueryPerformanceService,
          useValue: mockQueryPerformanceService,
        },
      ],
    }).compile();

    service = module.get<PerformanceBenchmarkService>(
      PerformanceBenchmarkService,
    );
    prismaService = module.get<PrismaService>(PrismaService);
    cacheService = module.get<CacheService>(CacheService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('Database Benchmarks', () => {
    it('should benchmark database read operations', async () => {
      const result = await service.benchmarkDatabaseRead(5);

      expect(result).toBeDefined();
      expect(result.testName).toBe('Database Read');
      expect(result.iterations).toBe(5);
      expect(result.averageTime).toBeGreaterThanOrEqual(0);
      expect(result.throughput).toBeGreaterThanOrEqual(0);
      expect(mockPrismaService.user.findFirst).toHaveBeenCalledTimes(5);
    });

    it('should benchmark database write operations', async () => {
      const result = await service.benchmarkDatabaseWrite(3);

      expect(result).toBeDefined();
      expect(result.testName).toBe('Database Write');
      expect(result.iterations).toBe(3);
      expect(result.averageTime).toBeGreaterThanOrEqual(0);
      expect(mockPrismaService.user.create).toHaveBeenCalledTimes(3);
      expect(mockPrismaService.user.delete).toHaveBeenCalledTimes(3);
    });

    it('should benchmark complex queries', async () => {
      const result = await service.benchmarkComplexQuery(2);

      expect(result).toBeDefined();
      expect(result.testName).toBe('Complex Query');
      expect(result.iterations).toBe(2);
      expect(mockPrismaService.appointment.findMany).toHaveBeenCalledTimes(2);
    });
  });

  describe('Cache Benchmarks', () => {
    it('should benchmark cache read operations', async () => {
      const result = await service.benchmarkCacheRead(5);

      expect(result).toBeDefined();
      expect(result.testName).toBe('Cache Read');
      expect(result.iterations).toBe(5);
      expect(mockCacheService.set).toHaveBeenCalled();
      expect(mockCacheService.get).toHaveBeenCalledTimes(5);
      expect(mockCacheService.del).toHaveBeenCalled();
    });

    it('should benchmark cache write operations', async () => {
      // Reset mock call counts
      mockCacheService.set.mockClear();
      mockCacheService.del.mockClear();

      const result = await service.benchmarkCacheWrite(3);

      expect(result).toBeDefined();
      expect(result.testName).toBe('Cache Write');
      expect(result.iterations).toBe(3);
      expect(mockCacheService.set).toHaveBeenCalledTimes(3);
      expect(mockCacheService.del).toHaveBeenCalledTimes(3);
    });
  });

  describe('Benchmark Suite', () => {
    it('should run quick performance check', async () => {
      const result = await service.runQuickPerformanceCheck();

      expect(result).toBeDefined();
      expect(result.suiteName).toBe('Quick Performance Check');
      expect(result.results).toHaveLength(3); // Database Read, Cache Read, API Response
      expect(result.summary).toBeDefined();
      expect(result.summary.totalTests).toBe(3);
    });

    it('should calculate percentiles correctly', async () => {
      // Test percentile calculation with known values
      const times = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      const result = await service['calculateBenchmarkResult'](
        'Test',
        10,
        times,
      );

      expect(result.p50).toBeCloseTo(5.5, 1); // Median
      expect(result.p95).toBeCloseTo(9.5, 1); // 95th percentile
      expect(result.p99).toBeCloseTo(9.9, 1); // 99th percentile
      expect(result.minTime).toBe(1);
      expect(result.maxTime).toBe(10);
      expect(result.averageTime).toBe(5.5);
    });

    it('should handle empty results gracefully', async () => {
      const result = await service['calculateBenchmarkResult'](
        'Empty Test',
        0,
        [],
      );

      expect(result.testName).toBe('Empty Test');
      expect(result.iterations).toBe(0);
      expect(result.totalTime).toBe(0);
      expect(result.averageTime).toBe(0);
      expect(result.throughput).toBe(0);
    });
  });

  describe('Benchmark History', () => {
    it('should save benchmark results to cache', async () => {
      const mockSuite = {
        suiteName: 'Test Suite',
        results: [],
        summary: {
          totalTests: 0,
          totalTime: 0,
          averageTime: 0,
          fastestTest: 'N/A',
          slowestTest: 'N/A',
        },
        timestamp: new Date(),
      };

      await service['saveBenchmarkResults'](mockSuite);

      expect(mockCacheService.set).toHaveBeenCalledWith(
        expect.stringMatching(/^benchmark_results:/),
        mockSuite,
        86400,
      );
      expect(mockCacheService.set).toHaveBeenCalledWith(
        'latest_benchmark_results',
        mockSuite,
        86400,
      );
    });

    it('should retrieve latest benchmark results', async () => {
      const mockResults = { suiteName: 'Test', results: [] };
      mockCacheService.get.mockResolvedValueOnce(mockResults);

      const result = await service.getLatestBenchmarkResults();

      expect(result).toEqual(mockResults);
      expect(mockCacheService.get).toHaveBeenCalledWith(
        'latest_benchmark_results',
      );
    });

    it('should retrieve benchmark history', async () => {
      const mockKeys = [
        'benchmark_results:1234567890',
        'benchmark_results:1234567891',
      ];
      const mockResults = [{ suiteName: 'Test 1' }, { suiteName: 'Test 2' }];

      mockCacheService.getKeys.mockResolvedValueOnce(mockKeys);
      mockCacheService.get
        .mockResolvedValueOnce(mockResults[0])
        .mockResolvedValueOnce(mockResults[1]);

      const result = await service.getBenchmarkHistory(2);

      expect(result).toHaveLength(2);
      expect(mockCacheService.getKeys).toHaveBeenCalledWith(
        'benchmark_results:*',
      );
    });
  });

  describe('Error Handling', () => {
    it('should handle database errors gracefully in benchmarks', async () => {
      mockPrismaService.user.findFirst.mockRejectedValueOnce(
        new Error('Database error'),
      );

      const result = await service.benchmarkDatabaseRead(1);

      expect(result).toBeDefined();
      expect(result.testName).toBe('Database Read');
      expect(result.iterations).toBe(1);
      // Should still complete the benchmark even with errors
    });

    it('should handle cache errors gracefully in benchmarks', async () => {
      mockCacheService.get.mockRejectedValueOnce(new Error('Cache error'));

      const result = await service.benchmarkCacheRead(1);

      expect(result).toBeDefined();
      expect(result.testName).toBe('Cache Read');
      // Should still complete the benchmark even with errors
    });
  });

  describe('Performance Thresholds', () => {
    it('should identify slow operations correctly', async () => {
      // Mock slow operation (> 1000ms)
      const slowTimes = [1500, 2000, 1200];
      const result = await service['calculateBenchmarkResult'](
        'Slow Test',
        3,
        slowTimes,
      );

      expect(result.averageTime).toBeGreaterThan(1000);
      expect(result.maxTime).toBe(2000);
      expect(result.minTime).toBe(1200);
    });

    it('should calculate throughput correctly', async () => {
      const times = [100, 100, 100]; // 100ms each
      const result = service['calculateBenchmarkResult'](
        'Throughput Test',
        3,
        times,
      );

      expect(result.throughput).toBeCloseTo(10, 0); // 1000ms / 100ms = 10 ops/sec
    });
  });
});
