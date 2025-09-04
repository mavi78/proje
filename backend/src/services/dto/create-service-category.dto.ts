import {
  IsString,
  IsOptional,
  IsBoolean,
  MinLength,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Hizmet kategorisi oluşturma DTO'su
 * Yeni hizmet kategorisi tanımlamak için kullanılır
 */
export class CreateServiceCategoryDto {
  @ApiProperty({
    description: 'Kategori adı',
    example: 'Saç Bakımı',
    minLength: 2,
    maxLength: 100,
  })
  @IsString()
  @MinLength(2, { message: 'Kategori adı en az 2 karakter olmalıdır' })
  @MaxLength(100, { message: 'Kategori adı en fazla 100 karakter olabilir' })
  name: string;

  @ApiPropertyOptional({
    description: 'Kategori açıklaması',
    example: 'Saç kesimi, boyama ve bakım hizmetleri',
    maxLength: 500,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Açıklama en fazla 500 karakter olabilir' })
  description?: string;

  @ApiPropertyOptional({
    description: 'Kategorinin aktif olup olmadığı',
    example: true,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
