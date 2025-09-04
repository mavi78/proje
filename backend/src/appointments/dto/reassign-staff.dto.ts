import { IsNumber, IsOptional, IsString, IsBoolean } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Çalışan yeniden atama DTO'su
 * Randevuda çalışan değişikliği için kullanılır
 */
export class ReassignStaffDto {
  @ApiProperty({
    description: "Yeni çalışan ID'si",
    example: 3,
  })
  @IsNumber()
  newStaffId: number;

  @ApiPropertyOptional({
    description: 'Değişiklik nedeni',
    example: 'Çalışan müsaitlik durumu',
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
    description: "Atamayı yapan kişinin ID'si",
    example: 1,
  })
  @IsOptional()
  @IsNumber()
  modifierId?: number;
}
