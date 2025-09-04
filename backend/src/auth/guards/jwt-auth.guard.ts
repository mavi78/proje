import { Injectable, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

/**
 * JWT Auth Guard - JWT kimlik doğrulama guard'ı
 * Tüm endpoint'leri JWT token ile korur, @Public() decorator'ı olanlar hariç
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) {
    super();
  }

  /**
   * Endpoint'in korunup korunmayacağını belirler
   * @param context - Execution context
   * @returns boolean - Guard aktif mi?
   */
  canActivate(context: ExecutionContext) {
    // @Public() decorator'ı varsa guard'ı atla
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    return super.canActivate(context);
  }
}
