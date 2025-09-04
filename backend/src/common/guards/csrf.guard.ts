import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import * as crypto from 'crypto';

/**
 * CSRF koruması için custom guard
 * Double Submit Cookie pattern kullanır
 */
@Injectable()
export class CsrfGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  /**
   * CSRF token doğrulaması yapar
   * @param context - Execution context
   * @returns boolean - İstek geçerli mi
   */
  canActivate(context: ExecutionContext): boolean {
    // Metadata'dan CSRF skip kontrolü
    const skipCsrf = this.reflector.get<boolean>(
      'skipCsrf',
      context.getHandler(),
    );

    if (skipCsrf) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const method = request.method.toUpperCase();

    // GET, HEAD, OPTIONS istekleri için CSRF kontrolü yapma
    if (['GET', 'HEAD', 'OPTIONS'].includes(method)) {
      return true;
    }

    // CSRF token kontrolü
    const csrfTokenFromHeader = request.headers['x-csrf-token'] as string;
    const csrfTokenFromCookie = request.cookies?.['csrf-token'];

    if (!csrfTokenFromHeader || !csrfTokenFromCookie) {
      throw new ForbiddenException('CSRF token missing');
    }

    // Token'ları karşılaştır
    if (csrfTokenFromHeader !== csrfTokenFromCookie) {
      throw new ForbiddenException('CSRF token mismatch');
    }

    return true;
  }

  /**
   * Yeni CSRF token oluşturur
   * @returns string - CSRF token
   */
  static generateCsrfToken(): string {
    return crypto.randomBytes(32).toString('hex');
  }
}
