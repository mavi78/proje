import { IsEnum, IsString, Matches } from 'class-validator';
import { DayOfWeek } from '@prisma/client';
import { ApiProperty } from '@nestjs/swagger';

/**
 * Working Hours DTO - Çalışma saatleri verileri
 */
export class WorkingHoursDto {
  @ApiProperty({
    description: 'Haftanın günü',
    enum: DayOfWeek,
    example: DayOfWeek.MONDAY,
  })
  @IsEnum(DayOfWeek, { message: 'Geçerli bir gün seçiniz' })
  dayOfWeek: DayOfWeek;

  @ApiProperty({
    description: 'Başlangıç saati (HH:mm formatında)',
    example: '09:00',
  })
  @IsString({ message: 'Başlangıç saati metin olmalıdır' })
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'Başlangıç saati HH:mm formatında olmalıdır',
  })
  startTime: string;

  @ApiProperty({
    description: 'Bitiş saati (HH:mm formatında)',
    example: '17:00',
  })
  @IsString({ message: 'Bitiş saati metin olmalıdır' })
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'Bitiş saati HH:mm formatında olmalıdır',
  })
  endTime: string;
}

/**
 * Block Availability DTO - Müsaitlik bloke etme verileri
 */
export class BlockAvailabilityDto {
  @ApiProperty({
    description: 'Başlangıç tarihi ve saati',
    example: '2024-01-01T09:00:00Z',
  })
  @IsString({ message: 'Başlangıç tarihi metin olmalıdır' })
  startDate: string;

  @ApiProperty({
    description: 'Bitiş tarihi ve saati',
    example: '2024-01-01T17:00:00Z',
  })
  @IsString({ message: 'Bitiş tarihi metin olmalıdır' })
  endDate: string;

  @ApiProperty({
    description: 'Bloke etme sebebi (opsiyonel)',
    example: 'Tatil',
    required: false,
  })
  @IsString({ message: 'Sebep metin olmalıdır' })
  reason?: string;
}
