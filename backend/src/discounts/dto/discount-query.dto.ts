import { IsOptional, IsString, IsBoolean, IsDateString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

/**
 * İndirim sorgulama DTO'su
 * İndirim listesi filtreleme ve arama için kullanılır
 */
export class DiscountQueryDto {
  /**
   * İndirim adında arama
   * @example "Yeni Müşteri"
   */
  @ApiPropertyOptional({
    description: 'İndirim adında arama',
    example: 'Yeni Müşteri',
  })
  @IsOptional()
  @IsString()
  search?: string;

  /**
   * İndirim kodu ile filtreleme
   * @example "YENIMUST20"
   */
  @ApiPropertyOptional({
    description: 'İndirim kodu ile filtreleme',
    example: 'YENIMUST20',
  })
  @IsOptional()
  @IsString()
  code?: string;

  /**
   * Aktif duruma göre filtreleme
   * @example true
   */
  @ApiPropertyOptional({
    description: 'Aktif duruma göre filtreleme',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
  })
  isActive?: boolean;

  /**
   * Geçerli indirimleri filtreleme (şu anda geçerli olanlar)
   * @example true
   */
  @ApiPropertyOptional({
    description: 'Geçerli indirimleri filtreleme (şu anda geçerli olanlar)',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
  })
  isValid?: boolean;

  /**
   * Belirli bir tarihte geçerli indirimleri filtreleme
   * @example "2024-06-15T10:00:00.000Z"
   */
  @ApiPropertyOptional({
    description: 'Belirli bir tarihte geçerli indirimleri filtreleme',
    example: '2024-06-15T10:00:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  validAt?: string;
}
