import { IsOptional, IsBoolean, IsString, IsInt, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

/**
 * Hizmet sorgulama DTO'su
 * Hizmetleri filtrelemek için kullanılır
 */
export class ServiceQueryDto {
  @ApiPropertyOptional({
    description: 'Aktif hizmetleri filtreleme',
    example: true,
  })
  @IsOptional()
  @Transform(({ value }) => value === 'true')
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    description: 'Hizmet adında arama',
    example: 'saç',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    description: 'Kategori ID ile filtreleme',
    example: 1,
  })
  @IsOptional()
  @Transform(({ value }) => (value ? parseInt(value) : undefined))
  @IsInt()
  @Min(1, { message: 'Kategori ID geçerli bir sayı olmalıdır' })
  categoryId?: number;
}
