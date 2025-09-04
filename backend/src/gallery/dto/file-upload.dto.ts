import { ApiProperty } from '@nestjs/swagger';

/**
 * Dosya yükleme DTO'su
 * Swagger dokümantasyonu için file upload tanımı
 */
export class FileUploadDto {
  @ApiProperty({
    type: 'string',
    format: 'binary',
    description: 'Yüklenecek medya dosyası (resim veya video)',
  })
  file: any;
}
