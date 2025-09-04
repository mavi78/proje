import { PartialType } from '@nestjs/swagger';
import { CreateServiceDto } from './create-service.dto';

/**
 * Hizmet güncelleme DTO'su
 * Mevcut hizmeti güncellemek için kullanılır
 */
export class UpdateServiceDto extends PartialType(CreateServiceDto) {}
