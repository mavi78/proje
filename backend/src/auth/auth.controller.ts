import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
  Request,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiSecurity,
} from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { Public } from './decorators/public.decorator';
import { LocalAuthGuard } from './guards/local-auth.guard';
import { AuthResult } from './interfaces/auth.interface';
import { ApiVersion } from '../common/decorators/api-version.decorator';

/**
 * Auth Controller - Kimlik doğrulama endpoint'lerini yönetir
 * Login, register ve token yenileme işlemleri
 */
@ApiTags('auth')
@Controller({ path: 'auth', version: '1' })
@ApiVersion('1')
export class AuthController {
  constructor(private authService: AuthService) {}

  /**
   * Kullanıcı girişi endpoint'i
   * POST /api/v1/auth/login
   * Local strategy kullanarak email/password doğrulaması yapar
   */
  @Post('login')
  @Public() // Giriş endpoint'i herkese açık
  @UseGuards(LocalAuthGuard) // Local strategy guard'ı kullan
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Kullanıcı girişi',
    description: 'Email ve şifre ile kullanıcı girişi yapar, JWT token döner',
  })
  @ApiBody({ type: LoginDto })
  @ApiSecurity('CSRF-token')
  @ApiResponse({
    status: 200,
    description: 'Başarılı giriş',
    schema: {
      type: 'object',
      properties: {
        accessToken: { type: 'string', description: 'JWT access token' },
        refreshToken: { type: 'string', description: 'JWT refresh token' },
        user: {
          type: 'object',
          properties: {
            id: { type: 'number' },
            email: { type: 'string' },
            firstName: { type: 'string' },
            lastName: { type: 'string' },
            role: { type: 'string', enum: ['ADMIN', 'STAFF', 'CUSTOMER'] },
          },
        },
        _metadata: {
          type: 'object',
          properties: {
            version: { type: 'string', example: 'v1' },
            timestamp: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Geçersiz kimlik bilgileri',
  })
  @ApiResponse({
    status: 403,
    description: 'CSRF token eksik veya geçersiz',
  })
  async login(@Request() req): Promise<AuthResult> {
    // LocalAuthGuard doğrulamayı yapmış, kullanıcı req.user'da mevcut
    return this.authService.generateAuthResult(req.user);
  }

  /**
   * Kullanıcı kaydı endpoint'i
   * POST /api/v1/auth/register
   */
  @Post('register')
  @Public() // Kayıt endpoint'i herkese açık
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Kullanıcı kaydı',
    description: 'Yeni kullanıcı hesabı oluşturur',
  })
  @ApiBody({ type: RegisterDto })
  @ApiSecurity('CSRF-token')
  @ApiResponse({
    status: 201,
    description: 'Başarılı kayıt',
    schema: {
      type: 'object',
      properties: {
        id: { type: 'number' },
        email: { type: 'string' },
        firstName: { type: 'string' },
        lastName: { type: 'string' },
        role: { type: 'string', enum: ['CUSTOMER'] },
        _metadata: {
          type: 'object',
          properties: {
            version: { type: 'string', example: 'v1' },
            timestamp: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Geçersiz veri veya email zaten kullanımda',
  })
  @ApiResponse({
    status: 403,
    description: 'CSRF token eksik veya geçersiz',
  })
  async register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  /**
   * Token yenileme endpoint'i
   * POST /api/v1/auth/refresh
   */
  @Post('refresh')
  @Public() // Token yenileme endpoint'i herkese açık
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Token yenileme',
    description: 'Refresh token ile yeni access token alır',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        refreshToken: { type: 'string', description: 'Geçerli refresh token' },
      },
      required: ['refreshToken'],
    },
  })
  @ApiSecurity('CSRF-token')
  @ApiResponse({
    status: 200,
    description: 'Başarılı token yenileme',
    schema: {
      type: 'object',
      properties: {
        accessToken: { type: 'string', description: 'Yeni JWT access token' },
        refreshToken: { type: 'string', description: 'Yeni JWT refresh token' },
        _metadata: {
          type: 'object',
          properties: {
            version: { type: 'string', example: 'v1' },
            timestamp: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Geçersiz veya süresi dolmuş refresh token',
  })
  @ApiResponse({
    status: 403,
    description: 'CSRF token eksik veya geçersiz',
  })
  async refresh(@Body('refreshToken') refreshToken: string) {
    return this.authService.refreshTokens(refreshToken);
  }
}
