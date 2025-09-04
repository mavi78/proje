import { PartialType } from '@nestjs/mapped-types';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { PaymentStatus } from '@prisma/client';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { CreatePaymentDto } from './create-payment.dto';

/**
 * Ödeme güncelleme DTO'su
 * Mevcut ödeme kaydını güncellemek için kullanılır
 */
export class UpdatePaymentDto extends PartialType(CreatePaymentDto) {
  @ApiPropertyOptional({
    description: 'Ödeme durumu',
    enum: PaymentStatus,
    example: PaymentStatus.COMPLETED,
  })
  @IsOptional()
  @IsEnum(PaymentStatus, { message: 'Geçerli bir ödeme durumu seçiniz' })
  status?: PaymentStatus;

  @ApiPropertyOptional({
    description: "İşlem ID'si (banka/kart işlemi için)",
    example: 'TXN123456789',
  })
  @IsOptional()
  @IsString({ message: "İşlem ID'si metin olmalıdır" })
  transactionId?: string;
}
