import { Module, forwardRef } from '@nestjs/common';
import { NotificationsGateway } from './notifications.gateway';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';
import { NotificationPreferencesService } from './notification-preferences.service';
import { SmsProvider } from './providers/sms.provider';
import { EmailProvider } from './providers/email.provider';
import { PrismaService } from '../prisma/prisma.service';
import { AuthModule } from '../auth/auth.module';

/**
 * Notifications Module
 * Gerçek zamanlı bildirim sistemi modülü
 *
 * Bu modül şunları sağlar:
 * - WebSocket tabanlı gerçek zamanlı bildirimler
 * - SMS ve Email bildirim entegrasyonu
 * - Kullanıcı bildirim tercihleri yönetimi
 * - Bildirim kuyruğu sistemi
 */
@Module({
  imports: [
    forwardRef(() => AuthModule), // Circular dependency'yi önlemek için forwardRef kullan
  ],
  controllers: [NotificationsController],
  providers: [
    NotificationsGateway,
    NotificationsService,
    NotificationPreferencesService,
    SmsProvider,
    EmailProvider,
    PrismaService,
  ],
  exports: [
    NotificationsGateway,
    NotificationsService,
    NotificationPreferencesService,
    SmsProvider,
    EmailProvider,
  ],
})
export class NotificationsModule {}
