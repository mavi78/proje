import { Injectable, Logger } from '@nestjs/common';

/**
 * Email gönderim interface'i
 */
export interface EmailMessage {
  to: string | string[];
  subject: string;
  text?: string;
  html?: string;
  templateId?: string;
  variables?: Record<string, any>;
  attachments?: EmailAttachment[];
}

/**
 * Email eki interface'i
 */
export interface EmailAttachment {
  filename: string;
  content: Buffer | string;
  contentType?: string;
}

/**
 * Email gönderim sonucu interface'i
 */
export interface EmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
  rejectedRecipients?: string[];
}

/**
 * Email Provider - Email gönderim işlemlerini yönetir
 * Gerçek email servisi entegrasyonu için hazırlanmış mock implementasyon
 */
@Injectable()
export class EmailProvider {
  private readonly logger = new Logger(EmailProvider.name);
  private readonly isEnabled: boolean;
  private readonly smtpConfig: any;
  private readonly fromEmail: string;
  private readonly fromName: string;

  constructor() {
    // Environment değişkenlerinden konfigürasyon al
    this.isEnabled = process.env.EMAIL_ENABLED === 'true';
    this.fromEmail = process.env.EMAIL_FROM || 'noreply@beautysalon.com';
    this.fromName = process.env.EMAIL_FROM_NAME || 'Beauty Salon';

    this.smtpConfig = {
      host: process.env.SMTP_HOST || 'localhost',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER || '',
        pass: process.env.SMTP_PASS || '',
      },
    };
  }

  /**
   * Email gönderir
   */
  async sendEmail(emailData: EmailMessage): Promise<EmailResult> {
    try {
      if (!this.isEnabled) {
        this.logger.warn('Email service is disabled');
        return {
          success: false,
          error: 'Email service is disabled',
        };
      }

      // Email adresi validasyonu
      const recipients = Array.isArray(emailData.to)
        ? emailData.to
        : [emailData.to];
      const invalidEmails = recipients.filter(
        (email) => !this.isValidEmail(email),
      );

      if (invalidEmails.length > 0) {
        return {
          success: false,
          error: `Invalid email addresses: ${invalidEmails.join(', ')}`,
        };
      }

      // Mock email gönderimi (gerçek entegrasyon için değiştirilecek)
      const result = await this.mockEmailService(emailData);

      this.logger.log(
        `Email sent to ${recipients.join(', ')}: ${result.success ? 'Success' : 'Failed'}`,
      );

      return result;
    } catch (error) {
      this.logger.error(`Email sending failed: ${error.message}`);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Randevu onay email'i gönderir
   */
  async sendAppointmentConfirmationEmail(
    email: string,
    customerName: string,
    appointmentDate: Date,
    serviceName: string,
    trackingNumber: string,
    staffName?: string,
  ): Promise<EmailResult> {
    const subject = 'Randevunuz Onaylandı - Beauty Salon';

    const html = this.generateAppointmentConfirmationHtml({
      customerName,
      appointmentDate,
      serviceName,
      trackingNumber,
      staffName,
    });

    const text = `Merhaba ${customerName},

${serviceName} randevunuz onaylanmıştır.

Randevu Detayları:
- Hizmet: ${serviceName}
- Tarih: ${appointmentDate.toLocaleDateString('tr-TR')}
- Saat: ${appointmentDate.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
- Takip Numarası: ${trackingNumber}
${staffName ? `- Uzman: ${staffName}` : ''}

Randevunuzu iptal etmek veya değiştirmek için takip numaranızı kullanabilirsiniz.

Teşekkürler,
Beauty Salon Ekibi`;

    return this.sendEmail({
      to: email,
      subject,
      text,
      html,
      templateId: 'appointment_confirmation',
      variables: {
        customerName,
        serviceName,
        appointmentDate: appointmentDate.toLocaleString('tr-TR'),
        trackingNumber,
        staffName,
      },
    });
  }

  /**
   * Randevu hatırlatma email'i gönderir
   */
  async sendAppointmentReminderEmail(
    email: string,
    customerName: string,
    appointmentDate: Date,
    serviceName: string,
    trackingNumber: string,
  ): Promise<EmailResult> {
    const subject = 'Randevu Hatırlatması - Beauty Salon';

    const html = this.generateAppointmentReminderHtml({
      customerName,
      appointmentDate,
      serviceName,
      trackingNumber,
    });

    const text = `Merhaba ${customerName},

${serviceName} randevunuz yarın saat ${appointmentDate.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}'de.

Randevu Detayları:
- Hizmet: ${serviceName}
- Tarih: ${appointmentDate.toLocaleDateString('tr-TR')}
- Saat: ${appointmentDate.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
- Takip Numarası: ${trackingNumber}

Salon Adresimiz: [Salon Adresi]
Telefon: [Salon Telefonu]

Görüşmek üzere,
Beauty Salon Ekibi`;

    return this.sendEmail({
      to: email,
      subject,
      text,
      html,
      templateId: 'appointment_reminder',
      variables: {
        customerName,
        serviceName,
        appointmentDate: appointmentDate.toLocaleString('tr-TR'),
        trackingNumber,
      },
    });
  }

  /**
   * Randevu iptal email'i gönderir
   */
  async sendAppointmentCancellationEmail(
    email: string,
    customerName: string,
    trackingNumber: string,
    reason?: string,
  ): Promise<EmailResult> {
    const subject = 'Randevunuz İptal Edildi - Beauty Salon';

    const html = this.generateAppointmentCancellationHtml({
      customerName,
      trackingNumber,
      reason,
    });

    const text = `Merhaba ${customerName},

${trackingNumber} takip numaralı randevunuz iptal edilmiştir.

${reason ? `İptal Nedeni: ${reason}` : ''}

Yeni randevu oluşturmak için web sitemizi ziyaret edebilir veya bizi arayabilirsiniz.

Teşekkürler,
Beauty Salon Ekibi`;

    return this.sendEmail({
      to: email,
      subject,
      text,
      html,
      templateId: 'appointment_cancellation',
      variables: {
        customerName,
        trackingNumber,
        reason,
      },
    });
  }

  /**
   * Hoş geldin email'i gönderir
   */
  async sendWelcomeEmail(
    email: string,
    customerName: string,
  ): Promise<EmailResult> {
    const subject = 'Hoş Geldiniz - Beauty Salon';

    const html = this.generateWelcomeHtml({ customerName });

    const text = `Merhaba ${customerName},

Beauty Salon ailesine hoş geldiniz!

Artık online randevu alabilir, randevularınızı takip edebilir ve özel kampanyalarımızdan haberdar olabilirsiniz.

Web sitemizi ziyaret ederek hizmetlerimizi inceleyebilir ve randevu oluşturabilirsiniz.

Güzelliğiniz bizim işimiz!

Beauty Salon Ekibi`;

    return this.sendEmail({
      to: email,
      subject,
      text,
      html,
      templateId: 'welcome',
      variables: { customerName },
    });
  }

  /**
   * Email adresi format kontrolü
   */
  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Mock email servisi (gerçek entegrasyon için değiştirilecek)
   */
  private async mockEmailService(
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    emailData: EmailMessage,
  ): Promise<EmailResult> {
    // Simülasyon için kısa bekleme
    await new Promise((resolve) => setTimeout(resolve, 200));

    // Mock başarı/başarısızlık (gerçek ortamda SMTP/API çağrısı yapılacak)
    const isSuccess = Math.random() > 0.05; // %95 başarı oranı

    if (isSuccess) {
      return {
        success: true,
        messageId: `email_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      };
    } else {
      return {
        success: false,
        error: 'Mock email service error',
      };
    }
  }

  /**
   * Randevu onay HTML template'i oluşturur
   */
  private generateAppointmentConfirmationHtml(data: any): string {
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <title>Randevunuz Onaylandı</title>
        <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; text-align: center; }
            .content { padding: 20px; background: #f9f9f9; }
            .appointment-details { background: white; padding: 15px; border-radius: 5px; margin: 15px 0; }
            .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>Randevunuz Onaylandı!</h1>
            </div>
            <div class="content">
                <p>Merhaba <strong>${data.customerName}</strong>,</p>
                <p>Randevunuz başarıyla onaylanmıştır. Detaylar aşağıdadır:</p>
                
                <div class="appointment-details">
                    <h3>Randevu Detayları</h3>
                    <p><strong>Hizmet:</strong> ${data.serviceName}</p>
                    <p><strong>Tarih:</strong> ${data.appointmentDate.toLocaleDateString('tr-TR')}</p>
                    <p><strong>Saat:</strong> ${data.appointmentDate.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</p>
                    <p><strong>Takip Numarası:</strong> ${data.trackingNumber}</p>
                    ${data.staffName ? `<p><strong>Uzman:</strong> ${data.staffName}</p>` : ''}
                </div>
                
                <p>Randevunuzu iptal etmek veya değiştirmek için takip numaranızı kullanabilirsiniz.</p>
                <p>Görüşmek üzere!</p>
            </div>
            <div class="footer">
                <p>Beauty Salon - Güzelliğiniz bizim işimiz!</p>
            </div>
        </div>
    </body>
    </html>`;
  }

  /**
   * Randevu hatırlatma HTML template'i oluşturur
   */
  private generateAppointmentReminderHtml(data: any): string {
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <title>Randevu Hatırlatması</title>
        <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); color: white; padding: 20px; text-align: center; }
            .content { padding: 20px; background: #f9f9f9; }
            .reminder-box { background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 15px 0; }
            .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>Randevu Hatırlatması</h1>
            </div>
            <div class="content">
                <p>Merhaba <strong>${data.customerName}</strong>,</p>
                
                <div class="reminder-box">
                    <h3>🕐 Randevunuz Yarın!</h3>
                    <p><strong>Hizmet:</strong> ${data.serviceName}</p>
                    <p><strong>Tarih:</strong> ${data.appointmentDate.toLocaleDateString('tr-TR')}</p>
                    <p><strong>Saat:</strong> ${data.appointmentDate.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</p>
                    <p><strong>Takip Numarası:</strong> ${data.trackingNumber}</p>
                </div>
                
                <p><strong>Salon Bilgileri:</strong></p>
                <p>Adres: [Salon Adresi]<br>
                Telefon: [Salon Telefonu]</p>
                
                <p>Sizi görmek için sabırsızlanıyoruz!</p>
            </div>
            <div class="footer">
                <p>Beauty Salon - Güzelliğiniz bizim işimiz!</p>
            </div>
        </div>
    </body>
    </html>`;
  }

  /**
   * Randevu iptal HTML template'i oluşturur
   */
  private generateAppointmentCancellationHtml(data: any): string {
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <title>Randevu İptal Edildi</title>
        <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%); color: #333; padding: 20px; text-align: center; }
            .content { padding: 20px; background: #f9f9f9; }
            .cancellation-box { background: #f8d7da; border: 1px solid #f5c6cb; padding: 15px; border-radius: 5px; margin: 15px 0; }
            .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>Randevu İptal Edildi</h1>
            </div>
            <div class="content">
                <p>Merhaba <strong>${data.customerName}</strong>,</p>
                
                <div class="cancellation-box">
                    <h3>Randevunuz İptal Edilmiştir</h3>
                    <p><strong>Takip Numarası:</strong> ${data.trackingNumber}</p>
                    ${data.reason ? `<p><strong>İptal Nedeni:</strong> ${data.reason}</p>` : ''}
                </div>
                
                <p>Yeni randevu oluşturmak için web sitemizi ziyaret edebilir veya bizi arayabilirsiniz.</p>
                <p>Anlayışınız için teşekkür ederiz.</p>
            </div>
            <div class="footer">
                <p>Beauty Salon - Güzelliğiniz bizim işimiz!</p>
            </div>
        </div>
    </body>
    </html>`;
  }

  /**
   * Hoş geldin HTML template'i oluşturur
   */
  private generateWelcomeHtml(data: any): string {
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <title>Hoş Geldiniz</title>
        <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; text-align: center; }
            .content { padding: 20px; background: #f9f9f9; }
            .welcome-box { background: #d4edda; border: 1px solid #c3e6cb; padding: 15px; border-radius: 5px; margin: 15px 0; }
            .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>Hoş Geldiniz!</h1>
            </div>
            <div class="content">
                <div class="welcome-box">
                    <h3>🎉 Beauty Salon Ailesine Hoş Geldiniz!</h3>
                    <p>Merhaba <strong>${data.customerName}</strong>,</p>
                </div>
                
                <p>Artık aşağıdaki hizmetlerden yararlanabilirsiniz:</p>
                <ul>
                    <li>Online randevu alma</li>
                    <li>Randevu takibi</li>
                    <li>Özel kampanya bildirimleri</li>
                    <li>Hizmet geçmişi görüntüleme</li>
                </ul>
                
                <p>Web sitemizi ziyaret ederek hizmetlerimizi inceleyebilir ve ilk randevunuzu oluşturabilirsiniz.</p>
                <p><strong>Güzelliğiniz bizim işimiz!</strong></p>
            </div>
            <div class="footer">
                <p>Beauty Salon - Güzelliğiniz bizim işimiz!</p>
            </div>
        </div>
    </body>
    </html>`;
  }

  /**
   * Email servis durumunu kontrol eder
   */
  getServiceStatus() {
    return {
      enabled: this.isEnabled,
      configured: !!this.smtpConfig.auth.user,
      fromEmail: this.fromEmail,
      fromName: this.fromName,
    };
  }
}
