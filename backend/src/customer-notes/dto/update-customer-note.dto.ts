import { PartialType } from '@nestjs/swagger';
import { CreateCustomerNoteDto } from './create-customer-note.dto';

/**
 * Müşteri notu güncelleme DTO'su
 * Mevcut müşteri notunu güncellemek için kullanılır
 * CreateCustomerNoteDto'dan türetilmiş, tüm alanlar opsiyonel
 */
export class UpdateCustomerNoteDto extends PartialType(CreateCustomerNoteDto) {}
