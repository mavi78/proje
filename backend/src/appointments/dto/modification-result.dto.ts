import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Değişiklik sonucu DTO'su
 * Randevu değişiklik işlemlerinin sonucunu döner
 */
export class ModificationResultDto {
  @ApiProperty({
    description: 'İşlem başarılı mı?',
    example: true,
  })
  success: boolean;

  @ApiProperty({
    description: 'İşlem sonucu mesajı',
    example: 'Randevu başarıyla yeniden planlandı',
  })
  message: string;

  @ApiProperty({
    description: "Randevu ID'si",
    example: 1,
  })
  appointmentId: number;

  @ApiPropertyOptional({
    description: 'Yapılan değişiklikler',
    example: {
      appointmentDate: {
        from: '2024-12-25T14:30:00.000Z',
        to: '2024-12-26T15:00:00.000Z',
      },
    },
  })
  changes?: Record<string, { from: any; to: any }>;

  @ApiPropertyOptional({
    description: 'Bildirim gönderildi mi?',
    example: true,
  })
  notificationSent?: boolean;
}

/**
 * Değişiklik geçmişi DTO'su
 */
export class ModificationHistoryDto {
  @ApiProperty({
    description: "Geçmiş kaydı ID'si",
    example: 1,
  })
  id: number;

  @ApiProperty({
    description: "Randevu ID'si",
    example: 1,
  })
  appointmentId: number;

  @ApiProperty({
    description: 'Değişen alan adı',
    example: 'appointmentDate',
  })
  fieldName: string;

  @ApiProperty({
    description: 'Eski değer',
    example: '2024-12-25T14:30:00.000Z',
  })
  oldValue: string;

  @ApiProperty({
    description: 'Yeni değer',
    example: '2024-12-26T15:00:00.000Z',
  })
  newValue: string;

  @ApiProperty({
    description: "Değiştiren kişinin ID'si",
    example: 1,
  })
  modifiedBy: number;

  @ApiProperty({
    description: 'Değiştiren kişinin adı',
    example: 'Ahmet Yılmaz',
  })
  modifierName: string;

  @ApiPropertyOptional({
    description: 'Değişiklik nedeni',
    example: 'Müşteri talebi üzerine',
  })
  reason?: string;

  @ApiProperty({
    description: 'Değişiklik tarihi',
    example: '2024-12-25T10:00:00.000Z',
  })
  createdAt: Date;
}
