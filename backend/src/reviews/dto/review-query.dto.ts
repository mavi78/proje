import { IsOptional, IsEnum, IsInt, Min, Max } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { ReviewStatus } from '@prisma/client';
import { Transform } from 'class-transformer';

/**
 * Review sorgu DTO'su
 * Review listesi için filtreleme ve sayfalama parametreleri
 */
export class ReviewQueryDto {
  @ApiPropertyOptional({
    description: 'Sayfa numarası',
    example: 1,
    minimum: 1,
  })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsInt({ message: 'Sayfa numarası geçerli bir sayı olmalıdır' })
  @Min(1, { message: 'Sayfa numarası en az 1 olmalıdır' })
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Sayfa başına kayıt sayısı',
    example: 10,
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsInt({ message: 'Limit geçerli bir sayı olmalıdır' })
  @Min(1, { message: 'Limit en az 1 olmalıdır' })
  @Max(100, { message: 'Limit en fazla 100 olmalıdır' })
  limit?: number = 10;

  @ApiPropertyOptional({
    description: 'Review durumu filtresi',
    enum: ReviewStatus,
    example: ReviewStatus.APPROVED,
  })
  @IsOptional()
  @IsEnum(ReviewStatus, { message: 'Geçerli bir review durumu seçiniz' })
  status?: ReviewStatus;

  @ApiPropertyOptional({
    description: 'Minimum puan filtresi',
    example: 4,
    minimum: 1,
    maximum: 5,
  })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsInt({ message: 'Minimum puan geçerli bir sayı olmalıdır' })
  @Min(1, { message: 'Minimum puan en az 1 olmalıdır' })
  @Max(5, { message: 'Minimum puan en fazla 5 olmalıdır' })
  minRating?: number;

  @ApiPropertyOptional({
    description: 'Maksimum puan filtresi',
    example: 5,
    minimum: 1,
    maximum: 5,
  })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsInt({ message: 'Maksimum puan geçerli bir sayı olmalıdır' })
  @Min(1, { message: 'Maksimum puan en az 1 olmalıdır' })
  @Max(5, { message: 'Maksimum puan en fazla 5 olmalıdır' })
  maxRating?: number;

  @ApiPropertyOptional({
    description: 'Kullanıcı ID filtresi',
    example: 1,
  })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsInt({ message: 'Kullanıcı ID geçerli bir sayı olmalıdır' })
  userId?: number;
}
