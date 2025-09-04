import {
  IsOptional,
  IsInt,
  IsEnum,
  IsDateString,
  IsBoolean,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { DayOfWeek } from '@prisma/client';
import { Transform } from 'class-transformer';

/**
 * Çalışma saatleri sorgulama DTO'su
 * Filtreleme ve arama parametreleri için kullanılır
 */
export class WorkingHoursQueryDto {
  @ApiPropertyOptional({
    description: 'Çalışan ID ile filtreleme',
    example: 1,
  })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsInt()
  staffId?: number;

  @ApiPropertyOptional({
    description: 'Haftanın günü ile filtreleme',
    enum: DayOfWeek,
    example: DayOfWeek.MONDAY,
  })
  @IsOptional()
  @IsEnum(DayOfWeek)
  dayOfWeek?: DayOfWeek;

  @ApiPropertyOptional({
    description: 'Belirli bir tarih ile filtreleme',
    example: '2024-12-31',
  })
  @IsOptional()
  @IsDateString()
  specificDate?: string;

  @ApiPropertyOptional({
    description: 'Özel günleri filtreleme',
    example: false,
  })
  @IsOptional()
  @Transform(({ value }) => value === 'true')
  @IsBoolean()
  isSpecialDay?: boolean;

  @ApiPropertyOptional({
    description: 'Sadece aktif çalışanların saatlerini getir',
    example: true,
    default: true,
  })
  @IsOptional()
  @Transform(({ value }) => value === 'true')
  @IsBoolean()
  activeStaffOnly?: boolean = true;
}
