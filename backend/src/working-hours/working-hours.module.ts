import { Module } from '@nestjs/common';
import { WorkingHoursService } from './working-hours.service';
import { WorkingHoursController } from './working-hours.controller';
import { PrismaModule } from '../prisma/prisma.module';

/**
 * Çalışma saatleri yönetimi modülü
 * Çalışma saatleri ile ilgili tüm işlemleri yönetir
 */
@Module({
  imports: [PrismaModule],
  controllers: [WorkingHoursController],
  providers: [WorkingHoursService],
  exports: [WorkingHoursService], // Diğer modüller tarafından kullanılabilir
})
export class WorkingHoursModule {}
