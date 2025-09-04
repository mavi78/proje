import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { CacheService } from '../cache/cache.service';
import { EmailService } from './email.service';
import { SmsService } from './sms.service';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  NotificationChannel,
  NotificationPriority,
} from './notification.service';

export interface QueuedNotification {
  id?: string;
  userId?: number;
  role?: string;
  type: string;
  title: string;
  message: string;
  data?: any;
  appointmentId?: number;
  priority?: NotificationPriority;
  channels: NotificationChannel;
  timestamp: Date;
  retryCount?: number;
  maxRetries?: number;
}

/**
 * Bildirim kuyruğu servisi
 * Redis kullanarak bildirimları kuyruğa alır ve işler
 */
@Injectable()
export class NotificationQueueService implements OnModuleInit {
  private readonly logger = new Logger(NotificationQueueService.name);
  private readonly QUEUE_KEY = 'notification_queue';
  private readonly PROCESSING_KEY = 'notification_processing';
  private readonly RETRY_DELAY = 5000; // 5 saniye
  private readonly MAX_RETRIES = 3;
  private isProcessing = false;

  constructor(
    private cacheService: CacheService,
    private emailService: EmailService,
    private smsService: SmsService,
    private eventEmitter: EventEmitter2,
  ) {}

  /**
   * Modül başlatıldığında kuyruk işlemeyi başlatır
   */
  async onModuleInit() {
    // Kuyruk işlemeyi başlat
    await this.startQueueProcessing();
    this.logger.log('Notification queue service initialized');
  }

  /**
   * Bildirim kuyruğuna ekler
   * @param notification Kuyruklanacak bildirim
   */
  async addToQueue(notification: QueuedNotification): Promise<void> {
    try {
      // Unique ID oluştur
      const id = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const queuedNotification: QueuedNotification = {
        ...notification,
        id,
        retryCount: 0,
        maxRetries: this.MAX_RETRIES,
      };

      // Priority'ye göre farklı kuyruklara ekle
      const queueKey = this.getQueueKeyByPriority(notification.priority);

      await this.cacheService.lpush(
        queueKey,
        JSON.stringify(queuedNotification),
      );

      this.logger.debug(
        `Added notification to queue: ${id} (${notification.type})`,
      );
    } catch (error) {
      this.logger.error('Error adding notification to queue:', error);
      throw error;
    }
  }

  /**
   * Priority'ye göre kuyruk anahtarı döner
   * @param priority Bildirim önceliği
   * @returns Kuyruk anahtarı
   */
  private getQueueKeyByPriority(priority?: NotificationPriority): string {
    switch (priority) {
      case NotificationPriority.URGENT:
        return `${this.QUEUE_KEY}:urgent`;
      case NotificationPriority.HIGH:
        return `${this.QUEUE_KEY}:high`;
      case NotificationPriority.MEDIUM:
        return `${this.QUEUE_KEY}:medium`;
      case NotificationPriority.LOW:
      default:
        return `${this.QUEUE_KEY}:low`;
    }
  }

  /**
   * Kuyruk işlemeyi başlatır
   */
  private async startQueueProcessing(): Promise<void> {
    if (this.isProcessing) {
      return;
    }

    this.isProcessing = true;
    this.logger.log('Started notification queue processing');

    // Sürekli kuyruk işleme döngüsü
    while (this.isProcessing) {
      try {
        await this.processQueue();
        // Kısa bir bekleme süresi
        await this.sleep(1000);
      } catch (error) {
        this.logger.error('Error in queue processing loop:', error);
        await this.sleep(5000); // Hata durumunda daha uzun bekle
      }
    }
  }

