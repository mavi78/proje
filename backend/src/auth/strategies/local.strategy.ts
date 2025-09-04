import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-local';
import { AuthService } from '../auth.service';
import { ValidatedUser } from '../interfaces/auth.interface';

/**
 * Local Strategy - Kullanıcı adı/şifre doğrulama stratejisi
 * Passport.js ile email/password kombinasyonunu doğrular
 * Login endpoint'inde kullanılır
 */
@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  constructor(private authService: AuthService) {
    super({
      usernameField: 'email', // Email alanını username olarak kullan
      passwordField: 'password',
    });
  }

  /**
   * Kullanıcı kimlik bilgilerini doğrular
   * @param email - Kullanıcının email adresi
   * @param password - Kullanıcının şifresi
   * @returns Promise<ValidatedUser> - Doğrulanmış kullanıcı bilgileri
   * @throws UnauthorizedException - Geçersiz kimlik bilgileri durumunda
   */
  async validate(email: string, password: string): Promise<ValidatedUser> {
    const user = await this.authService.validateUser(email, password);
    if (!user) {
      throw new UnauthorizedException('Geçersiz email veya şifre');
    }
    return user;
  }
}
