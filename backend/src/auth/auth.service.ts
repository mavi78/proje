import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import {
  AuthResult,
  TokenResult,
  ValidatedUser,
  JwtPayload,
} from './interfaces/auth.interface';

/**
 * Auth Service - Kimlik doğrulama işlemlerini yönetir
 * Login, register, token oluşturma ve doğrulama işlemleri
 */
@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  /**
   * Kullanıcı girişi yapar
   * @param loginDto - Giriş bilgileri
   * @returns Promise<AuthResult> - Giriş sonucu ve token'lar
   */
  async login(loginDto: LoginDto) {
    const { email, password } = loginDto;

    // Kullanıcıyı email ile bul
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      throw new UnauthorizedException('Geçersiz email veya şifre');
    }

    // Şifreyi doğrula
    const isPasswordValid = await this.usersService.validatePassword(
      password,
      user.password,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('Geçersiz email veya şifre');
    }

    // Token'ları oluştur
    const tokens = await this.generateTokens(user.id, user.email, user.role);

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        staff: (user as any).staff, // Include relation if exists
      },
      ...tokens,
    };
  }

  /**
   * Yeni kullanıcı kaydı yapar
   * @param registerDto - Kayıt bilgileri
   * @returns Promise<AuthResult> - Kayıt sonucu ve token'lar
   */
  async register(registerDto: RegisterDto) {
    // Email'in daha önce kullanılıp kullanılmadığını kontrol et
    const existingUser = await this.usersService.findByEmail(registerDto.email);
    if (existingUser) {
      throw new ConflictException('Bu email adresi zaten kullanılıyor');
    }

    // Yeni kullanıcı oluştur
    const user = await this.usersService.create(registerDto);

    // Token'ları oluştur
    const tokens = await this.generateTokens(user.id, user.email, user.role);

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
      },
      ...tokens,
    };
  }

  /**
   * Refresh token ile yeni access token oluşturur
   * @param refreshToken - Refresh token
   * @returns Promise<TokenResult> - Yeni token'lar
   */
  async refreshTokens(refreshToken: string) {
    try {
      // Refresh token'ı doğrula
      const payload = this.jwtService.verify(refreshToken, {
        secret: this.configService.get<string>('JWT_SECRET'),
      });

      // Kullanıcıyı kontrol et
      const user = await this.usersService.findById(payload.sub);
      if (!user) {
        throw new UnauthorizedException('Geçersiz refresh token');
      }

      // Yeni token'ları oluştur
      return this.generateTokens(user.id, user.email, user.role);
    } catch {
      throw new UnauthorizedException('Geçersiz refresh token');
    }
  }

  /**
   * Kullanıcı kimlik bilgilerini doğrular (Local Strategy için)
   * @param email - Kullanıcının email adresi
   * @param password - Kullanıcının şifresi
   * @returns Promise<ValidatedUser | null> - Doğrulanmış kullanıcı veya null
   */
  async validateUser(
    email: string,
    password: string,
  ): Promise<ValidatedUser | null> {
    // Kullanıcıyı email ile bul
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      return null;
    }

    // Şifreyi doğrula
    const isPasswordValid = await this.usersService.validatePassword(
      password,
      user.password,
    );
    if (!isPasswordValid) {
      return null;
    }

    // Şifreyi çıkararak kullanıcı bilgilerini döndür
    return {
      id: user.id,
      sub: user.id,
      email: user.email,
      role: user.role,
      firstName: user.firstName,
      lastName: user.lastName,
    };
  }

  /**
   * Doğrulanmış kullanıcı için auth result oluşturur
   * @param validatedUser - Doğrulanmış kullanıcı bilgileri
   * @returns Promise<AuthResult> - Token'lar ile birlikte kullanıcı bilgileri
   */
  async generateAuthResult(validatedUser: ValidatedUser): Promise<AuthResult> {
    // Tam kullanıcı bilgilerini al (staff relation ile birlikte)
    const user = await this.usersService.findById(validatedUser.id);

    if (!user) {
      throw new UnauthorizedException('Kullanıcı bulunamadı');
    }

    // Token'ları oluştur
    const tokens = await this.generateTokens(user.id, user.email, user.role);

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        staff: (user as any).staff, // Include relation if exists
      },
      ...tokens,
    };
  }

  /**
   * JWT token'larını oluşturur
   * @param userId - Kullanıcı ID'si
   * @param email - Kullanıcı email'i
   * @param role - Kullanıcı rolü
   * @returns Promise<TokenResult> - Access ve refresh token'lar
   */
  private async generateTokens(
    userId: number,
    email: string,
    role: string,
  ): Promise<TokenResult> {
    const payload: JwtPayload = { sub: userId, email, role };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        expiresIn: this.configService.get<string>('JWT_EXPIRES_IN', '15m'),
      }),
      this.jwtService.signAsync(payload, {
        expiresIn: this.configService.get<string>(
          'JWT_REFRESH_EXPIRES_IN',
          '7d',
        ),
      }),
    ]);

    return {
      accessToken,
      refreshToken,
    };
  }

  /**
   * Token'dan kullanıcı bilgilerini çıkarır
   * @param token - JWT token
   * @returns JwtPayload - Kullanıcı bilgileri
   * @throws UnauthorizedException - Geçersiz token durumunda
   */
  async validateToken(token: string): Promise<JwtPayload> {
    try {
      return this.jwtService.verify(token, {
        secret: this.configService.get<string>('JWT_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Geçersiz token');
    }
  }
}
