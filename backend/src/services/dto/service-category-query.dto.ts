import { IsOptional, IsBoolean, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

/**
 * Hizmet kategorisi sorgulama DTO'su
 * Hizmet kategorilerini filtrelemek için kullanılır
 */
export class ServiceCategoryQueryDto {
  @ApiPropertyOptional({
    description: 'Aktif kategorileri filtreleme',
    example: true,
  })
  @IsOptional()
  @Transform(({ value }) => value === 'true')
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    description: 'Kategori adında arama',
    example: 'saç',
  })
  @IsOptional()
  @IsString()
  search?: string;
}
