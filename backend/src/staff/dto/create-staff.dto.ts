import { IsInt, IsString, IsOptional, IsBoolean } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * Create Staff DTO - Çalışan oluşturma verileri
 */
export class CreateStaffDto {
  @ApiProperty({
    description: 'Kullanıcı ID',
    example: 1,
  })
  @IsInt({ message: 'Kullanıcı ID sayı olmalıdır' })
  userId: number;

  @ApiProperty({
    description: 'Uzmanlık alanı',
    example: 'Saç Kesimi ve Boyama',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Uzmanlık alanı metin olmalıdır' })
  specialization?: string;

  @ApiProperty({
    description: 'Aktiflik durumu',
    example: true,
    required: false,
    default: true,
  })
  @IsOptional()
  @IsBoolean({ message: 'Aktiflik durumu boolean olmalıdır' })
  isActive?: boolean;
}
