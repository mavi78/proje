import { SetMetadata } from '@nestjs/common';
import { UserRole } from '@prisma/client';

/**
 * Roles Decorator - Endpoint'ler için gerekli rolleri belirtir
 * Bu decorator ile işaretlenen endpoint'ler sadece belirtilen rollerdeki kullanıcılar tarafından erişilebilir
 */
export const ROLES_KEY = 'roles';
export const Roles = (roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
