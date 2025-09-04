import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { DEFAULT_API_VERSION } from '../decorators/api-version.decorator';

/**
 * API versiyonlama için interceptor
 * Response'a API versiyonu bilgisini ekler
 */
@Injectable()
export class ApiVersionInterceptor implements NestInterceptor {
  constructor(private reflector: Reflector) {}

  /**
   * Request/Response'u intercept eder ve versiyon bilgisini ekler
   * @param context - Execution context
   * @param next - Call handler
   * @returns Observable - Modified response
   */
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const version =
      this.reflector.get<string>('version', context.getHandler()) ||
      DEFAULT_API_VERSION;

    return next.handle().pipe(
      map((data) => {
        // Response'a metadata ekle
        if (data && typeof data === 'object') {
          return {
            ...data,
            _metadata: {
              version: `v${version}`,
              timestamp: new Date().toISOString(),
              ...(data._metadata || {}),
            },
          };
        }
        return data;
      }),
    );
  }
}
