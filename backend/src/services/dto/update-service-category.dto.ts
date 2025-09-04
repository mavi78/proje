import { PartialType } from '@nestjs/swagger';
import { CreateServiceCategoryDto } from './create-service-category.dto';

/**
 * Hizmet kategorisi güncelleme DTO'su
 * Mevcut hizmet kategorisini güncellemek için kullanılır
 */
export class UpdateServiceCategoryDto extends PartialType(
  CreateServiceCategoryDto,
) {}
