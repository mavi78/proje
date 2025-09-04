import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsDecimal,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { Decimal } from '@prisma/client/runtime/library';

/**
 * İndirim doğrulama DTO'su
 * İndirim kodunu doğrulamak ve uygulamak için kullanılır
 */
export class ValidateDiscountDto {
  /**
   * İndirim kodu
   */
  @ApiProperty({
    description: 'Doğrulanacak indirim kodu',
    example: 'YENIMUST20',
  })
  @IsString()
  @IsNotEmpty({ message: 'İndirim kodu boş olamaz' })
  @Transform(({ value }) => value?.toUpperCase()) // Büyük harfe çevir
  code: string;

  /**
   * Toplam tutar (indirim hesaplaması için)
   */
  @ApiPropertyOptional({
    description: 'İndirim uygulanacak toplam tutar',
    example: 100.0,
  })
  @IsOptional()
  @IsDecimal(
    { decimal_digits: '0,2' },
    { message: 'Geçerli bir tutar giriniz' },
  )
  @Min(0, { message: "Tutar 0'dan küçük olamaz" })
  @Transform(({ value }) => (value ? new Decimal(value) : undefined))
  totalAmount?: Decimal;
}

/**
 * İndirim uygulama sonucu DTO'su
 */
export class DiscountApplicationResultDto {
  @ApiProperty({
    description: 'İndirim geçerli mi?',
    example: true,
  })
  isValid: boolean;

  @ApiProperty({
    description: 'İndirim tutarı',
    example: 20.0,
  })
  discountAmount: number;

  @ApiProperty({
    description: 'İndirimli toplam tutar',
    example: 80.0,
  })
  finalAmount: number;

  @ApiPropertyOptional({
    description: 'İndirim detayları (geçerli ise)',
  })
  discount?: {
    id: number;
    name: string;
    code: string;
    percentage?: number;
    fixedAmount?: number;
  } | null;

  @ApiPropertyOptional({
    description: 'Hata mesajı (geçersiz ise)',
    example: 'İndirim kodu geçersiz veya süresi dolmuş',
  })
  message?: string;
}
