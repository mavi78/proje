import { IsString, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { MediaType } from '@prisma/client';

/**
 * Medya yükleme DTO'su
 * Dosya yükleme işlemi için metadata bilgileri
 */
export class UploadMediaDto {
  @ApiProperty({
    description: 'Medya başlığı',
    example: 'Yeni Saç Modeli',
  })
  @IsString({ message: 'Başlık geçerli bir string olmalıdır' })
  title: string;

  @ApiPropertyOptional({
    description: 'Medya açıklaması - isteğe bağlı',
    example: 'Bu sezon trend olan saç modeli örneği',
  })
  @IsOptional()
  @IsString({ message: 'Açıklama geçerli bir string olmalıdır' })
  description?: string;

  @ApiProperty({
    description: 'Medya türü',
    enum: MediaType,
    example: MediaType.IMAGE,
  })
  @IsEnum(MediaType, { message: 'Geçerli bir medya türü seçiniz' })
  mediaType: MediaType;
}
