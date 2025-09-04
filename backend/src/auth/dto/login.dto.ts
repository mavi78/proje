import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength } from 'class-validator';

/**
 * Kullanıcı giriş DTO'su
 * Login endpoint'i için gerekli veri yapısı
 */
export class LoginDto {
  /**
   * Kullanıcının email adresi
   */
  @ApiProperty({
    description: 'Kullanıcının email adresi',
    example: 'admin@beautysalon.com',
    format: 'email',
  })
  @IsEmail({}, { message: 'Geçerli bir email adresi giriniz' })
  email: string;

  /**
   * Kullanıcının şifresi
   */
  @ApiProperty({
    description: 'Kullanıcının şifresi',
    example: 'securePassword123',
    minLength: 6,
  })
  @IsString({ message: 'Şifre metin formatında olmalıdır' })
  @MinLength(6, { message: 'Şifre en az 6 karakter olmalıdır' })
  password: string;
}