  /**
   * Kuyruktaki bildirimleri işler
   */
  private async processQueue(): Promise<void> {
    // Priority sırasına göre kuyrukları işle
    const queueKeys = [
      `${this.QUEUE_KEY}:urgent`,
      `${this.QUEUE_KEY}:high`,
      `${this.QUEUE_KEY}:medium`,
      `${this.QUEUE_KEY}:low`,
    ];

    for (const queueKey of queueKeys) {
      const notification = await this.getNextNotification(queueKey);
      if (notification) {
        await this.processNotification(notification);
      }
    }
  }

  /**
   * Kuyruktan sonraki bildirimi alır
   * @param queueKey Kuyruk anahtarı
   * @returns Bildirim veya null
   */
  private async getNextNotification(
    queueKey: string,
  ): Promise<QueuedNotification | null> {
    try {
      const notificationData = await this.cacheService.rpop(queueKey);
      if (!notificationData) {
        return null;
      }

      return JSON.parse(notificationData);
    } catch (error) {
      this.logger.error(
        `Error getting notification from queue ${queueKey}:`,
        error,
      );
      return null;
    }
  }

  /**
   * Bildirimi işler
   * @param notification İşlenecek bildirim
   */
  private async processNotification(
    notification: QueuedNotification,
  ): Promise<void> {
    try {
      this.logger.debug(
        `Processing notification: ${notification.id} (${notification.type})`,
      );

      // İşleme kuyruğuna ekle (duplicate processing'i önlemek için)
      await this.cacheService.set(
        `${this.PROCESSING_KEY}:${notification.id}`,
        'processing',
        300, // 5 dakika TTL
      );

      // Farklı kanallara bildirim gönder
      const promises: Promise<void>[] = [];

      if (notification.channels.websocket) {
        promises.push(this.sendWebSocketNotification(notification));
      }

      if (notification.channels.email) {
        promises.push(this.sendEmailNotification(notification));
      }

      if (notification.channels.sms) {
        promises.push(this.sendSmsNotification(notification));
      }

      // Tüm kanalları paralel olarak işle
      await Promise.allSettled(promises);

      // İşleme kuyruğundan kaldır
      await this.cacheService.del(`${this.PROCESSING_KEY}:${notification.id}`);

      this.logger.debug(
        `Successfully processed notification: ${notification.id}`,
      );
    } catch (error) {
      this.logger.error(
        `Error processing notification ${notification.id}:`,
        error,
      );
      await this.handleNotificationError(notification, error);
    }
  }

  /**
   * WebSocket bildirimi gönderir
   * @param notification Bildirim
   */
  private async sendWebSocketNotification(
    notification: QueuedNotification,
  ): Promise<void> {
    try {
      // Event emitter kullanarak gateway'e bildirim gönder
      const eventData = {
        userId: notification.userId,
        role: notification.role,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        data: notification.data,
        appointmentId: notification.appointmentId,
        priority: notification.priority,
        timestamp: notification.timestamp,
      };

      // Event type'a göre farklı event'ler emit et
      switch (notification.type) {
        case 'appointment_created':
          this.eventEmitter.emit('appointment.created', eventData);
          break;
        case 'appointment_confirmed':
          this.eventEmitter.emit('appointment.confirmed', eventData);
          break;
        case 'appointment_cancelled':
          this.eventEmitter.emit('appointment.cancelled', eventData);
          break;
        case 'appointment_rescheduled':
          this.eventEmitter.emit('appointment.rescheduled', eventData);
          break;
        case 'payment_received':
          this.eventEmitter.emit('payment.received', eventData);
          break;
        case 'system_maintenance':
          this.eventEmitter.emit('system.maintenance', eventData);
          break;
        default:
          // Generic notification event
          this.eventEmitter.emit('notification.generic', eventData);
          break;
      }

      this.logger.debug(
        `WebSocket notification sent via event: ${notification.type}`,
      );
    } catch (error) {
      this.logger.error('Error sending WebSocket notification:', error);
      throw error;
    }
  }

