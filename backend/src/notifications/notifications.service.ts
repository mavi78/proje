import { Injectable, Logger } from '@nestjs/common';
import { NotificationsGateway } from './notifications.gateway';
import { PrismaService } from '../prisma/prisma.service';
import {
  UserRole,
  AppointmentStatus,
  Appointment,
  User,
  Service,
} from '@prisma/client';

/**
 * Bildirim türleri enum'u
 */
export enum NotificationType {
  APPOINTMENT_CREATED = 'appointment_created',
  APPOINTMENT_CONFIRMED = 'appointment_confirmed',
  APPOINTMENT_CANCELLED = 'appointment_cancelled',
  APPOINTMENT_RESCHEDULED = 'appointment_rescheduled',
  APPOINTMENT_REMINDER = 'appointment_reminder',
  PAYMENT_RECEIVED = 'payment_received',
  REVIEW_SUBMITTED = 'review_submitted',
  SYSTEM_ANNOUNCEMENT = 'system_announcement',
}

/**
 * Bildirim veri interface'i
 */
export interface NotificationData extends Record<string, unknown> {
  type: NotificationType;
  title: string;
  message: string;
  userId?: number;
  appointmentId?: number;
  metadata?: Record<string, unknown>;
}

/**
 * Bildirim kuyruğu interface'i
 */
export interface QueuedNotification {
  id: string;
  data: NotificationData;
  retryCount: number;
  scheduledAt: Date;
  createdAt: Date;
}

/**
 * Randevu bildirim verisi interface'i
 */
export interface AppointmentWithRelations extends Appointment {
  user?: User | null;
  service?: Service | null;
}

