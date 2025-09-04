import {
  IsInt,
  IsDecimal,
  IsEnum,
  IsOptional,
  IsString,
  Min,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { PaymentMethod } from '@prisma/client';

/**
 * Hizmet bilgisi DTO'su
 * Ödeme işleminde kullanılacak hizmet bilgilerini içerir
 */
export class PaymentServiceDto {
  /**
   * Hizmet ID'si
   * @example 1
   */
  @ApiProperty({
    description: "Hizmet ID'si",
    example: 1,
  })
  @IsInt()
  @Min(1)
  serviceId: number;

  /**
   * Hizmet adedi
   * @example 1
   */
  @ApiProperty({
    description: 'Hizmet adedi',
    example: 1,
    minimum: 1,
  })
  @IsInt()
  @Min(1)
  quantity: number;

  /**
   * Birim fiyat (opsiyonel - hizmet fiyatını override etmek için)
   * @example 75.00
   */
  @ApiPropertyOptional({
    description:
      'Birim fiyat (opsiyonel - hizmet fiyatını override etmek için)',
    example: 75.0,
    minimum: 0,
  })
  @IsOptional()
  @IsDecimal({ decimal_digits: '0,2' })
  @Transform(({ value }) => parseFloat(value))
  @Min(0)
  unitPrice?: number;
}

/**
 * Ödeme işleme DTO'su
 * Randevu tamamlandıktan sonra ödeme işlemini gerçekleştirmek için kullanılır
 */
export class ProcessPaymentDto {
  /**
   * Randevu ID'si
   * @example 1
   */
  @ApiProperty({
    description: "Randevu ID'si",
    example: 1,
  })
  @IsInt()
  @Min(1)
  appointmentId: number;

  /**
   * Hizmet listesi
   */
  @ApiProperty({
    description: 'Hizmet listesi',
    type: [PaymentServiceDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PaymentServiceDto)
  services: PaymentServiceDto[];

  /**
   * İndirim kodu (opsiyonel)
   * @example "YENIMUST20"
   */
  @ApiPropertyOptional({
    description: 'İndirim kodu (opsiyonel)',
    example: 'YENIMUST20',
  })
  @IsOptional()
  @IsString()
  discountCode?: string;

  /**
   * Ödeme yöntemi
   * @example "CASH"
   */
  @ApiProperty({
    description: 'Ödeme yöntemi',
    enum: PaymentMethod,
    example: PaymentMethod.CASH,
  })
  @IsEnum(PaymentMethod)
  paymentMethod: PaymentMethod;

  /**
   * İşlem ID'si (opsiyonel - kart ödemeleri için)
   * @example "TXN123456789"
   */
  @ApiPropertyOptional({
    description: "İşlem ID'si (opsiyonel - kart ödemeleri için)",
    example: 'TXN123456789',
  })
  @IsOptional()
  @IsString()
  transactionId?: string;
}
