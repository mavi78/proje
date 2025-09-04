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
import {
  CACHE_KEY_METADATA,
  CACHE_TTL_METADATA,
} from '../decorators/cache.decorators';

/**
 * Gelişmiş Cache Interceptor - HTTP GET istekleri için otomatik caching
 * Bu interceptor sadece GET isteklerini cache'ler ve custom cache key/TTL desteği sağlar
 */
@Injectable()
export class CustomCacheInterceptor implements NestInterceptor {
  constructor(
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private reflector: Reflector,
  ) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<any>> {
    const request = context.switchToHttp().getRequest();

    // Sadece GET isteklerini cache'le
    if (request.method !== 'GET') {
      return next.handle();
    }

    // Cache key'i oluştur
    const cacheKey = this.generateCacheKey(context, request);

    // Cache'den veri kontrol et
    try {
      const cachedResponse = await this.cacheManager.get(cacheKey);
      if (cachedResponse !== undefined && cachedResponse !== null) {
        console.log(`Cache hit for key: ${cacheKey}`);
        return of(cachedResponse);
      }
    } catch (error) {
      console.error(`Cache get error for key ${cacheKey}:`, error);
    }

    console.log(`Cache miss for key: ${cacheKey}`);

    // Cache miss - request'i işle ve sonucu cache'le
    return next.handle().pipe(
      tap((response) => {
        if (response !== undefined && response !== null) {
          const ttl = this.getTTL(context);
          void this.cacheManager
            .set(cacheKey, response, ttl)
            .then(() => {
              console.log(
                `Cached response for key: ${cacheKey} with TTL: ${ttl}ms`,
              );
            })
            .catch((error) => {
              console.error(`Cache set error for key ${cacheKey}:`, error);
            });
        }
      }),
    );
  }

  /**
   * Cache key'i oluşturur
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
      return customKey;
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
   * TTL değerini alır
   * @param context - Execution context
   * @returns number - TTL değeri (milliseconds)
   */
  private getTTL(context: ExecutionContext): number {
    // Custom TTL decorator'dan değer al
    const customTTL = this.reflector.get<number>(
      CACHE_TTL_METADATA,
      context.getHandler(),
    );

    // Custom TTL varsa kullan, yoksa default 5 dakika
    return customTTL || 300000; // 5 dakika default
  }
}
