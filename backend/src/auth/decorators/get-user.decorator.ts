import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/**
 * GetUser decorator
 * JWT token'dan kullanıcı bilgilerini çıkarır
 */
export const GetUser = createParamDecorator(
  (data: string | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user;

    return data ? user?.[data] : user;
  },
);
