import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsString,
  MinLength,
  IsOptional,
  IsEnum,
} from 'class-validator';
import { UserRole } from '@prisma/client';

/**
 * Create User DTO - Kullanıcı oluşturma verileri
 */
export class CreateUserDto {
  @ApiProperty({
    description: 'Kullanıcının email adresi',
    example: 'staff@beautysalon.com',
    format: 'email',
  })
  @IsEmail({}, { message: 'Geçerli bir email adresi giriniz' })
  email: string;

  @ApiProperty({
    description: 'Kullanıcının şifresi',
    example: 'securePassword123',
    minLength: 6,
  })
  @IsString({ message: 'Şifre metin olmalıdır' })
  @MinLength(6, { message: 'Şifre en az 6 karakter olmalıdır' })
  password: string;

  @ApiProperty({
    description: 'Kullanıcının adı',
    example: 'Mehmet',
    minLength: 2,
  })
  @IsString({ message: 'Ad metin olmalıdır' })
  @MinLength(2, { message: 'Ad en az 2 karakter olmalıdır' })
  firstName: string;

  @ApiProperty({
    description: 'Kullanıcının soyadı',
    example: 'Demir',
    minLength: 2,
  })
  @IsString({ message: 'Soyad metin olmalıdır' })
  @MinLength(2, { message: 'Soyad en az 2 karakter olmalıdır' })
  lastName: string;

  @ApiProperty({
    description: 'Kullanıcının telefon numarası (opsiyonel)',
    example: '+90 555 987 65 43',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Telefon metin olmalıdır' })
  phone?: string;

  @ApiProperty({
    description: 'Kullanıcının rolü (opsiyonel, varsayılan: CUSTOMER)',
    enum: UserRole,
    example: UserRole.STAFF,
    required: false,
  })
  @IsOptional()
  @IsEnum(UserRole, { message: 'Geçerli bir rol seçiniz' })
  role?: UserRole;
}
