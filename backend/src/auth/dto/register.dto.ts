import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsString,
  MinLength,
  IsOptional,
  IsEnum,
  Matches,
} from 'class-validator';
import { UserRole } from '@prisma/client';

/**
 * Register DTO - Kullanıcı kayıt verileri
 */
export class RegisterDto {
  @ApiProperty({
    description: 'Kullanıcının email adresi',
    example: 'customer@example.com',
    format: 'email',
  })
  @IsEmail({}, { message: 'Geçerli bir email adresi giriniz' })
  email: string;

  @ApiProperty({
    description: 'Kullanıcının şifresi',
    example: 'SecurePass123',
    minLength: 8,
  })
  @IsString({ message: 'Şifre metin olmalıdır' })
  @MinLength(8, { message: 'Şifre en az 8 karakter olmalıdır' })
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
    message: 'Şifre en az bir büyük harf, bir küçük harf ve bir rakam içermelidir',
  })
  password: string;

  @ApiProperty({
    description: 'Kullanıcının adı',
    example: 'Ayşe',
    minLength: 2,
  })
  @IsString({ message: 'Ad metin olmalıdır' })
  @MinLength(2, { message: 'Ad en az 2 karakter olmalıdır' })
  firstName: string;

  @ApiProperty({
    description: 'Kullanıcının soyadı',
    example: 'Yılmaz',
    minLength: 2,
  })
  @IsString({ message: 'Soyad metin olmalıdır' })
  @MinLength(2, { message: 'Soyad en az 2 karakter olmalıdır' })
  lastName: string;

  @ApiProperty({
    description: 'Kullanıcının telefon numarası',
    example: '5551234567',
    required: true,
  })
  @IsString({ message: 'Telefon metin olmalıdır' })
  @MinLength(10, { message: 'Telefon numarası en az 10 karakter olmalıdır' })
  phone: string;

  @ApiProperty({
    description: 'Kullanıcının rolü (opsiyonel, varsayılan: CUSTOMER)',
    enum: UserRole,
    example: UserRole.CUSTOMER,
    required: false,
  })
  @IsOptional()
  @IsEnum(UserRole, { message: 'Geçerli bir rol seçiniz' })
  role?: UserRole;
}
