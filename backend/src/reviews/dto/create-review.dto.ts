import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Review oluşturma DTO'su
 * Müşteri değerlendirmesi oluşturmak için gerekli veriler
 */
export class CreateReviewDto {
  @ApiProperty({
    description: 'Randevu ID - değerlendirme yapılacak randevu',
    example: 1,
  })
  @IsInt({ message: 'Randevu ID geçerli bir sayı olmalıdır' })
  appointmentId: number;

  @ApiProperty({
    description: 'Puan - 1 ile 5 arasında değer',
    minimum: 1,
    maximum: 5,
    example: 5,
  })
  @IsInt({ message: 'Puan geçerli bir sayı olmalıdır' })
  @Min(1, { message: 'Puan en az 1 olmalıdır' })
  @Max(5, { message: 'Puan en fazla 5 olmalıdır' })
  rating: number;

  @ApiPropertyOptional({
    description: 'Yorum metni - opsiyonel',
    example: 'Harika bir hizmet aldım, çok memnun kaldım!',
  })
  @IsOptional()
  @IsString({ message: 'Yorum metni geçerli bir string olmalıdır' })
  comment?: string;
}
