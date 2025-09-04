import {
  IsString,
  IsOptional,
  IsDecimal,
  IsInt,
  IsBoolean,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

/**
 * Hizmet oluşturma DTO'su
 * Yeni hizmet tanımlamak için kullanılır
 */
export class CreateServiceDto {
  @ApiProperty({
    description: 'Hizmet adı',
    example: 'Saç Kesimi',
  })
  @IsString()
  name: string;

  @ApiPropertyOptional({
    description: 'Hizmet açıklaması',
    example: 'Profesyonel saç kesimi ve şekillendirme',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    description: 'Hizmet fiyatı (TL)',
    example: 150.0,
  })
  @Transform(({ value }) => parseFloat(value))
  @IsDecimal(
    { decimal_digits: '0,2' },
    { message: 'Fiyat en fazla 2 ondalık basamak içerebilir' },
  )
  @Min(0, { message: "Fiyat 0'dan küçük olamaz" })
  price: number;

  @ApiProperty({
    description: 'Hizmet süresi (dakika)',
    example: 60,
  })
  @Transform(({ value }) => parseInt(value))
  @IsInt()
  @Min(1, { message: 'Süre en az 1 dakika olmalıdır' })
  @Max(480, { message: 'Süre en fazla 8 saat (480 dakika) olabilir' })
  duration: number;

  @ApiPropertyOptional({
    description: 'Hizmet kategorisi ID',
    example: 1,
  })
  @IsOptional()
  @Transform(({ value }) => (value ? parseInt(value) : null))
  @IsInt()
  @Min(1, { message: 'Kategori ID geçerli bir sayı olmalıdır' })
  categoryId?: number;

  @ApiPropertyOptional({
    description: 'Hizmetin aktif olup olmadığı',
    example: true,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
