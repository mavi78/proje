import { ApiProperty } from '@nestjs/swagger';
import { Review } from './review.entity';

/**
 * Kullanıcı bilgisi (anonimleştirilmiş)
 */
export class AnonymizedUser {
  @ApiProperty({
    description: 'Anonimleştirilmiş kullanıcı adı',
    example: 'A*** K***',
  })
  anonymizedName: string;
}

/**
 * Hizmet bilgisi
 */
export class ServiceInfo {
  @ApiProperty({
    description: "Hizmet ID'si",
    example: 1,
  })
  id: number;

  @ApiProperty({
    description: 'Hizmet adı',
    example: 'Saç Kesimi',
  })
  name: string;
}

/**
 * Randevu bilgisi (kısıtlı)
 */
export class AppointmentInfo {
  @ApiProperty({
    description: "Randevu ID'si",
    example: 1,
  })
  id: number;

  @ApiProperty({
    description: 'Randevu tarihi',
    example: '2024-01-15T10:30:00Z',
  })
  appointmentDate: Date;

  @ApiProperty({
    description: 'Hizmet bilgisi',
    type: ServiceInfo,
  })
  service: ServiceInfo;
}

/**
 * İlişkilerle birlikte inceleme entity'si
 * Public görünümde kullanıcı bilgileri anonimleştirilir
 */
export class ReviewWithRelations extends Review {
  @ApiProperty({
    description: 'Anonimleştirilmiş kullanıcı bilgisi',
    type: AnonymizedUser,
  })
  user: AnonymizedUser;

  @ApiProperty({
    description: 'Randevu bilgisi',
    type: AppointmentInfo,
  })
  appointment: AppointmentInfo;
}

/**
 * İnceleme istatistikleri
 */
export class ReviewStats {
  @ApiProperty({
    description: 'Toplam inceleme sayısı',
    example: 150,
  })
  totalReviews: number;

  @ApiProperty({
    description: 'Ortalama puan',
    example: 4.5,
  })
  averageRating: number;

  @ApiProperty({
    description: 'Puan dağılımı (1-5 yıldız)',
    example: {
      1: 2,
      2: 5,
      3: 15,
      4: 45,
      5: 83,
    },
  })
  ratingDistribution: Record<number, number>;

  @ApiProperty({
    description: 'Onaylanmış inceleme sayısı',
    example: 145,
  })
  approvedReviews: number;

  @ApiProperty({
    description: 'Bekleyen inceleme sayısı',
    example: 3,
  })
  pendingReviews: number;

  @ApiProperty({
    description: 'Reddedilen inceleme sayısı',
    example: 2,
  })
  rejectedReviews: number;
}
