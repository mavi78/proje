import { PartialType } from '@nestjs/swagger';
import { CreateStaffDto } from './create-staff.dto';

/**
 * Update Staff DTO - Çalışan güncelleme verileri
 * CreateStaffDto'nun tüm alanlarını opsiyonel yapar
 */
export class UpdateStaffDto extends PartialType(CreateStaffDto) {}
