import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Inject,
} from '@nestjs/common';
import { Observable, of } from 'rxjs';
import { tap } from 'rxjs/operators';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { Reflector } from '@nestjs/core';

// Cache decorator metadata keys
const CACHE_KEY_METADATA = 'cache:key';
const CACHE_TTL_METADATA = 'cache:ttl';

/**
 * Gelişmiş Cache Interceptor - HTTP GET istekleri için otomatik caching
 * Context7 dokümantasyonuna göre sadece GET isteklerini cache'ler
 * Custom cache key/TTL desteği ve gelişmiş error handling sağlar
 */
@Injectable()
export class CacheInterceptor implements NestInterceptor {
  constructor(
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private reflector: Reflector,
  ) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<any>> {
    const request = context.switchToHttp().getRequest();

    // Sadece GET isteklerini cache'le (Context7 best practice)
    if (request.method !== 'GET') {
      return next.handle();
    }

    // Cache key'i oluştur
    const cacheKey = this.generateCacheKey(context, request);

    // Cache'den veri kontrol et
    try {
      const cachedResponse = await this.cacheManager.get(cacheKey);
      if (cachedResponse !== undefined && cachedResponse !== null) {
        console.log(`✅ Cache hit for key: ${cacheKey}`);
        return of(cachedResponse);
      }
    } catch (error) {
      console.error(`❌ Cache get error for key ${cacheKey}:`, error);
    }

    console.log(`⚠️  Cache miss for key: ${cacheKey}`);

    // Cache miss - request'i işle ve sonucu cache'le
    return next.handle().pipe(
      tap((response) => {
        if (response !== undefined && response !== null) {
          const ttl = this.getTTL(context);
          void this.cacheManager
            .set(cacheKey, response, ttl)
            .then(() => {
              console.log(
                `💾 Cached response for key: ${cacheKey} with TTL: ${ttl}ms`,
              );
            })
            .catch((error) => {
              console.error(`❌ Cache set error for key ${cacheKey}:`, error);
            });
        }
      }),
    );
  }

  /**
   * Cache key'i oluşturur - Gelişmiş key generation
   * @param context - Execution context
   * @param request - HTTP request
   * @returns string - Oluşturulan cache key
   */
  private generateCacheKey(context: ExecutionContext, request: any): string {
    // Custom cache key decorator'dan key al
    const customKey = this.reflector.get<string>(
      CACHE_KEY_METADATA,
      context.getHandler(),
    );

    if (customKey) {
      return this.buildDynamicKey(customKey, request);
    }

    // Default cache key oluştur: method_class_handler_queryParams_params
    const className = context.getClass().name;
    const methodName = context.getHandler().name;

    // Query parameters'ı serialize et
    const queryString = new URLSearchParams(request.query).toString();

    // Route parameters'ı serialize et
    const paramsString = JSON.stringify(request.params || {});

    // User ID'yi ekle (eğer varsa)
    const userId = request.user?.id || 'anonymous';

    return `${className}_${methodName}_${userId}_${queryString}_${paramsString}`;
  }

  /**
   * Dinamik cache key oluşturur - Mevcut implementasyonu korur
   * @param baseKey - Temel cache key
   * @param request - HTTP request
   * @returns string - Dinamik cache key
   */
  private buildDynamicKey(baseKey: string, request: any): string {
    const { params, query, user } = request;

    let dynamicKey = baseKey;

    // URL parametrelerini ekle
    if (params && Object.keys(params).length > 0) {
      const paramString = Object.entries(params)
        .map(([key, value]) => `${key}:${String(value)}`)
        .join(':');
      dynamicKey += `:params:${paramString}`;
    }

    // Query parametrelerini ekle
    if (query && Object.keys(query).length > 0) {
      const queryString = Object.entries(query)
        .sort(([a], [b]) => a.localeCompare(b)) // Tutarlılık için sırala
        .map(([key, value]) => `${key}:${String(value)}`)
        .join(':');
      dynamicKey += `:query:${queryString}`;
    }

    // Kullanıcı ID'sini ekle (kullanıcıya özel cache için)
    if (user && user.id) {
      dynamicKey += `:user:${user.id}`;
    }

    return dynamicKey;
  }

  /**
   * TTL değerini alır - Context7 best practices
   * @param context - Execution context
   * @returns number - TTL değeri (milliseconds)
   */
  private getTTL(context: ExecutionContext): number {
    // Custom TTL decorator'dan değer al
    const customTTL = this.reflector.get<number>(
      CACHE_TTL_METADATA,
      context.getHandler(),
    );

    // Custom TTL varsa kullan, yoksa default 5 dakika (Context7 recommendation)
    return customTTL || 300000; // 5 dakika default
  }
}
