import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/**
 * Current User Decorator - Mevcut kullanıcı bilgilerini alır
 * JWT guard'dan gelen user bilgilerini endpoint'e inject eder
 */
export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);
