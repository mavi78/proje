import { PartialType } from '@nestjs/mapped-types';
import { CreateAppointmentDto } from './create-appointment.dto';
import { IsOptional, IsEnum } from 'class-validator';
import { AppointmentStatus } from '@prisma/client';

/**
 * Randevu güncelleme DTO'su
 * Mevcut randevuyu güncellerken kullanılır
 */
export class UpdateAppointmentDto extends PartialType(CreateAppointmentDto) {
  /**
   * Randevu durumu güncelleme
   */
  @IsOptional()
  @IsEnum(AppointmentStatus)
  status?: AppointmentStatus;
}
