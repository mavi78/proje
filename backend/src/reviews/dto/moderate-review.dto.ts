import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ReviewStatus } from '@prisma/client';

/**
 * Review moderasyon DTO'su
 * Admin/Staff tarafından review'ları onaylamak/reddetmek için kullanılır
 */
export class ModerateReviewDto {
  @ApiProperty({
    description: 'Review durumu - APPROVED veya REJECTED',
    enum: ReviewStatus,
    example: ReviewStatus.APPROVED,
  })
  @IsEnum(ReviewStatus, { message: 'Geçerli bir review durumu seçiniz' })
  status: ReviewStatus;

  @ApiPropertyOptional({
    description: 'Moderasyon nedeni - opsiyonel',
    example: 'Uygunsuz içerik nedeniyle reddedildi',
  })
  @IsOptional()
  @IsString({ message: 'Moderasyon nedeni geçerli bir string olmalıdır' })
  reason?: string;
}
