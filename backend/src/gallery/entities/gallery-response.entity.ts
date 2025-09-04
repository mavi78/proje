import { ApiProperty } from '@nestjs/swagger';
import { Gallery } from './gallery.entity';

/**
 * Galeri listesi response entity'si
 * Sayfalama bilgileri ile birlikte galeri öğelerini döner
 */
export class GalleryListResponse {
  @ApiProperty({
    description: 'Galeri öğeleri listesi',
    type: [Gallery],
  })
  data: Gallery[];

  @ApiProperty({
    description: 'Sayfalama bilgileri',
    example: {
      total: 50,
      page: 1,
      limit: 12,
      totalPages: 5,
    },
  })
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

/**
 * Galeri istatistikleri entity'si
 */
export class GalleryStats {
  @ApiProperty({
    description: 'Toplam galeri öğesi sayısı',
    example: 150,
  })
  totalItems: number;

  @ApiProperty({
    description: 'Aktif galeri öğesi sayısı',
    example: 145,
  })
  activeItems: number;

  @ApiProperty({
    description: 'Resim sayısı',
    example: 120,
  })
  imageCount: number;

  @ApiProperty({
    description: 'Video sayısı',
    example: 25,
  })
  videoCount: number;

  @ApiProperty({
    description: 'Medya türü dağılımı',
    example: {
      IMAGE: 120,
      VIDEO: 25,
    },
  })
  mediaTypeDistribution: Record<string, number>;
}
