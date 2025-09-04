import { IsOptional, IsDateString, IsInt, Min } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

/**
 * Müsaitlik sorgu DTO'su
 * Randevu müsaitlik sorgulama için kullanılır
 */
export class AvailabilityQueryDto {
  @ApiProperty({
    description: 'Sorgulanacak tarih (YYYY-MM-DD formatında)',
    example: '2024-01-15',
  })
  @IsDateString()
  date: string;

  @ApiProperty({
    description: "Hizmet ID'si",
    example: 1,
  })
  @Transform(({ value }) => parseInt(value))
  @IsInt()
  @Min(1)
  serviceId: number;

  @ApiProperty({
    description: "Çalışan ID'si (opsiyonel, belirtilmezse tüm çalışanlar)",
    example: 1,
    required: false,
  })
  @IsOptional()
  @Transform(({ value }) => (value ? parseInt(value) : undefined))
  @IsInt()
  @Min(1)
  staffId?: number;
}
