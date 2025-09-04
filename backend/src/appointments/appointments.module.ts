import { Module } from '@nestjs/common';
import { AppointmentsController } from './appointments.controller';
import { AppointmentsService } from './appointments.service';
import { AvailabilityService } from './availability.service';
import { AvailabilityController } from './availability.controller';
import { ApprovalService } from './approval.service';
import { ModificationService } from './modification.service';
import { PrismaModule } from '../prisma/prisma.module';
import { CacheModule } from '../cache/cache.module';
import { NotificationsModule } from '../notifications/notifications.module';

/**
 * Randevu modülü
 * Randevu yönetimi için gerekli tüm servisleri ve controller'ları içerir
 */
@Module({
  imports: [PrismaModule, CacheModule, NotificationsModule],
  controllers: [AppointmentsController, AvailabilityController],
  providers: [
    AppointmentsService,
    AvailabilityService,
    ApprovalService,
    ModificationService,
  ],
  exports: [
    AppointmentsService,
    AvailabilityService,
    ApprovalService,
    ModificationService,
  ],
})
export class AppointmentsModule {}
