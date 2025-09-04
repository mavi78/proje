import {
  IsNotEmpty,
  IsNumber,
  IsEnum,
  IsOptional,
  IsString,
  Min,
  IsDecimal,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PaymentMethod } from '@prisma/client';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Ödeme oluşturma DTO'su
 * Yeni ödeme kaydı oluşturmak için gerekli veriler
 */
export class CreatePaymentDto {
  @ApiProperty({
    description: "Randevu ID'si",
    example: 1,
  })
  @IsNotEmpty({ message: "Randevu ID'si gereklidir" })
  @IsNumber({}, { message: "Randevu ID'si sayı olmalıdır" })
  @Type(() => Number)
  appointmentId: number;

  @ApiProperty({
    description: 'Ödeme tutarı (ondalık sayı)',
    example: 150.5,
    type: 'number',
  })
  @IsNotEmpty({ message: 'Ödeme tutarı gereklidir' })
  @IsDecimal(
    { decimal_digits: '0,2' },
    {
      message:
        'Ödeme tutarı geçerli bir ondalık sayı olmalıdır (en fazla 2 ondalık basamak)',
    },
  )
  @Min(0, { message: "Ödeme tutarı 0'dan büyük olmalıdır" })
  amount: string; // Decimal olarak string gönderilir

  @ApiPropertyOptional({
    description: 'İndirim tutarı (ondalık sayı)',
    example: 15.0,
    type: 'number',
  })
  @IsOptional()
  @IsDecimal(
    { decimal_digits: '0,2' },
    {
      message:
        'İndirim tutarı geçerli bir ondalık sayı olmalıdır (en fazla 2 ondalık basamak)',
    },
  )
  @Min(0, { message: "İndirim tutarı 0'dan büyük veya eşit olmalıdır" })
  discountAmount?: string;

  @ApiProperty({
    description: 'Ödeme yöntemi',
    enum: PaymentMethod,
    example: PaymentMethod.CARD,
  })
  @IsNotEmpty({ message: 'Ödeme yöntemi gereklidir' })
  @IsEnum(PaymentMethod, { message: 'Geçerli bir ödeme yöntemi seçiniz' })
  paymentMethod: PaymentMethod;

  @ApiPropertyOptional({
    description: "İndirim ID'si (varsa)",
    example: 1,
  })
  @IsOptional()
  @IsNumber({}, { message: "İndirim ID'si sayı olmalıdır" })
  @Type(() => Number)
  discountId?: number;

  @ApiPropertyOptional({
    description: "İşlem ID'si (banka/kart işlemi için)",
    example: 'TXN123456789',
  })
  @IsOptional()
  @IsString({ message: "İşlem ID'si metin olmalıdır" })
  transactionId?: string;
}
