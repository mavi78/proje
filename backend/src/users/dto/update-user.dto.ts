import { PartialType } from '@nestjs/swagger';
import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsEnum } from 'class-validator';
import { CreateUserDto } from './create-user.dto';
import { UserRole } from '@prisma/client';

/**
 * Update User DTO - Kullanıcı güncelleme verileri
 * CreateUserDto'nun tüm alanlarını opsiyonel yapar
 */
export class UpdateUserDto extends PartialType(CreateUserDto) {
  @ApiProperty({
    description: 'Kullanıcının rolü (sadece admin değiştirebilir)',
    enum: UserRole,
    example: UserRole.STAFF,
    required: false,
  })
  @IsOptional()
  @IsEnum(UserRole, { message: 'Geçerli bir rol seçiniz' })
  role?: UserRole;
}
