import { Injectable, Logger } from '@nestjs/common';

/**
 * SMS gönderim interface'i
 */
export interface SmsMessage {
  to: string;
  message: string;
  templateId?: string;
  variables?: Record<string, string>;
}

/**
 * SMS gönderim sonucu interface'i
 */
export interface SmsResult {
  success: boolean;
  messageId?: string;
  error?: string;
  cost?: number;
}

/**
 * SMS Provider - SMS gönderim işlemlerini yönetir
 * Gerçek SMS servisi entegrasyonu için hazırlanmış mock implementasyon
 */
@Injectable()
export class SmsProvider {
  private readonly logger = new Logger(SmsProvider.name);
  private readonly isEnabled: boolean;
  private readonly apiKey: string;
  private readonly sender: string;

  constructor() {
    // Environment değişkenlerinden konfigürasyon al
    this.isEnabled = process.env.SMS_ENABLED === 'true';
    this.apiKey = process.env.SMS_API_KEY || '';
    this.sender = process.env.SMS_SENDER || 'BeautySalon';
  }

  /**
   * SMS gönderir
   */
  async sendSms(smsData: SmsMessage): Promise<SmsResult> {
    try {
      if (!this.isEnabled) {
        this.logger.warn('SMS service is disabled');
        return {
          success: false,
          error: 'SMS service is disabled',
        };
      }

      // Telefon numarası validasyonu
      if (!this.isValidPhoneNumber(smsData.to)) {
        return {
          success: false,
          error: 'Invalid phone number format',
        };
      }

      // Mock SMS gönderimi (gerçek entegrasyon için değiştirilecek)
      const result = await this.mockSmsService(smsData);

      this.logger.log(
        `SMS sent to ${smsData.to}: ${result.success ? 'Success' : 'Failed'}`,
      );

      return result;
    } catch (error) {
      this.logger.error(`SMS sending failed: ${error.message}`);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Randevu onay SMS'i gönderir
   */
  async sendAppointmentConfirmationSms(
    phoneNumber: string,
    customerName: string,
    appointmentDate: Date,
    serviceName: string,
    trackingNumber: string,
  ): Promise<SmsResult> {
    const message = `Merhaba ${customerName}, ${serviceName} randevunuz onaylandı. Tarih: ${appointmentDate.toLocaleDateString('tr-TR')} ${appointmentDate.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}. Takip No: ${trackingNumber}`;

    return this.sendSms({
      to: phoneNumber,
      message,
      templateId: 'appointment_confirmation',
      variables: {
        customerName,
        serviceName,
        appointmentDate: appointmentDate.toLocaleString('tr-TR'),
        trackingNumber,
      },
    });
  }

  /**
   * Randevu hatırlatma SMS'i gönderir
   */
  async sendAppointmentReminderSms(
    phoneNumber: string,
    customerName: string,
    appointmentDate: Date,
    serviceName: string,
  ): Promise<SmsResult> {
    const message = `Merhaba ${customerName}, ${serviceName} randevunuz yarın saat ${appointmentDate.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}'de. Salon adresimiz: [Adres]`;

    return this.sendSms({
      to: phoneNumber,
      message,
      templateId: 'appointment_reminder',
      variables: {
        customerName,
        serviceName,
        appointmentTime: appointmentDate.toLocaleTimeString('tr-TR', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      },
    });
  }

  /**
   * Randevu iptal SMS'i gönderir
   */
  async sendAppointmentCancellationSms(
    phoneNumber: string,
    customerName: string,
    trackingNumber: string,
  ): Promise<SmsResult> {
    const message = `Merhaba ${customerName}, ${trackingNumber} takip numaralı randevunuz iptal edilmiştir. Yeni randevu için bizi arayabilirsiniz.`;

    return this.sendSms({
      to: phoneNumber,
      message,
      templateId: 'appointment_cancellation',
      variables: {
        customerName,
        trackingNumber,
      },
    });
  }

  /**
   * Telefon numarası format kontrolü
   */
  private isValidPhoneNumber(phoneNumber: string): boolean {
    // Türkiye telefon numarası formatı: +90XXXXXXXXXX veya 05XXXXXXXXX
    const phoneRegex = /^(\+90|0)?5\d{9}$/;
    return phoneRegex.test(phoneNumber.replace(/\s/g, ''));
  }

  /**
   * Mock SMS servisi (gerçek entegrasyon için değiştirilecek)
   * Örnek: Twilio, Nexmo, Turkcell BIP, Vodafone SMS API
   */
  private async mockSmsService(
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    smsData: SmsMessage,
  ): Promise<SmsResult> {
    // Simülasyon için kısa bekleme
    await new Promise((resolve) => setTimeout(resolve, 100));

    // Mock başarı/başarısızlık (gerçek ortamda API çağrısı yapılacak)
    const isSuccess = Math.random() > 0.1; // %90 başarı oranı

    if (isSuccess) {
      return {
        success: true,
        messageId: `sms_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        cost: 0.05, // Mock maliyet
      };
    } else {
      return {
        success: false,
        error: 'Mock SMS service error',
      };
    }
  }

  /**
   * Gerçek SMS API entegrasyonu örneği (Twilio)
   * Bu method gerçek entegrasyon için kullanılabilir
   */
  private async sendViaTwilio(smsData: SmsMessage): Promise<SmsResult> {
    try {
      // Twilio client'ı burada initialize edilecek
      // const client = twilio(accountSid, authToken);

      // const message = await client.messages.create({
      //   body: smsData.message,
      //   from: this.sender,
      //   to: smsData.to,
      // });

      // return {
      //   success: true,
      //   messageId: message.sid,
      // };

      // Şimdilik mock döndür
      return this.mockSmsService(smsData);
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * SMS servis durumunu kontrol eder
   */
  getServiceStatus() {
    return {
      enabled: this.isEnabled,
      configured: !!this.apiKey,
      sender: this.sender,
    };
  }
}
