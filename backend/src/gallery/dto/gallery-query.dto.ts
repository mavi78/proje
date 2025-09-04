import {
  IsOptional,
  IsEnum,
  IsBoolean,
  IsInt,
  Min,
  IsString,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { MediaType } from '@prisma/client';

/**
 * Galeri sorgu DTO'su
 * Galeri listesi filtreleme ve sayfalama için
 */
export class GalleryQueryDto {
  @ApiPropertyOptional({
    description: 'Medya türü filtresi',
    enum: MediaType,
  })
  @IsOptional()
  @IsEnum(MediaType)
  mediaType?: MediaType;

  @ApiPropertyOptional({
    description: 'Aktif durum filtresi',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  isActive?: boolean;

  @ApiPropertyOptional({
    description: 'Sayfa numarası',
    minimum: 1,
    default: 1,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Sayfa başına öğe sayısı',
    minimum: 1,
    default: 10,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  limit?: number = 10;

  @ApiPropertyOptional({
    description: 'Başlık araması',
  })
  @IsOptional()
  @IsString()
  search?: string;
}
