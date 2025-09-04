import { Test, TestingModule } from '@nestjs/testing';
import { HealthService } from './health.service';
import { PrismaService } from '../prisma/prisma.service';
import { CacheService } from '../cache/cache.service';

describe('HealthService', () => {
  let service: HealthService;
  let prismaService: PrismaService;
  let cacheService: CacheService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HealthService,
        {
          provide: PrismaService,
          useValue: {
            $queryRaw: jest.fn(),
          },
        },
        {
          provide: CacheService,
          useValue: {
            get: jest.fn(),
            set: jest.fn(),
            del: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<HealthService>(HealthService);
    prismaService = module.get<PrismaService>(PrismaService);
    cacheService = module.get<CacheService>(CacheService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getSystemHealth', () => {
    it('should return healthy status when all services are up', async () => {
      // Mock successful database query
      jest
        .spyOn(prismaService, '$queryRaw')
        .mockResolvedValue([{ '?column?': 1 }]);

      // Mock successful cache operations
      jest.spyOn(cacheService, 'set').mockResolvedValue();
      jest.spyOn(cacheService, 'get').mockResolvedValue('test_value');
      jest.spyOn(cacheService, 'del').mockResolvedValue();

      const health = await service.getSystemHealth();

      expect(health.status).toBe('healthy');
      expect(health.services.database.status).toBe('up');
      expect(health.services.cache.status).toBe('up');
      expect(health.services.notifications.status).toBe('up');
    });

    it('should return unhealthy status when database is down', async () => {
      // Mock database error
      jest
        .spyOn(prismaService, '$queryRaw')
        .mockRejectedValue(new Error('Database connection failed'));

      // Mock successful cache operations
      jest.spyOn(cacheService, 'set').mockResolvedValue();
      jest.spyOn(cacheService, 'get').mockResolvedValue('test_value');
      jest.spyOn(cacheService, 'del').mockResolvedValue();

      const health = await service.getSystemHealth();

      expect(health.status).toBe('unhealthy');
      expect(health.services.database.status).toBe('down');
    });

    it('should return degraded status when services are slow', async () => {
      // Mock slow database query (simulate delay)
      jest
        .spyOn(prismaService, '$queryRaw')
        .mockImplementation(
          () =>
            new Promise((resolve) =>
              setTimeout(() => resolve([{ '?column?': 1 }]), 1100),
            ) as any,
        );

      // Mock successful cache operations
      jest.spyOn(cacheService, 'set').mockResolvedValue();
      jest.spyOn(cacheService, 'get').mockResolvedValue('test_value');
      jest.spyOn(cacheService, 'del').mockResolvedValue();

      const health = await service.getSystemHealth();

      expect(health.status).toBe('degraded');
      expect(health.services.database.status).toBe('degraded');
    });
  });

  describe('getPerformanceMetrics', () => {
    it('should return performance metrics', async () => {
      const mockStats = {
        totalRequests: 1000,
        totalResponseTime: 150000,
        averageResponseTime: 150,
        requestsPerMinute: 50,
        errorRate: 2.5,
        slowRequestCount: 25,
      };

      jest.spyOn(cacheService, 'get').mockResolvedValue(mockStats);

      const metrics = await service.getPerformanceMetrics();

      expect(metrics.totalRequests).toBe(1000);
      expect(metrics.averageResponseTime).toBe(150);
      expect(metrics.requestsPerMinute).toBe(50);
      expect(metrics.errorRate).toBe(2.5);
      expect(metrics.slowRequestCount).toBe(25);
      expect(Array.isArray(metrics.topEndpoints)).toBe(true);
    });

    it('should return default metrics when cache is empty', async () => {
      jest.spyOn(cacheService, 'get').mockResolvedValue(null);

      const metrics = await service.getPerformanceMetrics();

      expect(metrics.totalRequests).toBe(0);
      expect(metrics.averageResponseTime).toBe(0);
      expect(metrics.requestsPerMinute).toBe(0);
      expect(metrics.errorRate).toBe(0);
      expect(metrics.slowRequestCount).toBe(0);
    });
  });

  describe('getCacheMetrics', () => {
    it('should calculate cache hit rate correctly', async () => {
      const mockCacheStats = {
        hits: 800,
        misses: 200,
        totalOperations: 1000,
        totalResponseTime: 5000,
      };

      jest.spyOn(cacheService, 'get').mockResolvedValue(mockCacheStats);

      const metrics = await service.getCacheMetrics();

      expect(metrics.hitRate).toBe(80);
      expect(metrics.missRate).toBe(20);
      expect(metrics.totalOperations).toBe(1000);
      expect(metrics.averageResponseTime).toBe(5);
    });

    it('should handle zero operations', async () => {
      const mockCacheStats = {
        hits: 0,
        misses: 0,
        totalOperations: 0,
        totalResponseTime: 0,
      };

      jest.spyOn(cacheService, 'get').mockResolvedValue(mockCacheStats);

      const metrics = await service.getCacheMetrics();

      expect(metrics.hitRate).toBe(0);
      expect(metrics.missRate).toBe(100);
      expect(metrics.totalOperations).toBe(0);
      expect(metrics.averageResponseTime).toBe(0);
    });
  });

  describe('getDatabaseMetrics', () => {
    it('should return database metrics', async () => {
      const mockDbStats = {
        totalQueries: 5000,
        totalQueryTime: 750000,
        slowQueryCount: 50,
      };

      jest.spyOn(cacheService, 'get').mockResolvedValue(mockDbStats);

      const metrics = await service.getDatabaseMetrics();

      expect(metrics.totalQueries).toBe(5000);
      expect(metrics.averageQueryTime).toBe(150);
      expect(metrics.slowQueryCount).toBe(50);
      expect(metrics.connectionPoolStatus).toBe('healthy');
    });
  });
});
