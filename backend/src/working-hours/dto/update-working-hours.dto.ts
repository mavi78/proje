import { PartialType } from '@nestjs/mapped-types';
import { CreateWorkingHoursDto } from './create-working-hours.dto';

/**
 * Çalışma saatleri güncelleme DTO'su
 * CreateWorkingHoursDto'dan türetilmiş, tüm alanlar opsiyonel
 */
export class UpdateWorkingHoursDto extends PartialType(CreateWorkingHoursDto) {}
