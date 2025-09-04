import { Test, TestingModule } from '@nestjs/testing';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { CacheService } from '../cache.service';

/**
 * CacheService unit testleri
 * Bu testler cache servisinin temel fonksiyonalitelerini doğrular
 */
describe('CacheService', () => {
  let service: CacheService;
  let mockCacheManager: any;

  beforeEach(async () => {
    // Mock cache manager oluştur
    mockCacheManager = {
      get: jest.fn(),
      set: jest.fn(),
      del: jest.fn(),
      clear: jest.fn(),
    };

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
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('get', () => {
    it('should return cached value when key exists', async () => {
      const testKey = 'test-key';
      const testValue = { data: 'test-data' };
      mockCacheManager.get.mockResolvedValue(testValue);

      const result = await service.get(testKey);

      expect(mockCacheManager.get).toHaveBeenCalledWith(testKey);
      expect(result).toEqual(testValue);
    });

    it('should return null when key does not exist', async () => {
      const testKey = 'non-existent-key';
      mockCacheManager.get.mockResolvedValue(null);

      const result = await service.get(testKey);

      expect(mockCacheManager.get).toHaveBeenCalledWith(testKey);
      expect(result).toBeNull();
    });

    it('should return null and log error when cache throws error', async () => {
      const testKey = 'error-key';
      const error = new Error('Cache error');
      mockCacheManager.get.mockRejectedValue(error);

      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
      const result = await service.get(testKey);

      expect(result).toBeNull();
      expect(consoleSpy).toHaveBeenCalledWith(
        `Cache get error for key ${testKey}:`,
        error,
      );
      consoleSpy.mockRestore();
    });
  });

  describe('set', () => {
    it('should set value without TTL', async () => {
      const testKey = 'test-key';
      const testValue = { data: 'test-data' };

      await service.set(testKey, testValue);

      expect(mockCacheManager.set).toHaveBeenCalledWith(testKey, testValue);
    });

    it('should set value with TTL', async () => {
      const testKey = 'test-key';
      const testValue = { data: 'test-data' };
      const ttl = 60000;

      await service.set(testKey, testValue, ttl);

      expect(mockCacheManager.set).toHaveBeenCalledWith(
        testKey,
        testValue,
        ttl,
      );
    });

    it('should handle cache set errors gracefully', async () => {
      const testKey = 'error-key';
      const testValue = { data: 'test-data' };
      const error = new Error('Cache set error');
      mockCacheManager.set.mockRejectedValue(error);

      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      await service.set(testKey, testValue);

      expect(consoleSpy).toHaveBeenCalledWith(
        `Cache set error for key ${testKey}:`,
        error,
      );
      consoleSpy.mockRestore();
    });
  });

  describe('del', () => {
    it('should delete cache key', async () => {
      const testKey = 'test-key';

      await service.del(testKey);

      expect(mockCacheManager.del).toHaveBeenCalledWith(testKey);
    });

    it('should handle cache delete errors gracefully', async () => {
      const testKey = 'error-key';
      const error = new Error('Cache delete error');
      mockCacheManager.del.mockRejectedValue(error);

      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      await service.del(testKey);

      expect(consoleSpy).toHaveBeenCalledWith(
        `Cache delete error for key ${testKey}:`,
        error,
      );
      consoleSpy.mockRestore();
    });
  });

  describe('clear', () => {
    it('should clear all cache', async () => {
      await service.clear();

      expect(mockCacheManager.clear).toHaveBeenCalled();
    });

    it('should handle cache clear errors gracefully', async () => {
      const error = new Error('Cache clear error');
      mockCacheManager.clear.mockRejectedValue(error);

      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      await service.clear();

      expect(consoleSpy).toHaveBeenCalledWith('Cache clear error:', error);
      consoleSpy.mockRestore();
    });
  });

  describe('has', () => {
    it('should return true when key exists', async () => {
      const testKey = 'test-key';
      mockCacheManager.get.mockResolvedValue('some-value');

      const result = await service.has(testKey);

      expect(result).toBe(true);
    });

    it('should return false when key does not exist', async () => {
      const testKey = 'non-existent-key';
      mockCacheManager.get.mockResolvedValue(null);

      const result = await service.has(testKey);

      expect(result).toBe(false);
    });

    it('should return false when key is undefined', async () => {
      const testKey = 'undefined-key';
      mockCacheManager.get.mockResolvedValue(undefined);

      const result = await service.has(testKey);

      expect(result).toBe(false);
    });
  });

  describe('getOrSet', () => {
    it('should return cached value when key exists', async () => {
      const testKey = 'test-key';
      const cachedValue = { data: 'cached-data' };
      const callback = jest.fn().mockResolvedValue({ data: 'new-data' });

      mockCacheManager.get.mockResolvedValue(cachedValue);

      const result = await service.getOrSet(testKey, callback);

      expect(result).toEqual(cachedValue);
      expect(callback).not.toHaveBeenCalled();
      expect(mockCacheManager.set).not.toHaveBeenCalled();
    });

    it('should call callback and cache result when key does not exist', async () => {
      const testKey = 'test-key';
      const callbackValue = { data: 'new-data' };
      const callback = jest.fn().mockResolvedValue(callbackValue);
      const ttl = 60000;

      mockCacheManager.get.mockResolvedValue(null);

      const result = await service.getOrSet(testKey, callback, ttl);

      expect(result).toEqual(callbackValue);
      expect(callback).toHaveBeenCalled();
      expect(mockCacheManager.set).toHaveBeenCalledWith(
        testKey,
        callbackValue,
        ttl,
      );
    });

    it('should call callback without caching when cache operations fail', async () => {
      const testKey = 'error-key';
      const callbackValue = { data: 'new-data' };
      const callback = jest.fn().mockResolvedValue(callbackValue);
      const error = new Error('Cache error');

      mockCacheManager.get.mockRejectedValue(error);

      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
      const result = await service.getOrSet(testKey, callback);

      expect(result).toEqual(callbackValue);
      expect(callback).toHaveBeenCalled();
      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });
  });
});
