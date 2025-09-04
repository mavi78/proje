import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsInt,
  IsDateString,
  IsEnum,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { AppointmentStatus } from '@prisma/client';

/**
 * Randevu oluşturma DTO'su
 * Yeni randevu oluştururken gerekli verileri tanımlar
 */
export class CreateAppointmentDto {
  /**
   * Müşteri ID'si (kayıtlı müşteriler için)
   * Kayıtsız müşteriler için null olabilir
   */
  @IsOptional()
  @IsInt()
  @Transform(({ value }) => (value ? parseInt(value) : null))
  userId?: number;

  /**
   * Hizmet ID'si - zorunlu
   */
  @IsNotEmpty()
  @IsInt()
  @Transform(({ value }) => parseInt(value))
  serviceId: number;

  /**
   * Çalışan ID'si - opsiyonel (sonradan atanabilir)
   */
  @IsOptional()
  @IsInt()
  @Transform(({ value }) => (value ? parseInt(value) : null))
  staffId?: number;

  /**
   * Randevu tarihi ve saati - ISO string formatında
   */
  @IsNotEmpty()
  @IsDateString()
  appointmentDate: string;

  /**
   * Randevu durumu - varsayılan PENDING
   */
  @IsOptional()
  @IsEnum(AppointmentStatus)
  status?: AppointmentStatus;

  /**
   * Randevu notları - opsiyonel
   */
  @IsOptional()
  @IsString()
  notes?: string;

  /**
   * Kayıtsız müşteri için ad (userId null ise zorunlu)
   */
  @IsOptional()
  @IsString()
  customerFirstName?: string;

  /**
   * Kayıtsız müşteri için soyad (userId null ise zorunlu)
   */
  @IsOptional()
  @IsString()
  customerLastName?: string;

  /**
   * Kayıtsız müşteri için telefon (userId null ise zorunlu)
   */
  @IsOptional()
  @IsString()
  customerPhone?: string;
}
