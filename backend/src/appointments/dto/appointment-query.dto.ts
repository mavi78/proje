import {
  IsOptional,
  IsEnum,
  IsDateString,
  IsInt,
  IsString,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { AppointmentStatus } from '@prisma/client';

/**
 * Randevu sorgulama DTO'su
 * Randevu listesi filtreleme ve arama için kullanılır
 */
export class AppointmentQueryDto {
  /**
   * Randevu durumu filtresi
   */
  @IsOptional()
  @IsEnum(AppointmentStatus)
  status?: AppointmentStatus;

  /**
   * Çalışan ID'si filtresi
   */
  @IsOptional()
  @IsInt()
  @Transform(({ value }) => (value ? parseInt(value) : undefined))
  staffId?: number;

  /**
   * Müşteri ID'si filtresi
   */
  @IsOptional()
  @IsInt()
  @Transform(({ value }) => (value ? parseInt(value) : undefined))
  userId?: number;

  /**
   * Başlangıç tarihi filtresi
   */
  @IsOptional()
  @IsDateString()
  startDate?: string;

  /**
   * Bitiş tarihi filtresi
   */
  @IsOptional()
  @IsDateString()
  endDate?: string;

  /**
   * Takip numarası ile arama
   */
  @IsOptional()
  @IsString()
  trackingNumber?: string;

  /**
   * Sayfa numarası (pagination)
   */
  @IsOptional()
  @IsInt()
  @Transform(({ value }) => (value ? parseInt(value) : 1))
  page?: number = 1;

  /**
   * Sayfa başına kayıt sayısı (pagination)
   */
  @IsOptional()
  @IsInt()
  @Transform(({ value }) => (value ? parseInt(value) : 10))
  limit?: number = 10;
}
