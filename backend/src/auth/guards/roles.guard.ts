import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@prisma/client';
import { ROLES_KEY } from '../decorators/roles.decorator';

/**
 * Roles Guard - Rol tabanlı yetkilendirme guard'ı
 * Endpoint'lere sadece belirtilen rollerdeki kullanıcıların erişimini sağlar
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  /**
   * Kullanıcının gerekli role sahip olup olmadığını kontrol eder
   * @param context - Execution context
   * @returns boolean - Erişim izni var mı?
   */
  canActivate(context: ExecutionContext): boolean {
    // Endpoint için gerekli roller
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    // Rol gereksinimi yoksa erişime izin ver
    if (!requiredRoles) {
      return true;
    }

    // Request'ten kullanıcı bilgilerini al
    const { user } = context.switchToHttp().getRequest();

    // Kullanıcının rolü gerekli roller arasında var mı?
    return requiredRoles.some((role) => user.role === role);
  }
}
