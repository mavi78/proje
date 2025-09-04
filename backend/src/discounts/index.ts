/**
 * İndirim modülü exports
 * Modülün tüm public API'sini tek bir yerden export eder
 */

export { DiscountsModule } from './discounts.module';
export { DiscountsService } from './discounts.service';
export { DiscountsController } from './discounts.controller';

// DTO exports
export {
  CreateDiscountDto,
  UpdateDiscountDto,
  ValidateDiscountDto,
  DiscountApplicationResultDto,
} from './dto';
