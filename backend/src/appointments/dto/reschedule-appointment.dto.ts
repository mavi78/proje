import {
  IsDateString,
  IsOptional,
  IsNumber,
  IsString,
  IsBoolean,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Randevu yeniden planlama DTO'su
 * Randevu tarih/saat ve çalışan değişikliği için kullanılır
 */
export class RescheduleAppointmentDto {
  @ApiProperty({
    description: 'Yeni randevu tarihi ve saati (ISO string)',
    example: '2024-12-25T14:30:00.000Z',
  })
  @IsDateString()
  newDate: string;

  @ApiPropertyOptional({
    description: "Yeni çalışan ID'si (opsiyonel)",
    example: 2,
  })
  @IsOptional()
  @IsNumber()
  newStaffId?: number;

  @ApiPropertyOptional({
    description: 'Değişiklik nedeni',
    example: 'Müşteri talebi üzerine',
  })
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiPropertyOptional({
    description: 'Müşteriye bildirim gönderilsin mi?',
    example: true,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  notifyCustomer?: boolean = true;

  @ApiPropertyOptional({
    description: "Değişikliği yapan kişinin ID'si",
    example: 1,
  })
  @IsOptional()
  @IsNumber()
  modifierId?: number;
}
