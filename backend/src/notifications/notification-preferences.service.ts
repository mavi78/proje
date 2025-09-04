import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UserRole, NotificationChannel } from '@prisma/client';

/**
 * Bildirim tercihi interface'i
 */
export interface NotificationPreference {
  userId: number;
  channel: NotificationChannel;
  enabled: boolean;
  appointmentReminders: boolean;
  appointmentConfirmations: boolean;
  appointmentCancellations: boolean;
  systemAnnouncements: boolean;
  marketingMessages: boolean;
}

/**
 * Bildirim tercihi güncelleme DTO'su
 */
export interface UpdateNotificationPreferencesDto {
  websocket?: {
    enabled?: boolean;
    appointmentReminders?: boolean;
    appointmentConfirmations?: boolean;
    appointmentCancellations?: boolean;
    systemAnnouncements?: boolean;
  };
  email?: {
    enabled?: boolean;
    appointmentReminders?: boolean;
    appointmentConfirmations?: boolean;
    appointmentCancellations?: boolean;
    systemAnnouncements?: boolean;
    marketingMessages?: boolean;
  };
  sms?: {
    enabled?: boolean;
    appointmentReminders?: boolean;
    appointmentConfirmations?: boolean;
    appointmentCancellations?: boolean;
  };
}

/**
 * Bildirim Tercihleri Servisi
 * Kullanıcıların bildirim tercihlerini yönetir
 */
