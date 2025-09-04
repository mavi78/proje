import { Test, TestingModule } from '@nestjs/testing';
import { ExecutionContext, CallHandler } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { of } from 'rxjs';
import { CustomCacheInterceptor } from '../interceptors/cache.interceptor';
import {
  CACHE_KEY_METADATA,
  CACHE_TTL_METADATA,
} from '../decorators/cache.decorators';

/**
 * CustomCacheInterceptor unit testleri
 * Bu testler cache interceptor'ın doğru çalışıp çalışmadığını kontrol eder
 */
describe('CustomCacheInterceptor', () => {
  let interceptor: CustomCacheInterceptor;
  let mockCacheManager: any;
  let mockReflector: any;
  let mockExecutionContext: any;
  let mockCallHandler: any;

  beforeEach(async () => {
    // Mock dependencies oluştur
    mockCacheManager = {
      get: jest.fn(),
      set: jest.fn(),
    };

    mockReflector = {
      get: jest.fn(),
    };

    mockExecutionContext = {
      switchToHttp: jest.fn().mockReturnValue({
        getRequest: jest.fn(),
      }),
      getClass: jest.fn(),
      getHandler: jest.fn(),
    };

    mockCallHandler = {
      handle: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CustomCacheInterceptor,
        {
          provide: CACHE_MANAGER,
          useValue: mockCacheManager,
        },
        {
          provide: Reflector,
          useValue: mockReflector,
        },
      ],
    }).compile();

    interceptor = module.get<CustomCacheInterceptor>(CustomCacheInterceptor);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(interceptor).toBeDefined();
  });

  describe('intercept', () => {
    it('should skip caching for non-GET requests', async () => {
      // POST request mock'u
      const mockRequest = { method: 'POST' };
      mockExecutionContext
        .switchToHttp()
        .getRequest.mockReturnValue(mockRequest);

      const mockResponse = { data: 'test' };
      mockCallHandler.handle.mockReturnValue(of(mockResponse));

      const result = await interceptor.intercept(
        mockExecutionContext,
        mockCallHandler,
      );

      expect(mockCallHandler.handle).toHaveBeenCalled();
      expect(mockCacheManager.get).not.toHaveBeenCalled();

      // Observable'ı subscribe et ve sonucu kontrol et
      result.subscribe((response) => {
        expect(response).toEqual(mockResponse);
      });
    });

    it('should return cached response when cache hit occurs', async () => {
      // GET request mock'u
      const mockRequest = {
        method: 'GET',
        query: {},
        params: {},
        user: { id: 1 },
      };
      mockExecutionContext
        .switchToHttp()
        .getRequest.mockReturnValue(mockRequest);
      mockExecutionContext.getClass.mockReturnValue({ name: 'TestController' });
      mockExecutionContext.getHandler.mockReturnValue({ name: 'testMethod' });

      const cachedResponse = { data: 'cached-data' };
      mockCacheManager.get.mockResolvedValue(cachedResponse);

      // Custom key ve TTL yok
      mockReflector.get.mockReturnValue(undefined);

      const result = await interceptor.intercept(
        mockExecutionContext,
        mockCallHandler,
      );

      expect(mockCacheManager.get).toHaveBeenCalled();
      expect(mockCallHandler.handle).not.toHaveBeenCalled();

      // Observable'ı subscribe et ve sonucu kontrol et
      result.subscribe((response) => {
        expect(response).toEqual(cachedResponse);
      });
    });

    it('should call handler and cache response when cache miss occurs', async () => {
      // GET request mock'u
      const mockRequest = {
        method: 'GET',
        query: { page: '1' },
        params: { id: '123' },
        user: { id: 1 },
      };
      mockExecutionContext
        .switchToHttp()
        .getRequest.mockReturnValue(mockRequest);
      mockExecutionContext.getClass.mockReturnValue({ name: 'TestController' });
      mockExecutionContext.getHandler.mockReturnValue({ name: 'testMethod' });

      // Cache miss
      mockCacheManager.get.mockResolvedValue(null);

      const handlerResponse = { data: 'new-data' };
      mockCallHandler.handle.mockReturnValue(of(handlerResponse));

      // Custom key ve TTL yok
      mockReflector.get.mockReturnValue(undefined);

      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

      const result = await interceptor.intercept(
        mockExecutionContext,
        mockCallHandler,
      );

      expect(mockCacheManager.get).toHaveBeenCalled();
      expect(mockCallHandler.handle).toHaveBeenCalled();

      // Observable'ı subscribe et
      result.subscribe((response) => {
        expect(response).toEqual(handlerResponse);

        // Cache set işleminin async olarak çalışacağını bekle
        setTimeout(() => {
          expect(mockCacheManager.set).toHaveBeenCalled();
        }, 0);
      });

      consoleSpy.mockRestore();
    });

    it('should use custom cache key when provided', async () => {
      const customKey = 'custom-cache-key';
      const mockRequest = {
        method: 'GET',
        query: {},
        params: {},
      };
      mockExecutionContext
        .switchToHttp()
        .getRequest.mockReturnValue(mockRequest);

      // Custom key return et
      mockReflector.get.mockImplementation((metadataKey) => {
        if (metadataKey === CACHE_KEY_METADATA) {
          return customKey;
        }
        return undefined;
      });

      mockCacheManager.get.mockResolvedValue(null);
      mockCallHandler.handle.mockReturnValue(of({ data: 'test' }));

      await interceptor.intercept(mockExecutionContext, mockCallHandler);

      expect(mockCacheManager.get).toHaveBeenCalledWith(customKey);
    });

    it('should use custom TTL when provided', async () => {
      const customTTL = 120000; // 2 dakika
      const mockRequest = {
        method: 'GET',
        query: {},
        params: {},
      };
      mockExecutionContext
        .switchToHttp()
        .getRequest.mockReturnValue(mockRequest);
      mockExecutionContext.getClass.mockReturnValue({ name: 'TestController' });
      mockExecutionContext.getHandler.mockReturnValue({ name: 'testMethod' });

      // Custom TTL return et
      mockReflector.get.mockImplementation((metadataKey) => {
        if (metadataKey === CACHE_TTL_METADATA) {
          return customTTL;
        }
        return undefined;
      });

      mockCacheManager.get.mockResolvedValue(null);
      const handlerResponse = { data: 'test' };
      mockCallHandler.handle.mockReturnValue(of(handlerResponse));

      const result = await interceptor.intercept(
        mockExecutionContext,
        mockCallHandler,
      );

      // Observable'ı subscribe et
      result.subscribe(() => {
        setTimeout(() => {
          expect(mockCacheManager.set).toHaveBeenCalledWith(
            expect.any(String),
            handlerResponse,
            customTTL,
          );
        }, 0);
      });
    });

    it('should handle cache errors gracefully', async () => {
      const mockRequest = {
        method: 'GET',
        query: {},
        params: {},
      };
      mockExecutionContext
        .switchToHttp()
        .getRequest.mockReturnValue(mockRequest);
      mockExecutionContext.getClass.mockReturnValue({ name: 'TestController' });
      mockExecutionContext.getHandler.mockReturnValue({ name: 'testMethod' });

      // Cache get error
      mockCacheManager.get.mockRejectedValue(new Error('Cache error'));

      const handlerResponse = { data: 'test' };
      mockCallHandler.handle.mockReturnValue(of(handlerResponse));

      mockReflector.get.mockReturnValue(undefined);

      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      const result = await interceptor.intercept(
        mockExecutionContext,
        mockCallHandler,
      );

      expect(mockCallHandler.handle).toHaveBeenCalled();
      expect(consoleSpy).toHaveBeenCalled();

      result.subscribe((response) => {
        expect(response).toEqual(handlerResponse);
      });

      consoleSpy.mockRestore();
    });
  });
});
