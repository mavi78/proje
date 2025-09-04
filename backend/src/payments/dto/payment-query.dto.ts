import { IsOptional, IsEnum, IsDateString, IsInt, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { PaymentMethod, PaymentStatus } from '@prisma/client';

/**
 * Ödeme sorgulama DTO'su
 * Ödeme listesi filtreleme ve arama için kullanılır
 */
export class PaymentQueryDto {
  /**
   * Randevu ID'si ile filtreleme
   * @example 1
   */
  @ApiPropertyOptional({
    description: "Randevu ID'si ile filtreleme",
    example: 1,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Transform(({ value }) => parseInt(value))
  appointmentId?: number;

  /**
   * Ödeme durumu ile filtreleme
   * @example "COMPLETED"
   */
  @ApiPropertyOptional({
    description: 'Ödeme durumu ile filtreleme',
    enum: PaymentStatus,
    example: PaymentStatus.COMPLETED,
  })
  @IsOptional()
  @IsEnum(PaymentStatus)
  status?: PaymentStatus;

  /**
   * Ödeme yöntemi ile filtreleme
   * @example "CASH"
   */
  @ApiPropertyOptional({
    description: 'Ödeme yöntemi ile filtreleme',
    enum: PaymentMethod,
    example: PaymentMethod.CASH,
  })
  @IsOptional()
  @IsEnum(PaymentMethod)
  paymentMethod?: PaymentMethod;

  /**
   * Başlangıç tarihi (ödeme tarihi filtresi)
   * @example "2024-01-01T00:00:00.000Z"
   */
  @ApiPropertyOptional({
    description: 'Başlangıç tarihi (ödeme tarihi filtresi)',
    example: '2024-01-01T00:00:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  /**
   * Bitiş tarihi (ödeme tarihi filtresi)
   * @example "2024-12-31T23:59:59.999Z"
   */
  @ApiPropertyOptional({
    description: 'Bitiş tarihi (ödeme tarihi filtresi)',
    example: '2024-12-31T23:59:59.999Z',
  })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  /**
   * İndirim kullanılan ödemeler
   * @example true
   */
  @ApiPropertyOptional({
    description: 'İndirim kullanılan ödemeler',
    example: true,
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
  })
  hasDiscount?: boolean;
}
