import { IsString, IsOptional, IsEnum, IsBoolean } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { MediaType } from '@prisma/client';

/**
 * Galeri oluşturma DTO'su
 * Yeni medya dosyası yüklemek için gerekli veriler
 */
export class CreateGalleryDto {
  @ApiProperty({
    description: 'Medya başlığı',
    example: 'Saç Kesimi Örneği',
  })
  @IsString()
  title: string;

  @ApiPropertyOptional({
    description: 'Medya açıklaması',
    example: 'Modern bob kesim örneği',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    description: 'Medya türü',
    enum: MediaType,
    example: MediaType.IMAGE,
  })
  @IsEnum(MediaType)
  mediaType: MediaType;

  @ApiPropertyOptional({
    description: 'Medya aktif durumu',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
