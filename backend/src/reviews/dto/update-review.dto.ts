import { PartialType } from '@nestjs/swagger';
import { CreateReviewDto } from './create-review.dto';

/**
 * Review güncelleme DTO'su
 * Mevcut review'ı güncellemek için kullanılır
 */
export class UpdateReviewDto extends PartialType(CreateReviewDto) {}
