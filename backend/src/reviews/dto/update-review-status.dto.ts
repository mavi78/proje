import { IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { ReviewStatus } from '@prisma/client';

/**
 * İnceleme durumu güncelleme DTO'su
 * Yöneticilerin inceleme moderasyonu yapmasını sağlar
 */
export class UpdateReviewStatusDto {
  @ApiProperty({
    description: 'İnceleme durumu',
    enum: ReviewStatus,
    example: ReviewStatus.APPROVED,
  })
  @IsEnum(ReviewStatus, { message: 'Geçerli bir inceleme durumu seçiniz' })
  status: ReviewStatus;
}
