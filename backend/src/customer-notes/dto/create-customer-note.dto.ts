import { IsString, IsNotEmpty, IsInt, Min, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * Müşteri notu oluşturma DTO'su
 * Yeni müşteri notu oluşturmak için gerekli verileri tanımlar
 */
export class CreateCustomerNoteDto {
  /**
   * Not hakkında olan müşterinin ID'si
   */
  @ApiProperty({
    description: "Not hakkında olan müşterinin ID'si",
    example: 1,
    minimum: 1,
  })
  @IsInt({ message: "Müşteri ID'si geçerli bir sayı olmalıdır" })
  @Min(1, { message: "Müşteri ID'si 1'den büyük olmalıdır" })
  userId: number;

  /**
   * Not içeriği
   */
  @ApiProperty({
    description: 'Müşteri hakkında yazılan not',
    example:
      'Müşteri saç boyası konusunda hassas, doğal ürünler tercih ediyor.',
    maxLength: 1000,
  })
  @IsString({ message: 'Not metni string olmalıdır' })
  @IsNotEmpty({ message: 'Not metni boş olamaz' })
  @MaxLength(1000, { message: 'Not metni en fazla 1000 karakter olabilir' })
  note: string;
}