@Injectable()
export class NotificationPreferencesService {
  private readonly logger = new Logger(NotificationPreferencesService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Kullanıcının bildirim tercihlerini getirir
   */
  async getUserPreferences(
    userId: number,
  ): Promise<Record<NotificationChannel, any>> {
    try {
      // Kullanıcının mevcut tercihlerini kontrol et
      let preferences = await this.prisma.notificationPreference.findMany({
        where: { userId },
      });

      // Eğer tercih yoksa varsayılan tercihleri oluştur
      if (preferences.length === 0) {
        preferences = await this.createDefaultPreferences(userId);
      }

      // Tercihleri kanal bazında grupla
      const groupedPreferences = {
        [NotificationChannel.WEBSOCKET]: this.getChannelPreferences(
          preferences,
          NotificationChannel.WEBSOCKET,
        ),
        [NotificationChannel.EMAIL]: this.getChannelPreferences(
          preferences,
          NotificationChannel.EMAIL,
        ),
        [NotificationChannel.SMS]: this.getChannelPreferences(
          preferences,
          NotificationChannel.SMS,
        ),
      };

      return groupedPreferences;
    } catch (error) {
      this.logger.error(
        `Failed to get user preferences for user ${userId}: ${error.message}`,
      );
      throw error;
    }
  }

  /**
   * Kullanıcının bildirim tercihlerini günceller
   */
  async updateUserPreferences(
    userId: number,
    updates: UpdateNotificationPreferencesDto,
  ): Promise<Record<NotificationChannel, any>> {
    try {
      // Mevcut tercihleri al veya oluştur
      await this.ensureUserPreferencesExist(userId);

      // Her kanal için güncelleme yap
      for (const [channel, channelUpdates] of Object.entries(updates)) {
        if (channelUpdates && Object.keys(channelUpdates).length > 0) {
          await this.updateChannelPreferences(
            userId,
            channel as NotificationChannel,
            channelUpdates,
          );
        }
      }

      // Güncellenmiş tercihleri döndür
      return this.getUserPreferences(userId);
    } catch (error) {
      this.logger.error(
        `Failed to update user preferences for user ${userId}: ${error.message}`,
      );
      throw error;
    }
  }

  /**
   * Belirli bir bildirim türü için kullanıcının tercihini kontrol eder
   */
  async shouldSendNotification(
    userId: number,
    channel: NotificationChannel,
    notificationType: string,
  ): Promise<boolean> {
    try {
      const preference = await this.prisma.notificationPreference.findFirst({
        where: {
          userId,
          channel,
        },
      });

      if (!preference || !preference.enabled) {
        return false;
      }

      // Bildirim türüne göre kontrol et
      switch (notificationType) {
        case 'appointment_reminder':
          return preference.appointmentReminders;
        case 'appointment_confirmation':
          return preference.appointmentConfirmations;
        case 'appointment_cancellation':
          return preference.appointmentCancellations;
        case 'system_announcement':
          return preference.systemAnnouncements;
        case 'marketing':
          return preference.marketingMessages || false;
        default:
          return preference.enabled;
      }
    } catch (error) {
      this.logger.error(
        `Failed to check notification preference: ${error.message}`,
      );
      return false; // Hata durumunda bildirim gönderme
    }
  }

  /**
   * Kullanıcının email bildirimlerini tamamen kapatır (unsubscribe)
   */
  async unsubscribeFromEmails(userId: number): Promise<void> {
    try {
      await this.prisma.notificationPreference.updateMany({
        where: {
          userId,
          channel: NotificationChannel.EMAIL,
        },
        data: {
          enabled: false,
          appointmentReminders: false,
          appointmentConfirmations: false,
          appointmentCancellations: false,
          systemAnnouncements: false,
          marketingMessages: false,
        },
      });

      this.logger.log(
        `User ${userId} unsubscribed from all email notifications`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to unsubscribe user ${userId} from emails: ${error.message}`,
      );
      throw error;
    }
  }

  /**
   * Kullanıcının SMS bildirimlerini tamamen kapatır
   */
  async unsubscribeFromSms(userId: number): Promise<void> {
    try {
      await this.prisma.notificationPreference.updateMany({
        where: {
          userId,
          channel: NotificationChannel.SMS,
        },
        data: {
          enabled: false,
          appointmentReminders: false,
          appointmentConfirmations: false,
          appointmentCancellations: false,
        },
      });

      this.logger.log(`User ${userId} unsubscribed from all SMS notifications`);
    } catch (error) {
      this.logger.error(
        `Failed to unsubscribe user ${userId} from SMS: ${error.message}`,
      );
      throw error;
    }
  }

  /**
   * Varsayılan bildirim tercihlerini oluşturur
   */
  private async createDefaultPreferences(userId: number): Promise<any[]> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error(`User not found: ${userId}`);
    }

    // Rol bazlı varsayılan tercihler
    const defaultPreferences = this.getDefaultPreferencesByRole(user.role);

    const preferences: any[] = [];
    for (const [channel, channelPrefs] of Object.entries(defaultPreferences)) {
      const preference = await this.prisma.notificationPreference.create({
        data: {
          userId,
          channel: channel as NotificationChannel,
          ...channelPrefs,
        },
      });
      preferences.push(preference);
    }

    this.logger.log(
      `Created default preferences for user ${userId} (${user.role})`,
    );
    return preferences;
  }

  /**
   * Rol bazlı varsayılan tercihleri döndürür
   */
  private getDefaultPreferencesByRole(role: UserRole) {
    const basePreferences = {
      enabled: true,
      appointmentReminders: true,
      appointmentConfirmations: true,
      appointmentCancellations: true,
      systemAnnouncements: true,
      marketingMessages: false,
    };

    switch (role) {
      case UserRole.ADMIN:
        return {
          [NotificationChannel.WEBSOCKET]: {
            ...basePreferences,
            systemAnnouncements: true,
          },
          [NotificationChannel.EMAIL]: {
            ...basePreferences,
            marketingMessages: false,
          },
          [NotificationChannel.SMS]: {
            ...basePreferences,
            marketingMessages: false,
          },
        };

      case UserRole.STAFF:
        return {
          [NotificationChannel.WEBSOCKET]: {
            ...basePreferences,
            marketingMessages: false,
          },
          [NotificationChannel.EMAIL]: {
            ...basePreferences,
            marketingMessages: false,
          },
          [NotificationChannel.SMS]: {
            ...basePreferences,
            marketingMessages: false,
          },
        };

      case UserRole.CUSTOMER:
      default:
        return {
          [NotificationChannel.WEBSOCKET]: { ...basePreferences },
          [NotificationChannel.EMAIL]: { ...basePreferences },
          [NotificationChannel.SMS]: {
            ...basePreferences,
            systemAnnouncements: false,
          },
        };
    }
  }

  /**
   * Kullanıcının tercihlerinin var olduğundan emin olur
   */
  private async ensureUserPreferencesExist(userId: number): Promise<void> {
    const existingPreferences =
      await this.prisma.notificationPreference.findMany({
        where: { userId },
      });

    if (existingPreferences.length === 0) {
      await this.createDefaultPreferences(userId);
    }
  }

  /**
   * Belirli kanal için tercihleri getirir
   */
  private getChannelPreferences(
    preferences: any[],
    channel: NotificationChannel,
  ) {
    const channelPref = preferences.find((p) => p.channel === channel);

    if (!channelPref) {
      return {
        enabled: false,
        appointmentReminders: false,
        appointmentConfirmations: false,
        appointmentCancellations: false,
        systemAnnouncements: false,
        marketingMessages: false,
      };
    }

    return {
      enabled: channelPref.enabled,
      appointmentReminders: channelPref.appointmentReminders,
      appointmentConfirmations: channelPref.appointmentConfirmations,
      appointmentCancellations: channelPref.appointmentCancellations,
      systemAnnouncements: channelPref.systemAnnouncements,
      marketingMessages: channelPref.marketingMessages || false,
    };
  }

  /**
   * Belirli kanal için tercihleri günceller
   */
  private async updateChannelPreferences(
    userId: number,
    channel: NotificationChannel,
    updates: any,
  ): Promise<void> {
    await this.prisma.notificationPreference.upsert({
      where: {
        userId_channel: {
          userId,
          channel,
        },
      },
      update: updates,
      create: {
        userId,
        channel,
        enabled: true,
        appointmentReminders: true,
        appointmentConfirmations: true,
        appointmentCancellations: true,
        systemAnnouncements: true,
        marketingMessages: false,
        ...updates,
      },
    });
  }
}
