import {
  IsString,
  IsOptional,
  IsDecimal,
  IsDateString,
  IsBoolean,
  ValidateIf,
  IsNotEmpty,
  MinLength,
  MaxLength,
  Min,
  Max,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Decimal } from '@prisma/client/runtime/library';

/**
 * İndirim oluşturma DTO'su
 * Yeni indirim tanımlamak için gerekli tüm alanları içerir
 */
export class CreateDiscountDto {
  /**
   * İndirim adı - kullanıcı dostu açıklama
   */
  @ApiProperty({
    description: 'İndirim kampanyasının adı',
    example: 'Yeni Müşteri İndirimi',
    minLength: 3,
    maxLength: 100,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(3, { message: 'İndirim adı en az 3 karakter olmalıdır' })
  @MaxLength(100, { message: 'İndirim adı en fazla 100 karakter olabilir' })
  name: string;

  /**
   * İndirim kodu - opsiyonel, benzersiz olmalı
   */
  @ApiPropertyOptional({
    description: 'İndirim kodu (opsiyonel, benzersiz)',
    example: 'YENIMUST20',
    minLength: 3,
    maxLength: 20,
  })
  @IsOptional()
  @IsString()
  @MinLength(3, { message: 'İndirim kodu en az 3 karakter olmalıdır' })
  @MaxLength(20, { message: 'İndirim kodu en fazla 20 karakter olabilir' })
  @Transform(({ value }) => value?.toUpperCase()) // Büyük harfe çevir
  code?: string;

  /**
   * Yüzde indirim oranı (0-100 arası)
   * percentage veya fixedAmount'tan biri zorunlu
   */
  @ApiPropertyOptional({
    description: 'Yüzde indirim oranı (0-100 arası)',
    example: 20.5,
    minimum: 0,
    maximum: 100,
  })
  @IsOptional()
  @IsDecimal(
    { decimal_digits: '0,2' },
    {
      message: 'Geçerli bir yüzde değeri giriniz (en fazla 2 ondalık basamak)',
    },
  )
  @Min(0, { message: "İndirim oranı 0'dan küçük olamaz" })
  @Max(100, { message: "İndirim oranı 100'den büyük olamaz" })
  @ValidateIf((o) => !o.fixedAmount || o.percentage !== undefined)
  @Transform(({ value }) => (value ? new Decimal(value) : undefined))
  percentage?: Decimal;

  /**
   * Sabit indirim tutarı
   * percentage veya fixedAmount'tan biri zorunlu
   */
  @ApiPropertyOptional({
    description: 'Sabit indirim tutarı (TL)',
    example: 50.0,
    minimum: 0,
  })
  @IsOptional()
  @IsDecimal(
    { decimal_digits: '0,2' },
    { message: 'Geçerli bir tutar giriniz (en fazla 2 ondalık basamak)' },
  )
  @Min(0, { message: "İndirim tutarı 0'dan küçük olamaz" })
  @ValidateIf((o) => !o.percentage || o.fixedAmount !== undefined)
  @Transform(({ value }) => (value ? new Decimal(value) : undefined))
  fixedAmount?: Decimal;

  /**
   * İndirim geçerlilik başlangıç tarihi
   */
  @ApiProperty({
    description: 'İndirim geçerlilik başlangıç tarihi',
    example: '2024-01-01T00:00:00.000Z',
  })
  @IsDateString({}, { message: 'Geçerli bir başlangıç tarihi giriniz' })
  validFrom: string;

  /**
   * İndirim geçerlilik bitiş tarihi
   */
  @ApiProperty({
    description: 'İndirim geçerlilik bitiş tarihi',
    example: '2024-12-31T23:59:59.000Z',
  })
  @IsDateString({}, { message: 'Geçerli bir bitiş tarihi giriniz' })
  validTo: string;

  /**
   * İndirim aktif durumu
   */
  @ApiPropertyOptional({
    description: 'İndirim aktif durumu',
    example: true,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}
