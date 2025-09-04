import {
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Hizmet bilgisi DTO'su - ödeme hesaplaması için
 */
export class ServiceInfoDto {
  @ApiProperty({
    description: "Hizmet ID'si",
    example: 1,
  })
  @IsNotEmpty({ message: "Hizmet ID'si gereklidir" })
  @IsNumber({}, { message: "Hizmet ID'si sayı olmalıdır" })
  @Type(() => Number)
  serviceId: number;

  @ApiProperty({
    description: 'Hizmet adedi',
    example: 1,
    default: 1,
  })
  @IsOptional()
  @IsNumber({}, { message: 'Hizmet adedi sayı olmalıdır' })
  @Type(() => Number)
  quantity?: number = 1;
}

/**
 * Ödeme hesaplama DTO'su
 * Toplam tutarı hesaplamak için gerekli veriler
 */
export class PaymentCalculationDto {
  @ApiProperty({
    description: 'Hizmet listesi',
    type: [ServiceInfoDto],
    example: [
      { serviceId: 1, quantity: 1 },
      { serviceId: 2, quantity: 2 },
    ],
  })
  @IsNotEmpty({ message: 'En az bir hizmet seçilmelidir' })
  @IsArray({ message: 'Hizmetler dizi formatında olmalıdır' })
  @ValidateNested({ each: true })
  @Type(() => ServiceInfoDto)
  services: ServiceInfoDto[];

  @ApiPropertyOptional({
    description: 'İndirim kodu',
    example: 'SUMMER2024',
  })
  @IsOptional()
  discountCode?: string;

  @ApiPropertyOptional({
    description: "İndirim ID'si",
    example: 1,
  })
  @IsOptional()
  @IsNumber({}, { message: "İndirim ID'si sayı olmalıdır" })
  @Type(() => Number)
  discountId?: number;
}