/**
 * Bildirim servisi - Gerçek zamanlı ve kuyruğa alınmış bildirimleri yönetir
 */
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private notificationQueue: Map<string, QueuedNotification> = new Map();
  private queueProcessor: NodeJS.Timeout;

  constructor(
    private notificationsGateway: NotificationsGateway,
    private prisma: PrismaService,
  ) {
    // Kuyruk işlemcisini başlat (her 5 saniyede bir çalışır)
    this.startQueueProcessor();
  }

  /**
   * Gerçek zamanlı bildirim gönderir
   */
  sendRealTimeNotification(data: NotificationData): void {
    try {
      const event = data.type;
      const payload = {
        id: this.generateNotificationId(),
        type: data.type,
        title: data.title,
        message: data.message,
        appointmentId: data.appointmentId,
        metadata: data.metadata,
        timestamp: new Date().toISOString(),
      };

      if (data.userId) {
        // Belirli kullanıcıya gönder
        this.notificationsGateway.sendToUser(data.userId, event, payload);
      } else {
        // Tüm yönetici ve çalışanlara gönder
        this.notificationsGateway.sendToRole(UserRole.ADMIN, event, payload);
        this.notificationsGateway.sendToRole(UserRole.STAFF, event, payload);
      }

      this.logger.log(`Real-time notification sent: ${data.type}`);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(
        `Failed to send real-time notification: ${errorMessage}`,
      );
      throw error;
    }
  }

  /**
   * Randevu bildirimi gönderir
   */
  async sendAppointmentNotification(
    appointmentId: number,
    type: NotificationType,
    customMessage?: string,
  ): Promise<void> {
    try {
      // Randevu bilgilerini al
      const appointment = await this.prisma.appointment.findUnique({
        where: { id: appointmentId },
        include: {
          user: true,
          service: true,
          staff: { include: { user: true } },
        },
      });

      if (!appointment) {
        throw new Error(`Appointment not found: ${appointmentId}`);
      }

      const notificationData = this.createAppointmentNotificationData(
        appointment,
        type,
        customMessage,
      );

      // Gerçek zamanlı bildirim gönder
      this.sendRealTimeNotification(notificationData);

      // Randevu odasındaki herkese özel bildirim gönder
      this.notificationsGateway.sendAppointmentNotification(
        appointmentId,
        type,
        {
          title: notificationData.title,
          message: notificationData.message,
          appointment: {
            id: appointment.id,
            trackingNumber: appointment.trackingNumber,
            status: appointment.status,
            appointmentDate: appointment.appointmentDate,
            service: appointment.service?.name || 'Bilinmeyen Hizmet',
            customer: appointment.user
              ? `${appointment.user.firstName} ${appointment.user.lastName}`
              : 'Guest',
          },
        },
      );

      this.logger.log(
        `Appointment notification sent: ${type} for appointment ${appointmentId}`,
      );
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(
        `Failed to send appointment notification: ${errorMessage}`,
      );
      throw error;
    }
  }

  /**
   * Bildirim kuyruğuna ekler (gecikmiş gönderim için)
   */
  queueNotification(data: NotificationData, delayMinutes: number = 0): string {
    const notificationId = this.generateNotificationId();
    const scheduledAt = new Date();
    scheduledAt.setMinutes(scheduledAt.getMinutes() + delayMinutes);

    const queuedNotification: QueuedNotification = {
      id: notificationId,
      data,
      retryCount: 0,
      scheduledAt,
      createdAt: new Date(),
    };

    this.notificationQueue.set(notificationId, queuedNotification);

    this.logger.log(
      `Notification queued: ${notificationId}, scheduled for: ${scheduledAt.toISOString()}`,
    );

    return notificationId;
  }

  /**
   * Randevu hatırlatması gönderir
   */
  async sendAppointmentReminder(appointmentId: number): Promise<void> {
    try {
      const appointment = await this.prisma.appointment.findUnique({
        where: { id: appointmentId },
        include: {
          user: true,
          service: true,
        },
      });

      if (!appointment || appointment.status !== AppointmentStatus.CONFIRMED) {
        return;
      }

      const reminderData: NotificationData = {
        type: NotificationType.APPOINTMENT_REMINDER,
        title: 'Randevu Hatırlatması',
        message: `${appointment.service?.name || 'Bilinmeyen Hizmet'} randevunuz yarın saat ${new Date(appointment.appointmentDate).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}'de.`,
        userId: appointment.userId || undefined,
        appointmentId: appointment.id,
        metadata: {
          appointmentDate: appointment.appointmentDate,
          serviceName: appointment.service?.name || 'Bilinmeyen Hizmet',
          trackingNumber: appointment.trackingNumber,
        },
      };

      this.sendRealTimeNotification(reminderData);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Failed to send appointment reminder: ${errorMessage}`);
    }
  }

  /**
   * Sistem duyurusu gönderir
   */
  sendSystemAnnouncement(
    title: string,
    message: string,
    targetRole?: UserRole,
  ): void {
    try {
      const announcementData: NotificationData = {
        type: NotificationType.SYSTEM_ANNOUNCEMENT,
        title,
        message,
        metadata: {
          targetRole,
          isSystemMessage: true,
        },
      };

      if (targetRole) {
        this.notificationsGateway.sendToRole(
          targetRole,
          NotificationType.SYSTEM_ANNOUNCEMENT,
          announcementData,
        );
      } else {
        this.notificationsGateway.broadcast(
          NotificationType.SYSTEM_ANNOUNCEMENT,
          announcementData,
        );
      }

      this.logger.log(`System announcement sent: ${title}`);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Failed to send system announcement: ${errorMessage}`);
    }
  }

  /**
   * Bağlı kullanıcı istatistiklerini döndürür
   */
  getConnectionStats() {
    return {
      connectedUsers: this.notificationsGateway.getConnectedUsersCount(),
      queuedNotifications: this.notificationQueue.size,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Kuyruk işlemcisini başlatır
   */
  private startQueueProcessor(): void {
    this.queueProcessor = setInterval(() => {
      void this.processNotificationQueue();
    }, 5000); // Her 5 saniyede bir çalışır

    this.logger.log('Notification queue processor started');
  }

  /**
   * Bildirim kuyruğunu işler
   */
  private processNotificationQueue(): void {
    const now = new Date();
    const toProcess: QueuedNotification[] = [];

    // Zamanı gelen bildirimleri topla
    for (const [, notification] of this.notificationQueue.entries()) {
      if (notification.scheduledAt <= now) {
        toProcess.push(notification);
      }
    }

    // Bildirimleri işle
    for (const notification of toProcess) {
      try {
        this.sendRealTimeNotification(notification.data);
        this.notificationQueue.delete(notification.id);
        this.logger.debug(`Processed queued notification: ${notification.id}`);
      } catch {
        notification.retryCount++;

        if (notification.retryCount >= 3) {
          // 3 deneme sonrası sil
          this.notificationQueue.delete(notification.id);
          this.logger.error(
            `Failed to process notification after 3 retries: ${notification.id}`,
          );
        } else {
          // 1 dakika sonra tekrar dene
          notification.scheduledAt = new Date(now.getTime() + 60000);
          this.logger.warn(
            `Retrying notification: ${notification.id} (attempt ${notification.retryCount})`,
          );
        }
      }
    }
  }

  /**
   * Randevu bildirim verisi oluşturur
   */
  private createAppointmentNotificationData(
    appointment: AppointmentWithRelations,
    type: NotificationType,
    customMessage?: string,
  ): NotificationData {
    const customerName = appointment.user
      ? `${appointment.user.firstName} ${appointment.user.lastName}`
      : 'Misafir';

    const appointmentTime = new Date(
      appointment.appointmentDate,
    ).toLocaleString('tr-TR');

    let title: string;
    let message: string;

    switch (type) {
      case NotificationType.APPOINTMENT_CREATED:
        title = 'Yeni Randevu Talebi';
        message =
          customMessage ||
          `${customerName} tarafından ${appointment.service?.name || 'Bilinmeyen Hizmet'} için randevu talebi oluşturuldu. Tarih: ${appointmentTime}`;
        break;

      case NotificationType.APPOINTMENT_CONFIRMED:
        title = 'Randevu Onaylandı';
        message =
          customMessage ||
          `${customerName} müşterisinin randevusu onaylandı. Takip No: ${appointment.trackingNumber}`;
        break;

      case NotificationType.APPOINTMENT_CANCELLED:
        title = 'Randevu İptal Edildi';
        message =
          customMessage ||
          `${customerName} müşterisinin randevusu iptal edildi. Takip No: ${appointment.trackingNumber}`;
        break;

      case NotificationType.APPOINTMENT_RESCHEDULED:
        title = 'Randevu Yeniden Planlandı';
        message =
          customMessage ||
          `${customerName} müşterisinin randevusu yeniden planlandı. Yeni tarih: ${appointmentTime}`;
        break;

      default:
        title = 'Randevu Bildirimi';
        message =
          customMessage ||
          `${customerName} müşterisi ile ilgili randevu güncellemesi.`;
    }

    return {
      type,
      title,
      message,
      userId: appointment.userId ?? undefined,
      appointmentId: appointment.id,
      metadata: {
        trackingNumber: appointment.trackingNumber,
        serviceName: appointment.service?.name || 'Bilinmeyen Hizmet',
        customerName,
        appointmentDate: appointment.appointmentDate,
        status: appointment.status,
      },
    };
  }

  /**
   * Benzersiz bildirim ID'si oluşturur
   */
  private generateNotificationId(): string {
    return `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Servis kapatılırken temizlik yapar
   */
  onModuleDestroy() {
    if (this.queueProcessor) {
      clearInterval(this.queueProcessor);
      this.logger.log('Notification queue processor stopped');
    }
  }
}
