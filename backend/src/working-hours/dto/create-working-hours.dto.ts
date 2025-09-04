import {
  IsOptional,
  IsString,
  IsBoolean,
  IsInt,
  IsEnum,
  Matches,
  IsDateString,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DayOfWeek } from '@prisma/client';

/**
 * Çalışma saatleri oluşturma DTO'su
 * Normal ve özel günler için çalışma saatleri tanımlamak için kullanılır
 */
export class CreateWorkingHoursDto {
  @ApiPropertyOptional({
    description: 'Çalışan ID - null ise genel salon saatleri',
    example: 1,
  })
  @IsOptional()
  @IsInt()
  staffId?: number;

  @ApiPropertyOptional({
    description: 'Haftanın günü - normal çalışma günleri için',
    enum: DayOfWeek,
    example: DayOfWeek.MONDAY,
  })
  @IsOptional()
  @IsEnum(DayOfWeek)
  dayOfWeek?: DayOfWeek;

  @ApiProperty({
    description: 'Başlangıç saati (HH:mm formatında)',
    example: '09:00',
  })
  @IsString()
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'Başlangıç saati HH:mm formatında olmalıdır (örn: 09:00)',
  })
  startTime: string;

  @ApiProperty({
    description: 'Bitiş saati (HH:mm formatında)',
    example: '18:00',
  })
  @IsString()
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'Bitiş saati HH:mm formatında olmalıdır (örn: 18:00)',
  })
  endTime: string;

  @ApiPropertyOptional({
    description: 'Özel gün tarihi - özel günler için',
    example: '2024-12-31',
  })
  @IsOptional()
  @IsDateString()
  specificDate?: string;

  @ApiPropertyOptional({
    description: 'Özel gün olup olmadığı',
    example: false,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  isSpecialDay?: boolean;
}
