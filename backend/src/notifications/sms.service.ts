import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';

/**
 * SMS bildirim servisi
 * SMS gönderimi ve template yönetimi
 */
@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {}

  /**
   * Kullanıcıya bildirim SMS'i gönderir
   * @param userId Kullanıcı ID'si
   * @param message SMS mesajı
   */
  async sendNotificationSms(userId: number, message: string): Promise<void> {
    try {
      // Kullanıcı bilgilerini al
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          phone: true,
          firstName: true,
          lastName: true,
        },
      });

      if (!user || !user.phone) {
        this.logger.warn(`User ${userId} not found or has no phone number`);
        return;
      }

      // Telefon numarasını formatla
      const formattedPhone = this.formatPhoneNumber(user.phone);
      if (!formattedPhone) {
        this.logger.warn(
          `Invalid phone number for user ${userId}: ${user.phone}`,
        );
        return;
      }

      // SMS mesajını hazırla
      const smsMessage = this.prepareSmsMessage(message, user);

      // SMS gönder
      await this.sendSms(formattedPhone, smsMessage);

      this.logger.log(
        `SMS sent to ${formattedPhone}: ${message.substring(0, 50)}...`,
      );
    } catch (error) {
      this.logger.error(`Error sending SMS to user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Randevu onay SMS'i gönderir
   * @param appointment Randevu bilgileri
   */
  async sendAppointmentConfirmationSms(appointment: any): Promise<void> {
    if (!appointment.user?.phone) {
      return;
    }

    const message = this.getAppointmentConfirmationMessage(appointment);
    const formattedPhone = this.formatPhoneNumber(appointment.user.phone);

    if (formattedPhone) {
      await this.sendSms(formattedPhone, message);
    }
  }

  /**
   * Randevu hatırlatma SMS'i gönderir
   * @param appointment Randevu bilgileri
   */
  async sendAppointmentReminderSms(appointment: any): Promise<void> {
    if (!appointment.user?.phone) {
      return;
    }

    const message = this.getAppointmentReminderMessage(appointment);
    const formattedPhone = this.formatPhoneNumber(appointment.user.phone);

    if (formattedPhone) {
      await this.sendSms(formattedPhone, message);
    }
  }

  /**
   * Randevu iptal SMS'i gönderir
   * @param appointment Randevu bilgileri
   * @param reason İptal nedeni
   */
  async sendAppointmentCancellationSms(
    appointment: any,
    reason?: string,
  ): Promise<void> {
    if (!appointment.user?.phone) {
      return;
    }

    const message = this.getAppointmentCancellationMessage(appointment, reason);
    const formattedPhone = this.formatPhoneNumber(appointment.user.phone);

    if (formattedPhone) {
      await this.sendSms(formattedPhone, message);
    }
  }

  /**
   * Takip numarası SMS'i gönderir
   * @param appointment Randevu bilgileri
   */
  async sendTrackingNumberSms(appointment: any): Promise<void> {
    if (!appointment.user?.phone) {
      return;
    }

    const message = `Beauty Salon: Randevunuz oluşturuldu. Takip numarası: ${appointment.trackingNumber}. Bu numarayla randevunuzu takip edebilirsiniz.`;
    const formattedPhone = this.formatPhoneNumber(appointment.user.phone);

    if (formattedPhone) {
      await this.sendSms(formattedPhone, message);
    }
  }

  /**
   * SMS mesajını hazırlar
   * @param message Orijinal mesaj
   * @param user Kullanıcı bilgileri
   * @returns Hazırlanmış SMS mesajı
   */
  private prepareSmsMessage(
    message: string,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    user: any,
  ): string {
    // SMS karakter limitini kontrol et (160 karakter)
    const prefix = 'Beauty Salon: ';
    const maxLength = 160 - prefix.length;

    let smsMessage = message;
    if (smsMessage.length > maxLength) {
      smsMessage = smsMessage.substring(0, maxLength - 3) + '...';
    }

    return prefix + smsMessage;
  }

  /**
   * Randevu onay mesajı
   * @param appointment Randevu bilgileri
   * @returns SMS mesajı
   */
  private getAppointmentConfirmationMessage(appointment: any): string {
    const date = new Date(appointment.appointmentDate).toLocaleString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    return `Beauty Salon: Randevunuz onaylandı! ${appointment.service.name} - ${date}. Takip: ${appointment.trackingNumber}`;
  }

  /**
   * Randevu hatırlatma mesajı
   * @param appointment Randevu bilgileri
   * @returns SMS mesajı
   */
  private getAppointmentReminderMessage(appointment: any): string {
    const date = new Date(appointment.appointmentDate).toLocaleString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });

    return `Beauty Salon: Randevu hatırlatması! Yarın ${date}'da ${appointment.service.name} randevunuz var. Takip: ${appointment.trackingNumber}`;
  }

  /**
   * Randevu iptal mesajı
   * @param appointment Randevu bilgileri
   * @param reason İptal nedeni
   * @returns SMS mesajı
   */
  private getAppointmentCancellationMessage(
    appointment: any,
    reason?: string,
  ): string {
    let message = `Beauty Salon: Randevunuz iptal edildi. Takip: ${appointment.trackingNumber}`;

    if (reason && message.length + reason.length + 10 < 160) {
      message += `. Neden: ${reason}`;
    }

    message += '. Yeni randevu için arayın.';

    return message;
  }

  /**
   * Telefon numarasını formatlar
   * @param phone Ham telefon numarası
   * @returns Formatlanmış telefon numarası veya null
   */
  private formatPhoneNumber(phone: string): string | null {
    if (!phone) {
      return null;
    }

    // Sadece rakamları al
    const cleaned = phone.replace(/\D/g, '');

    // Türkiye telefon numarası kontrolü
    if (cleaned.length === 10 && cleaned.startsWith('5')) {
      // 5xxxxxxxxx formatı -> +905xxxxxxxxx
      return `+90${cleaned}`;
    } else if (cleaned.length === 11 && cleaned.startsWith('05')) {
      // 05xxxxxxxxx formatı -> +905xxxxxxxxx
      return `+90${cleaned.substring(1)}`;
    } else if (cleaned.length === 13 && cleaned.startsWith('905')) {
      // 905xxxxxxxxx formatı -> +905xxxxxxxxx
      return `+${cleaned}`;
    } else if (cleaned.length === 14 && cleaned.startsWith('9005')) {
      // 9005xxxxxxxxx formatı -> +905xxxxxxxxx
      return `+${cleaned.substring(2)}`;
    }

    // Geçersiz format
    return null;
  }

  /**
   * SMS gönderir (mock implementation)
   * @param to Alıcı telefon numarası
   * @param message SMS mesajı
   */
  private async sendSms(to: string, message: string): Promise<void> {
    try {
      // Gerçek SMS servisi entegrasyonu burada yapılacak
      // Örnek: Twilio, AWS SNS, Netgsm, İletimerkezi vb.

      this.logger.log(`[MOCK] SMS sent to: ${to}`);
      this.logger.log(`[MOCK] Message: ${message}`);

      // Simulated delay
      await new Promise((resolve) => setTimeout(resolve, 200));

      // Gerçek implementasyon örneği (Twilio):
      /*
      const accountSid = this.configService.get('TWILIO_ACCOUNT_SID');
      const authToken = this.configService.get('TWILIO_AUTH_TOKEN');
      const fromNumber = this.configService.get('TWILIO_PHONE_NUMBER');
      
      const client = require('twilio')(accountSid, authToken);
      
      await client.messages.create({
        body: message,
        from: fromNumber,
        to: to,
      });
      */

      // Gerçek implementasyon örneği (Netgsm):
      /*
      const username = this.configService.get('NETGSM_USERNAME');
      const password = this.configService.get('NETGSM_PASSWORD');
      const header = this.configService.get('NETGSM_HEADER');
      
      const params = new URLSearchParams({
        usercode: username,
        password: password,
        gsmno: to.replace('+90', ''),
        message: message,
        msgheader: header,
      });
      
      const response = await fetch('https://api.netgsm.com.tr/sms/send/get', {
        method: 'POST',
        body: params,
      });
      
      const result = await response.text();
      if (!result.startsWith('00')) {
        throw new Error(`SMS send failed: ${result}`);
      }
      */
    } catch (error) {
      this.logger.error(`Error sending SMS to ${to}:`, error);
      throw error;
    }
  }

  /**
   * SMS gönderim durumunu kontrol eder
   * @param messageId Mesaj ID'si
   * @returns Gönderim durumu
   */
  checkSmsStatus(messageId: string): Promise<string> {
    try {
      // Gerçek SMS servisi status check implementasyonu
      this.logger.debug(`[MOCK] Checking SMS status for: ${messageId}`);

      // Mock response
      return Promise.resolve('delivered');
    } catch (error) {
      this.logger.error(`Error checking SMS status for ${messageId}:`, error);
      return Promise.resolve('unknown');
    }
  }

  /**
   * SMS gönderim istatistiklerini döner
   * @param startDate Başlangıç tarihi
   * @param endDate Bitiş tarihi
   * @returns İstatistikler
   */
  getSmsStats(startDate: Date, endDate: Date): Promise<Record<string, number>> {
    try {
      // Gerçek SMS servisi stats implementasyonu
      this.logger.debug(
        `[MOCK] Getting SMS stats from ${startDate.toISOString()} to ${endDate.toISOString()}`,
      );

      // Mock stats
      return Promise.resolve({
        sent: 150,
        delivered: 145,
        failed: 5,
        pending: 0,
      });
    } catch (error) {
      this.logger.error('Error getting SMS stats:', error);
      return Promise.resolve({
        sent: 0,
        delivered: 0,
        failed: 0,
        pending: 0,
      });
    }
  }
}
