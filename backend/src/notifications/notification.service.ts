import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from './email.service';
import { SmsService } from './sms.service';
import { NotificationQueueService } from './notification-queue.service';
import { NotificationPreferencesService } from './notification-preferences.service';
import { JwtService } from '@nestjs/jwt';
import { UserRole, Prisma } from '@prisma/client';

export interface NotificationData {
  userId?: number;
  role?: UserRole;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  appointmentId?: number;
  priority?: NotificationPriority;
}

export enum NotificationType {
  APPOINTMENT_CREATED = 'appointment_created',
  APPOINTMENT_CONFIRMED = 'appointment_confirmed',
  APPOINTMENT_CANCELLED = 'appointment_cancelled',
  APPOINTMENT_RESCHEDULED = 'appointment_rescheduled',
  APPOINTMENT_REMINDER = 'appointment_reminder',
  PAYMENT_RECEIVED = 'payment_received',
  REVIEW_SUBMITTED = 'review_submitted',
  SYSTEM_MAINTENANCE = 'system_maintenance',
}

export enum NotificationPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  URGENT = 'urgent',
}

export interface NotificationChannel {
  websocket: boolean;
  email: boolean;
  sms: boolean;
}

/**
 * Ana bildirim servisi
 * Tüm bildirim kanallarını koordine eder ve yönetir
 */
