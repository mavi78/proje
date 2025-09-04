import { IsOptional, IsString, IsNumber, IsBoolean } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Randevu iptal DTO'su
 * Randevu iptal işlemi için kullanılır
 */
export class CancelAppointmentDto {
  @ApiPropertyOptional({
    description: 'İptal nedeni',
    example: 'Müşteri talebi',
  })
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiPropertyOptional({
    description: 'İade tutarı (varsa)',
    example: 150.0,
  })
  @IsOptional()
  @IsNumber()
  refundAmount?: number;

  @ApiPropertyOptional({
    description: 'Müşteriye bildirim gönderilsin mi?',
    example: true,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  notifyCustomer?: boolean = true;

  @ApiPropertyOptional({
    description: "İptal eden kişinin ID'si",
    example: 1,
  })
  @IsOptional()
  @IsNumber()
  modifierId?: number;
}
