import { PaymentMethod, PaymentStatus } from '@prisma/client';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Decimal } from '@prisma/client/runtime/library';

/**
 * Ödeme yanıt DTO'su
 * API'den dönen ödeme bilgileri
 */
export class PaymentResponseDto {
  @ApiProperty({
    description: "Ödeme ID'si",
    example: 1,
  })
  id: number;

  @ApiProperty({
    description: "Randevu ID'si",
    example: 1,
  })
  appointmentId: number;

  @ApiProperty({
    description: 'Ödeme tutarı',
    example: 150.5,
    type: 'number',
  })
  amount: Decimal;

  @ApiPropertyOptional({
    description: 'İndirim tutarı',
    example: 15.0,
    type: 'number',
  })
  discountAmount?: Decimal;

  @ApiProperty({
    description: 'Net tutar (indirim düşülmüş)',
    example: 135.5,
    type: 'number',
  })
  netAmount: Decimal;

  @ApiProperty({
    description: 'Ödeme yöntemi',
    enum: PaymentMethod,
    example: PaymentMethod.CARD,
  })
  paymentMethod: PaymentMethod;

  @ApiProperty({
    description: 'Ödeme durumu',
    enum: PaymentStatus,
    example: PaymentStatus.COMPLETED,
  })
  status: PaymentStatus;

  @ApiPropertyOptional({
    description: "İşlem ID'si",
    example: 'TXN123456789',
  })
  transactionId?: string;

  @ApiProperty({
    description: 'Oluşturulma tarihi',
    example: '2024-01-15T10:30:00Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Güncellenme tarihi',
    example: '2024-01-15T10:35:00Z',
  })
  updatedAt: Date;

  @ApiPropertyOptional({
    description: 'Randevu bilgileri',
  })
  appointment?: {
    id: number;
    trackingNumber: string;
    appointmentDate: Date;
    service: {
      id: number;
      name: string;
      price: Decimal;
    };
    user?: {
      id: number;
      firstName: string;
      lastName: string;
      email: string;
    };
  };

  @ApiPropertyOptional({
    description: 'İndirim bilgileri',
  })
  discount?: {
    id: number;
    name: string;
    code?: string;
    percentage?: number;
    fixedAmount?: Decimal;
  };
}

/**
 * Ödeme hesaplama sonucu DTO'su
 */
export class PaymentCalculationResponseDto {
  @ApiProperty({
    description: 'Hizmetler toplam tutarı',
    example: 200.0,
    type: 'number',
  })
  subtotal: Decimal;

  @ApiProperty({
    description: 'İndirim tutarı',
    example: 20.0,
    type: 'number',
  })
  discountAmount: Decimal;

  @ApiProperty({
    description: 'Net tutar (ödenecek tutar)',
    example: 180.0,
    type: 'number',
  })
  total: Decimal;

  @ApiProperty({
    description: 'Hesaplamaya dahil edilen hizmetler',
  })
  services: Array<{
    id: number;
    name: string;
    price: Decimal;
    quantity: number;
    subtotal: Decimal;
  }>;

  @ApiPropertyOptional({
    description: 'Uygulanan indirim bilgileri',
  })
  appliedDiscount?: {
    id: number;
    name: string;
    code?: string;
    percentage?: number;
    fixedAmount?: Decimal;
    discountAmount: Decimal;
  };
}
