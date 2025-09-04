import {
  IsOptional,
  IsInt,
  Min,
  IsString,
  IsDateString,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Müşteri notları arama ve filtreleme DTO'su
 * Notları aramak ve filtrelemek için kullanılan parametreler
 */
export class CustomerNoteQueryDto {
  /**
   * Belirli bir müşterinin notlarını getirmek için kullanıcı ID'si
   */
  @ApiPropertyOptional({
    description:
      "Belirli bir müşterinin notlarını filtrelemek için kullanıcı ID'si",
    example: 1,
    minimum: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: "Kullanıcı ID'si geçerli bir sayı olmalıdır" })
  @Min(1, { message: "Kullanıcı ID'si 1'den büyük olmalıdır" })
  userId?: number;

  /**
   * Belirli bir çalışanın yazdığı notları getirmek için çalışan ID'si
   */
  @ApiPropertyOptional({
    description:
      "Belirli bir çalışanın yazdığı notları filtrelemek için çalışan ID'si",
    example: 1,
    minimum: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: "Çalışan ID'si geçerli bir sayı olmalıdır" })
  @Min(1, { message: "Çalışan ID'si 1'den büyük olmalıdır" })
  staffId?: number;

  /**
   * Not içeriğinde arama yapmak için arama terimi
   */
  @ApiPropertyOptional({
    description: 'Not içeriğinde arama yapmak için arama terimi',
    example: 'saç boyası',
  })
  @IsOptional()
  @IsString({ message: 'Arama terimi string olmalıdır' })
  @Transform(({ value }) => value?.trim())
  search?: string;

  /**
   * Başlangıç tarihi (ISO string formatında)
   */
  @ApiPropertyOptional({
    description: 'Notları filtrelemek için başlangıç tarihi (ISO formatında)',
    example: '2024-01-01T00:00:00.000Z',
  })
  @IsOptional()
  @IsDateString(
    {},
    { message: 'Başlangıç tarihi geçerli bir ISO tarih formatında olmalıdır' },
  )
  startDate?: string;

  /**
   * Bitiş tarihi (ISO string formatında)
   */
  @ApiPropertyOptional({
    description: 'Notları filtrelemek için bitiş tarihi (ISO formatında)',
    example: '2024-12-31T23:59:59.999Z',
  })
  @IsOptional()
  @IsDateString(
    {},
    { message: 'Bitiş tarihi geçerli bir ISO tarih formatında olmalıdır' },
  )
  endDate?: string;

  /**
   * Sayfa numarası (pagination için)
   */
  @ApiPropertyOptional({
    description: 'Sayfa numarası (pagination için)',
    example: 1,
    minimum: 1,
    default: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Sayfa numarası geçerli bir sayı olmalıdır' })
  @Min(1, { message: "Sayfa numarası 1'den büyük olmalıdır" })
  page?: number = 1;

  /**
   * Sayfa başına kayıt sayısı
   */
  @ApiPropertyOptional({
    description: 'Sayfa başına kayıt sayısı',
    example: 10,
    minimum: 1,
    maximum: 100,
    default: 10,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Limit geçerli bir sayı olmalıdır' })
  @Min(1, { message: "Limit 1'den büyük olmalıdır" })
  limit?: number = 10;
}
