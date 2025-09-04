import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Local Auth Guard - Local strategy için guard
 * Email/password ile giriş yapan endpoint'leri korur
 * Login işleminde kullanılır
 */
@Injectable()
export class LocalAuthGuard extends AuthGuard('local') {}
