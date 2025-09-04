import { PartialType } from '@nestjs/swagger';
import { CreateGalleryDto } from './create-gallery.dto';

/**
 * Galeri güncelleme DTO'su
 * Mevcut medya dosyasını güncellemek için gerekli veriler
 */
export class UpdateGalleryDto extends PartialType(CreateGalleryDto) {}