  /**
   * Email bildirimi gönderir
   * @param notification Bildirim
   */
  private async sendEmailNotification(
    notification: QueuedNotification,
  ): Promise<void> {
    try {
      if (notification.userId) {
        await this.emailService.sendNotificationEmail(
          notification.userId,
          notification.title,
          notification.message,
          notification.data,
        );
      }
    } catch (error) {
      this.logger.error('Error sending email notification:', error);
      throw error;
    }
  }

  /**
   * SMS bildirimi gönderir
   * @param notification Bildirim
   */
  private async sendSmsNotification(
    notification: QueuedNotification,
  ): Promise<void> {
    try {
      if (notification.userId) {
        await this.smsService.sendNotificationSms(
          notification.userId,
          notification.message,
        );
      }
    } catch (error) {
      this.logger.error('Error sending SMS notification:', error);
      throw error;
    }
  }

  /**
   * Bildirim hatasını işler ve retry mekanizması
   * @param notification Hatalı bildirim
   * @param error Hata
   */
  private async handleNotificationError(
    notification: QueuedNotification,
    error: any,
  ): Promise<void> {
    try {
      const retryCount = (notification.retryCount || 0) + 1;
      const maxRetries = notification.maxRetries || this.MAX_RETRIES;

      if (retryCount <= maxRetries) {
        // Retry için kuyruğa geri ekle
        const retryNotification: QueuedNotification = {
          ...notification,
          retryCount,
        };

        // Exponential backoff ile retry
        const delay = this.RETRY_DELAY * Math.pow(2, retryCount - 1);

        setTimeout(() => {
          void (async () => {
            const queueKey = this.getQueueKeyByPriority(notification.priority);
            await this.cacheService.lpush(
              queueKey,
              JSON.stringify(retryNotification),
            );
            this.logger.warn(
              `Retrying notification ${notification.id} (attempt ${retryCount}/${maxRetries})`,
            );
          })();
        }, delay);
      } else {
        // Max retry'a ulaştı, dead letter queue'ya ekle
        await this.addToDeadLetterQueue(notification, error);
        this.logger.error(
          `Notification ${notification.id} failed after ${maxRetries} retries`,
        );
      }

      // İşleme kuyruğundan kaldır
      await this.cacheService.del(`${this.PROCESSING_KEY}:${notification.id}`);
    } catch (retryError) {
      this.logger.error('Error handling notification retry:', retryError);
    }
  }

  /**
   * Dead letter queue'ya ekler
   * @param notification Başarısız bildirim
   * @param error Hata
   */
  private async addToDeadLetterQueue(
    notification: QueuedNotification,
    error: any,
  ): Promise<void> {
    try {
      const deadLetterData = {
        notification,
        error: error.message || error,
        failedAt: new Date(),
      };

      await this.cacheService.lpush(
        'notification_dead_letter_queue',
        JSON.stringify(deadLetterData),
      );
    } catch (dlqError) {
      this.logger.error('Error adding to dead letter queue:', dlqError);
    }
  }

  /**
   * Kuyruk işlemeyi durdurur
   */
  stopQueueProcessing(): void {
    this.isProcessing = false;
    this.logger.log('Stopped notification queue processing');
  }

  /**
   * Kuyruk istatistiklerini döner
   */
  async getQueueStats(): Promise<any> {
    try {
      const stats = {
        urgent: await this.cacheService.llen(`${this.QUEUE_KEY}:urgent`),
        high: await this.cacheService.llen(`${this.QUEUE_KEY}:high`),
        medium: await this.cacheService.llen(`${this.QUEUE_KEY}:medium`),
        low: await this.cacheService.llen(`${this.QUEUE_KEY}:low`),
        deadLetter: await this.cacheService.llen(
          'notification_dead_letter_queue',
        ),
      };

      return stats;
    } catch (error) {
      this.logger.error('Error getting queue stats:', error);
      return null;
    }
  }

  /**
   * Belirtilen süre kadar bekler
   * @param ms Milisaniye
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
