import { Gallery as PrismaGallery, MediaType } from '@prisma/client';
import { ApiProperty } from '@nestjs/swagger';

/**
 * Galeri entity'si
 * Prisma Gallery modelinin API response formatı
 */
export class Gallery implements PrismaGallery {
  @ApiProperty({
    description: "Galeri öğesi ID'si",
    example: 1,
  })
  id: number;

  @ApiProperty({
    description: 'Galeri öğesinin başlığı',
    example: 'Saç Boyama Çalışması',
  })
  title: string;

  @ApiProperty({
    description: 'Galeri öğesinin açıklaması',
    example: 'Müşterimizin saç boyama işlemi öncesi ve sonrası',
    nullable: true,
  })
  description: string | null;

  @ApiProperty({
    description: "Medya dosyasının URL'i",
    example: 'https://example.com/images/hair-coloring.jpg',
  })
  mediaUrl: string;

  @ApiProperty({
    description: 'Medya türü',
    enum: MediaType,
    example: MediaType.IMAGE,
  })
  mediaType: MediaType;

  @ApiProperty({
    description: 'Aktif durumu',
    example: true,
  })
  isActive: boolean;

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
}
