import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Inject,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { Reflector } from '@nestjs/core';
import { CACHE_INVALIDATE_METADATA } from '../decorators/cache.decorators';

/**
 * Cache Invalidation Interceptor
 * Method çalıştıktan sonra belirtilen cache pattern'lerini temizler
 * Bu interceptor genellikle POST, PUT, DELETE işlemlerinde kullanılır
 */
@Injectable()
export class CacheInvalidationInterceptor implements NestInterceptor {
  constructor(
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private reflector: Reflector,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    return next.handle().pipe(
      tap((response) => {
        // Sadece başarılı response'larda cache invalidation yap
        if (response !== undefined && response !== null) {
          void this.invalidateCache(context).catch((error) => {
            console.error('Cache invalidation error:', error);
          });
        }
      }),
    );
  }

  /**
   * Cache invalidation işlemini gerçekleştirir
   * @param context - Execution context
   */
  private async invalidateCache(context: ExecutionContext): Promise<void> {
    // Invalidation pattern'lerini al
    const patterns = this.reflector.get<string[]>(
      CACHE_INVALIDATE_METADATA,
      context.getHandler(),
    );

    if (!patterns || patterns.length === 0) {
      return;
    }

    const request = context.switchToHttp().getRequest();
    const userId = request.user?.id;

    for (const pattern of patterns) {
      try {
        // Pattern'i process et (user ID gibi dynamic değerleri replace et)
        const processedPattern = this.processPattern(pattern, { userId });

        // Şimdilik basit key silme işlemi yapıyoruz
        // Gerçek pattern matching için Redis-specific implementasyon gerekebilir
        await this.deleteByPattern(processedPattern);

        console.log(`🗑️  Cache invalidated for pattern: ${processedPattern}`);
      } catch (error) {
        console.error(
          `❌ Cache invalidation error for pattern ${pattern}:`,
          error,
        );
      }
    }
  }

  /**
   * Pattern'i process eder ve dynamic değerleri replace eder
   * @param pattern - Cache pattern
   * @param variables - Replace edilecek değişkenler
   * @returns string - Process edilmiş pattern
   */
  private processPattern(
    pattern: string,
    variables: Record<string, any>,
  ): string {
    let processedPattern = pattern;

    // Dynamic değişkenleri replace et
    Object.entries(variables).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        processedPattern = processedPattern.replace(
          `{${key}}`,
          value.toString(),
        );
      }
    });

    return processedPattern;
  }

  /**
   * Pattern'e göre cache key'lerini siler
   * Not: Bu basit implementasyon, gerçek pattern matching için Redis-specific kod gerekebilir
   * @param pattern - Silinecek pattern
   */
  private async deleteByPattern(pattern: string): Promise<void> {
    try {
      // Basit implementasyon - exact match
      if (!pattern.includes('*')) {
        await this.cacheManager.del(pattern);
        return;
      }

      // Pattern matching için Redis-specific implementasyon gerekebilir
      // Şimdilik warning log'u bırakıyoruz
      console.warn(
        `⚠️  Pattern matching not fully implemented for: ${pattern}`,
      );

      // Eğer pattern "user:*" gibi basit bir pattern ise,
      // tüm cache'i temizlemeyi düşünebiliriz (dikkatli kullanılmalı)
      if (pattern === '*' || pattern === 'all') {
        await this.cacheManager.clear();
      }
    } catch (error) {
      console.error(`❌ Delete by pattern error for ${pattern}:`, error);
    }
  }
}