@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    private prisma: PrismaService,
    private emailService: EmailService,
    private smsService: SmsService,
    private queueService: NotificationQueueService,
    private preferencesService: NotificationPreferencesService,
    private jwtService: JwtService,
  ) {}

  /**
   * JWT token'ını doğrular ve kullanıcı bilgilerini döner
   * @param token JWT token
   * @returns Kullanıcı bilgileri veya null
   */
  async validateUserToken(token: string): Promise<{
    id: number;
    email: string;
    firstName: string;
    lastName: string;
    role: UserRole;
    phone: string | null;
  } | null> {
    try {
      // Bearer prefix'ini kaldır
      const cleanToken = token.replace('Bearer ', '');

      // Token'ı doğrula
      const payload = await this.jwtService.verifyAsync(cleanToken);

      // Kullanıcı bilgilerini veritabanından al
      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          phone: true,
        },
      });

      return user;
    } catch (error) {
      this.logger.error('Token validation failed:', error);
      return null;
    }
  }

  /**
   * Bildirim gönderir - tüm kanalları koordine eder
   * @param notificationData Bildirim verileri
   */
  async sendNotification(notificationData: NotificationData): Promise<void> {
    try {
      this.logger.debug(`Sending notification: ${notificationData.type}`);

      // Kullanıcı tercihlerini al
      let channels: NotificationChannel = {
        websocket: true,
        email: true,
        sms: true,
      };

      if (notificationData.userId) {
        const preferences = await this.preferencesService.getUserPreferences(
          notificationData.userId,
        );

        // Preferences'tan channels'ı çıkar
        channels = {
          websocket: preferences.WEBSOCKET?.enabled ?? true,
          email: preferences.EMAIL?.enabled ?? true,
          sms: preferences.SMS?.enabled ?? true,
        };
      }

      // Bildirim kuyruğuna ekle (async processing için)
      await this.queueService.addToQueue({
        ...notificationData,
        channels,
        timestamp: new Date(),
      });

      this.logger.log(`Notification queued: ${notificationData.type}`);
    } catch (error) {
      this.logger.error('Error sending notification:', error);
      throw error;
    }
  }

  /**
   * Ödeme alındığında bildirim gönderir
   * @param payment Ödeme bilgileri
   */
  async sendPaymentNotification(payment: {
    id: number;
    amount: Prisma.Decimal;
    discountAmount?: Prisma.Decimal | null;
    appointmentId: number;
    paymentMethod: string;
    transactionId: string | null;
    appointment?: {
      userId?: number;
      service: { name: string };
      user?: { firstName: string; lastName: string };
    };
  }): Promise<void> {
    // Müşteriye ödeme onay bildirimi
    if (payment.appointment?.userId) {
      const netAmount = payment.discountAmount
        ? payment.amount.sub(payment.discountAmount)
        : payment.amount;

      await this.sendNotification({
        userId: payment.appointment.userId,
        type: NotificationType.PAYMENT_RECEIVED,
        title: 'Ödeme Alındı',
        message: `${payment.appointment.service.name} hizmeti için ${netAmount} TL ödemeniz alınmıştır.`,
        data: {
          paymentId: payment.id,
          appointmentId: payment.appointmentId,
          amount: payment.amount,
          discountAmount: payment.discountAmount,
          netAmount,
          paymentMethod: payment.paymentMethod,
          service: payment.appointment.service.name,
          transactionId: payment.transactionId,
        },
        appointmentId: payment.appointmentId,
        priority: NotificationPriority.MEDIUM,
      });
    }

    // Admin/Staff'a bildirim
    await this.sendNotification({
      role: UserRole.ADMIN,
      type: NotificationType.PAYMENT_RECEIVED,
      title: 'Yeni Ödeme Alındı',
      message: `${payment.appointment?.user?.firstName || 'Müşteri'} tarafından ${payment.amount} TL ödeme yapıldı.`,
      data: {
        paymentId: payment.id,
        appointmentId: payment.appointmentId,
        amount: payment.amount,
        paymentMethod: payment.paymentMethod,
        customerName: payment.appointment?.user
          ? `${payment.appointment.user.firstName} ${payment.appointment.user.lastName}`
          : 'Kayıtsız Müşteri',
      },
      priority: NotificationPriority.LOW,
    });
  }

  /**
   * Ödeme durumu değiştiğinde bildirim gönderir
   * @param payment Güncellenmiş ödeme bilgileri
   */
  async sendPaymentStatusUpdateNotification(payment: {
    id: number;
    status: string;
    amount: Prisma.Decimal;
    appointmentId: number;
    transactionId: string | null;
    appointment?: {
      userId?: number;
      service: { name: string };
    };
  }): Promise<void> {
    if (!payment.appointment?.userId) return;

    let title = 'Ödeme Durumu Güncellendi';
    let message = '';

    switch (payment.status) {
      case 'COMPLETED':
        title = 'Ödeme Tamamlandı';
        message = `${payment.appointment.service.name} hizmeti için ödemeniz başarıyla tamamlandı.`;
        break;
      case 'FAILED':
        title = 'Ödeme Başarısız';
        message = `${payment.appointment.service.name} hizmeti için ödeme işlemi başarısız oldu.`;
        break;
      case 'REFUNDED':
        title = 'Ödeme İade Edildi';
        message = `${payment.appointment.service.name} hizmeti için ödemeniz iade edildi.`;
        break;
      default:
        message = `${payment.appointment.service.name} hizmeti için ödeme durumunuz güncellendi.`;
    }

    await this.sendNotification({
      userId: payment.appointment.userId,
      type: NotificationType.PAYMENT_RECEIVED,
      title,
      message,
      data: {
        paymentId: payment.id,
        appointmentId: payment.appointmentId,
        status: payment.status,
        amount: payment.amount,
        service: payment.appointment.service.name,
        transactionId: payment.transactionId,
      },
      appointmentId: payment.appointmentId,
      priority:
        payment.status === 'FAILED'
          ? NotificationPriority.HIGH
          : NotificationPriority.MEDIUM,
    });
  }

  /**
   * Randevu oluşturulduğunda bildirim gönderir
   * @param appointment Randevu bilgileri
   */
  async sendAppointmentCreatedNotification(appointment: {
    id: number;
    userId?: number | null;
    trackingNumber: string;
    appointmentDate: Date;
    service: { name: string };
    user?: { firstName: string; lastName: string } | null;
  }): Promise<void> {
    // Müşteriye bildirim
    if (appointment.userId) {
      await this.sendNotification({
        userId: appointment.userId,
        type: NotificationType.APPOINTMENT_CREATED,
        title: 'Randevu Oluşturuldu',
        message: `${appointment.service.name} hizmeti için randevunuz oluşturuldu. Takip numarası: ${appointment.trackingNumber}`,
        data: {
          appointmentId: appointment.id,
          trackingNumber: appointment.trackingNumber,
          service: appointment.service.name,
          date: appointment.appointmentDate,
        },
        appointmentId: appointment.id,
        priority: NotificationPriority.HIGH,
      });
    }

    // Staff ve admin'lere bildirim
    await this.sendNotification({
      role: UserRole.ADMIN,
      type: NotificationType.APPOINTMENT_CREATED,
      title: 'Yeni Randevu',
      message: `Yeni randevu oluşturuldu: ${appointment.service.name} - ${appointment.trackingNumber}`,
      data: {
        appointmentId: appointment.id,
        trackingNumber: appointment.trackingNumber,
        service: appointment.service.name,
        customerName: appointment.user
          ? `${appointment.user.firstName} ${appointment.user.lastName}`
          : 'Misafir',
        date: appointment.appointmentDate,
      },
      appointmentId: appointment.id,
      priority: NotificationPriority.MEDIUM,
    });

    await this.sendNotification({
      role: UserRole.STAFF,
      type: NotificationType.APPOINTMENT_CREATED,
      title: 'Yeni Randevu',
      message: `Yeni randevu oluşturuldu: ${appointment.service.name} - ${appointment.trackingNumber}`,
      data: {
        appointmentId: appointment.id,
        trackingNumber: appointment.trackingNumber,
        service: appointment.service.name,
        customerName: appointment.user
          ? `${appointment.user.firstName} ${appointment.user.lastName}`
          : 'Misafir',
        date: appointment.appointmentDate,
      },
      appointmentId: appointment.id,
      priority: NotificationPriority.MEDIUM,
    });
  }

  /**
   * Randevu onaylandığında bildirim gönderir
   * @param appointment Randevu bilgileri
   */
  async sendAppointmentConfirmedNotification(appointment: {
    id: number;
    userId?: number | null;
    trackingNumber: string;
    appointmentDate: Date;
    service: { name: string };
    staff?: { user: { firstName: string; lastName: string } } | null;
  }): Promise<void> {
    if (appointment.userId) {
      await this.sendNotification({
        userId: appointment.userId,
        type: NotificationType.APPOINTMENT_CONFIRMED,
        title: 'Randevu Onaylandı',
        message: `${appointment.service.name} hizmeti için randevunuz onaylandı. Tarih: ${new Date(appointment.appointmentDate).toLocaleString('tr-TR')}`,
        data: {
          appointmentId: appointment.id,
          trackingNumber: appointment.trackingNumber,
          service: appointment.service.name,
          date: appointment.appointmentDate,
          staff: appointment.staff
            ? `${appointment.staff.user.firstName} ${appointment.staff.user.lastName}`
            : null,
        },
        appointmentId: appointment.id,
        priority: NotificationPriority.HIGH,
      });
    }
  }

  /**
   * Randevu iptal edildiğinde bildirim gönderir
   * @param appointment Randevu bilgileri
   * @param reason İptal nedeni
   */
  async sendAppointmentCancelledNotification(
    appointment: {
      id: number;
      userId?: number | null;
      trackingNumber: string;
      appointmentDate: Date;
      service: { name: string };
    },
    reason?: string,
  ): Promise<void> {
    if (appointment.userId) {
      await this.sendNotification({
        userId: appointment.userId,
        type: NotificationType.APPOINTMENT_CANCELLED,
        title: 'Randevu İptal Edildi',
        message: `${appointment.service.name} hizmeti için randevunuz iptal edildi.${reason ? ` Neden: ${reason}` : ''}`,
        data: {
          appointmentId: appointment.id,
          trackingNumber: appointment.trackingNumber,
          service: appointment.service.name,
          date: appointment.appointmentDate,
          reason,
        },
        appointmentId: appointment.id,
        priority: NotificationPriority.HIGH,
      });
    }
  }

  /**
   * Randevu yeniden planlandığında bildirim gönderir
   * @param appointment Randevu bilgileri
   * @param newDate Yeni tarih
   */
  async sendAppointmentRescheduledNotification(
    appointment: {
      id: number;
      userId?: number;
      trackingNumber: string;
      appointmentDate: Date;
      service: { name: string };
    },
    newDate: Date,
  ): Promise<void> {
    if (appointment.userId) {
      await this.sendNotification({
        userId: appointment.userId,
        type: NotificationType.APPOINTMENT_RESCHEDULED,
        title: 'Randevu Yeniden Planlandı',
        message: `${appointment.service.name} hizmeti için randevunuz yeniden planlandı. Yeni tarih: ${new Date(newDate).toLocaleString('tr-TR')}`,
        data: {
          appointmentId: appointment.id,
          trackingNumber: appointment.trackingNumber,
          service: appointment.service.name,
          oldDate: appointment.appointmentDate,
          newDate: newDate,
        },
        appointmentId: appointment.id,
        priority: NotificationPriority.HIGH,
      });
    }
  }

  /**
   * Çalışan yeniden atandığında bildirim gönderir
   * @param appointment Randevu bilgileri
   * @param newStaff Yeni çalışan bilgileri
   */
  async sendStaffReassignedNotification(
    appointment: {
      id: number;
      userId?: number;
      trackingNumber: string;
      service: { name: string };
      staff?: { user: { firstName: string; lastName: string } };
    },
    newStaff: { user: { firstName: string; lastName: string } },
  ): Promise<void> {
    if (appointment.userId) {
      await this.sendNotification({
        userId: appointment.userId,
        type: NotificationType.APPOINTMENT_RESCHEDULED, // Aynı tip kullanıyoruz
        title: 'Çalışan Değişikliği',
        message: `${appointment.service.name} hizmeti için randevunuzda çalışan değişikliği yapıldı. Yeni çalışan: ${newStaff.user.firstName} ${newStaff.user.lastName}`,
        data: {
          appointmentId: appointment.id,
          trackingNumber: appointment.trackingNumber,
          service: appointment.service.name,
          oldStaff: appointment.staff
            ? `${appointment.staff.user.firstName} ${appointment.staff.user.lastName}`
            : null,
          newStaff: `${newStaff.user.firstName} ${newStaff.user.lastName}`,
        },
        appointmentId: appointment.id,
        priority: NotificationPriority.HIGH,
      });
    }
  }

  /**
   * Ödeme alındığında bildirim gönderir
   * @param payment Ödeme bilgileri
   */
  async sendPaymentReceivedNotification(payment: {
    id: number;
    amount: number;
    transactionId: string;
    appointmentId: number;
    appointment?: { userId?: number };
  }): Promise<void> {
    if (payment.appointment?.userId) {
      await this.sendNotification({
        userId: payment.appointment.userId,
        type: NotificationType.PAYMENT_RECEIVED,
        title: 'Ödeme Alındı',
        message: `${payment.amount} TL tutarındaki ödemeniz alındı. İşlem ID: ${payment.transactionId}`,
        data: {
          paymentId: payment.id,
          amount: payment.amount,
          transactionId: payment.transactionId,
          appointmentId: payment.appointmentId,
        },
        priority: NotificationPriority.MEDIUM,
      });
    }
  }

  /**
   * Kullanıcı bildirim tercihlerini günceller
   * @param userId Kullanıcı ID'si
   * @param preferences Yeni tercihler
   */
  async updateUserPreferences(
    userId: number,
    preferences: Record<string, unknown>,
  ): Promise<void> {
    await this.preferencesService.updateUserPreferences(userId, preferences);
    this.logger.log(`Updated notification preferences for user ${userId}`);
  }

  /**
   * Sistem bakım bildirimi gönderir
   * @param message Bakım mesajı
   * @param scheduledTime Planlanan zaman
   */
  async sendMaintenanceNotification(
    message: string,
    scheduledTime?: Date,
  ): Promise<void> {
    await this.sendNotification({
      role: UserRole.CUSTOMER,
      type: NotificationType.SYSTEM_MAINTENANCE,
      title: 'Sistem Bakımı',
      message,
      data: {
        scheduledTime,
      },
      priority: NotificationPriority.MEDIUM,
    });

    await this.sendNotification({
      role: UserRole.STAFF,
      type: NotificationType.SYSTEM_MAINTENANCE,
      title: 'Sistem Bakımı',
      message,
      data: {
        scheduledTime,
      },
      priority: NotificationPriority.MEDIUM,
    });

    await this.sendNotification({
      role: UserRole.ADMIN,
      type: NotificationType.SYSTEM_MAINTENANCE,
      title: 'Sistem Bakımı',
      message,
      data: {
        scheduledTime,
      },
      priority: NotificationPriority.MEDIUM,
    });
  }
}
