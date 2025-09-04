import { Test, TestingModule } from '@nestjs/testing';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { CacheService } from './cache.service';

describe('CacheService', () => {
  let service: CacheService;
  let cacheManager: any;

  const mockCacheManager = {
    set: jest.fn(),
    get: jest.fn(),
    del: jest.fn(),
    reset: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CacheService,
        {
          provide: CACHE_MANAGER,
          useValue: mockCacheManager,
        },
      ],
    }).compile();

    service = module.get<CacheService>(CacheService);
    cacheManager = module.get(CACHE_MANAGER);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('set', () => {
    it('should set cache value', async () => {
      const key = 'test-key';
      const value = { data: 'test' };
      const ttl = 300;

      await service.set(key, value, ttl);

      expect(cacheManager.set).toHaveBeenCalledWith(key, value, ttl);
    });

    it('should set cache value without TTL', async () => {
      const key = 'test-key';
      const value = { data: 'test' };

      await service.set(key, value);

      expect(cacheManager.set).toHaveBeenCalledWith(key, value);
    });
  });

  describe('get', () => {
    it('should get cache value', async () => {
      const key = 'test-key';
      const expectedValue = { data: 'test' };

      mockCacheManager.get.mockResolvedValue(expectedValue);

      const result = await service.get(key);

      expect(result).toEqual(expectedValue);
      expect(cacheManager.get).toHaveBeenCalledWith(key);
    });

    it('should return null for non-existent key', async () => {
      const key = 'non-existent-key';

      mockCacheManager.get.mockResolvedValue(undefined);

      const result = await service.get(key);

      expect(result).toBeNull();
      expect(cacheManager.get).toHaveBeenCalledWith(key);
    });
  });

  describe('del', () => {
    it('should delete cache value', async () => {
      const key = 'test-key';

      await service.del(key);

      expect(cacheManager.del).toHaveBeenCalledWith(key);
    });
  });

  describe('clear', () => {
    it('should clear all cache', async () => {
      // Mock clear method
      mockCacheManager.clear = jest.fn();

      await service.clear();

      expect(mockCacheManager.clear).toHaveBeenCalled();
    });
  });

  describe('has', () => {
    it('should return true if key exists', async () => {
      const key = 'existing-key';
      mockCacheManager.get.mockResolvedValue({ data: 'test' });

      const result = await service.has(key);

      expect(result).toBe(true);
    });

    it('should return false if key does not exist', async () => {
      const key = 'non-existent-key';
      mockCacheManager.get.mockResolvedValue(undefined);

      const result = await service.has(key);

      expect(result).toBe(false);
    });
  });

  describe('generateKey', () => {
    it('should generate cache key with prefix and identifier', () => {
      const prefix = 'user';
      const identifier = 123;

      const result = service.generateKey(prefix, identifier);

      expect(result).toBe('user:123');
    });
  });

  describe('generateUserKey', () => {
    it('should generate user-specific cache key', () => {
      const userId = 123;
      const suffix = 'profile';

      const result = service.generateUserKey(userId, suffix);

      expect(result).toBe('user:123:profile');
    });
  });

  describe('generateSlotsKey', () => {
    it('should generate slots cache key with staff', () => {
      const date = '2024-01-15';
      const serviceId = 1;
      const staffId = 2;

      const result = service.generateSlotsKey(date, serviceId, staffId);

      expect(result).toBe('slots:2024-01-15:1:2');
    });

    it('should generate slots cache key without staff', () => {
      const date = '2024-01-15';
      const serviceId = 1;

      const result = service.generateSlotsKey(date, serviceId);

      expect(result).toBe('slots:2024-01-15:1');
    });
  });
});
