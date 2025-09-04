import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../../users/users.service';
import { JwtPayload, ValidatedUser } from '../interfaces/auth.interface';

/**
 * JWT Strategy - JWT token doğrulama stratejisi
 * Passport.js ile JWT token'larını doğrular ve kullanıcı bilgilerini çıkarır
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private usersService: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET') || 'fallback-secret',
    });
  }

  /**
   * JWT payload'ından kullanıcı bilgilerini doğrular
   * @param payload - JWT token payload'ı
   * @returns Promise<ValidatedUser> - Doğrulanmış kullanıcı bilgileri
   * @throws UnauthorizedException - Kullanıcı bulunamadığında
   */
  async validate(payload: JwtPayload): Promise<ValidatedUser> {
    const user = await this.usersService.findById(payload.sub);
    if (!user) {
      throw new UnauthorizedException('Kullanıcı bulunamadı');
    }

    return {
      id: user.id,
      sub: user.id, // Passport.js standardı için
      email: user.email,
      role: user.role,
      firstName: user.firstName,
      lastName: user.lastName,
    };
  }
}
