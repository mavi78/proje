import { PartialType } from '@nestjs/mapped-types';
import { CreateDiscountDto } from './create-discount.dto';

/**
 * İndirim güncelleme DTO'su
 * CreateDiscountDto'dan türetilmiş, tüm alanlar opsiyonel
 */
/**
 * İndirim güncelleme DTO'su
 * CreateDiscountDto'dan türetilmiş, tüm alanlar opsiyonel
 */
export class UpdateDiscountDto extends PartialType(CreateDiscountDto) {
  // PartialType sayesinde tüm alanlar otomatik olarak opsiyonel hale gelir
}
