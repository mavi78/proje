import { ApiProperty } from '@nestjs/swagger';
import { ReviewStatus } from '@prisma/client';

/**
 * Review entity - API response'ları için kullanılır
 * Müşteri gizliliği için hassas bilgiler maskelenir
 */
export class ReviewEntity {
  @ApiProperty({
    description: 'Review ID',
    example: 1,
  })
  id: number;

  @ApiProperty({
    description: 'Kullanıcı ID',
    example: 1,
  })
  userId: number;

  @ApiProperty({
    description: 'Randevu ID',
    example: 1,
  })
  appointmentId: number;

  @ApiProperty({
    description: 'Puan (1-5)',
    example: 5,
  })
  rating: number;

  @ApiProperty({
    description: 'Yorum metni',
    example: 'Harika bir hizmet!',
    nullable: true,
  })
  comment: string | null;

  @ApiProperty({
    description: 'Review durumu',
    enum: ReviewStatus,
    example: ReviewStatus.APPROVED,
  })
  status: ReviewStatus;

  @ApiProperty({
    description: 'Oluşturulma tarihi',
    example: '2024-01-15T10:30:00Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Güncellenme tarihi',
    example: '2024-01-15T10:30:00Z',
  })
  updatedAt: Date;

  @ApiProperty({
    description: 'Maskelenmiş kullanıcı adı (gizlilik için)',
    example: 'A*** K***',
  })
  maskedUserName?: string;

  @ApiProperty({
    description: 'Hizmet bilgisi',
    example: { id: 1, name: 'Saç Kesimi' },
  })
  service?: {
    id: number;
    name: string;
  };

  constructor(partial: Partial<ReviewEntity>) {
    Object.assign(this, partial);
  }
}

// Alias export for backward compatibility
export { ReviewEntity as Review };
