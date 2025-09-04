import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';

export interface EmailTemplate {
  subject: string;
  html: string;
  text?: string;
}

/**
 * Email bildirim servisi
 * Email gönderimi ve template yönetimi
 */
@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {}

  /**
   * Kullanıcıya bildirim emaili gönderir
   * @param userId Kullanıcı ID'si
   * @param subject Email konusu
   * @param message Email mesajı
   * @param data Ek veri
   */
  async sendNotificationEmail(
    userId: number,
    subject: string,
    message: string,
    data?: any,
  ): Promise<void> {
    try {
      // Kullanıcı bilgilerini al
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          email: true,
          firstName: true,
          lastName: true,
        },
      });

      if (!user || !user.email) {
        this.logger.warn(`User ${userId} not found or has no email`);
        return;
      }

      // Email template'ini hazırla
      const template = this.prepareEmailTemplate(subject, message, user, data);

      // Email gönder (şimdilik mock implementation)
      await this.sendEmail(user.email, template);

      this.logger.log(`Email sent to ${user.email}: ${subject}`);
    } catch (error) {
      this.logger.error(`Error sending email to user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Randevu onay emaili gönderir
   * @param appointment Randevu bilgileri
   */
  async sendAppointmentConfirmationEmail(appointment: any): Promise<void> {
    if (!appointment.user?.email) {
      return;
    }

    const template = this.getAppointmentConfirmationTemplate(appointment);
    await this.sendEmail(appointment.user.email, template);
  }

  /**
   * Randevu hatırlatma emaili gönderir
   * @param appointment Randevu bilgileri
   */
  async sendAppointmentReminderEmail(appointment: any): Promise<void> {
    if (!appointment.user?.email) {
      return;
    }

    const template = this.getAppointmentReminderTemplate(appointment);
    await this.sendEmail(appointment.user.email, template);
  }

  /**
   * Randevu iptal emaili gönderir
   * @param appointment Randevu bilgileri
   * @param reason İptal nedeni
   */
  async sendAppointmentCancellationEmail(
    appointment: any,
    reason?: string,
  ): Promise<void> {
    if (!appointment.user?.email) {
      return;
    }

    const template = this.getAppointmentCancellationTemplate(
      appointment,
      reason,
    );
    await this.sendEmail(appointment.user.email, template);
  }

  /**
   * Email template'ini hazırlar
   * @param subject Konu
   * @param message Mesaj
   * @param user Kullanıcı bilgileri
   * @param data Ek veri
   * @returns Email template
   */
  private prepareEmailTemplate(
    subject: string,
    message: string,
    user: any,
    data?: any,
  ): EmailTemplate {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>${subject}</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #f8f9fa; padding: 20px; text-align: center; border-radius: 5px; }
          .content { padding: 20px 0; }
          .footer { background-color: #f8f9fa; padding: 15px; text-align: center; font-size: 12px; color: #666; border-radius: 5px; }
          .button { display: inline-block; padding: 10px 20px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Beauty Salon</h1>
          </div>
          <div class="content">
            <h2>Merhaba ${user.firstName} ${user.lastName},</h2>
            <p>${message}</p>
            ${data ? this.formatDataForEmail(data) : ''}
          </div>
          <div class="footer">
            <p>Bu email otomatik olarak gönderilmiştir. Lütfen yanıtlamayın.</p>
            <p>Beauty Salon Management System</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return {
      subject,
      html,
      text: message,
    };
  }

  /**
   * Randevu onay template'i
   * @param appointment Randevu bilgileri
   * @returns Email template
   */
  private getAppointmentConfirmationTemplate(appointment: any): EmailTemplate {
    const appointmentDate = new Date(
      appointment.appointmentDate,
    ).toLocaleString('tr-TR');

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Randevu Onaylandı</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #28a745; color: white; padding: 20px; text-align: center; border-radius: 5px; }
          .content { padding: 20px 0; }
          .appointment-details { background-color: #f8f9fa; padding: 15px; border-radius: 5px; margin: 15px 0; }
          .footer { background-color: #f8f9fa; padding: 15px; text-align: center; font-size: 12px; color: #666; border-radius: 5px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>✅ Randevunuz Onaylandı!</h1>
          </div>
          <div class="content">
            <h2>Merhaba ${appointment.user.firstName} ${appointment.user.lastName},</h2>
            <p>Randevunuz başarıyla onaylandı. Detaylar aşağıdadır:</p>
            
            <div class="appointment-details">
              <h3>Randevu Detayları</h3>
              <p><strong>Takip Numarası:</strong> ${appointment.trackingNumber}</p>
              <p><strong>Hizmet:</strong> ${appointment.service.name}</p>
              <p><strong>Tarih ve Saat:</strong> ${appointmentDate}</p>
              ${appointment.staff ? `<p><strong>Uzman:</strong> ${appointment.staff.user.firstName} ${appointment.staff.user.lastName}</p>` : ''}
              <p><strong>Süre:</strong> ${appointment.service.duration} dakika</p>
              <p><strong>Ücret:</strong> ${appointment.service.price} TL</p>
            </div>
            
            <p>Randevunuz için zamanında gelmemizi rica ederiz. Herhangi bir değişiklik için lütfen bizimle iletişime geçin.</p>
          </div>
          <div class="footer">
            <p>Bu email otomatik olarak gönderilmiştir.</p>
            <p>Beauty Salon Management System</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return {
      subject: 'Randevunuz Onaylandı - Beauty Salon',
      html,
      text: `Randevunuz onaylandı. Takip numarası: ${appointment.trackingNumber}, Tarih: ${appointmentDate}`,
    };
  }

  /**
   * Randevu hatırlatma template'i
   * @param appointment Randevu bilgileri
   * @returns Email template
   */
  private getAppointmentReminderTemplate(appointment: any): EmailTemplate {
    const appointmentDate = new Date(
      appointment.appointmentDate,
    ).toLocaleString('tr-TR');

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Randevu Hatırlatması</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #ffc107; color: #212529; padding: 20px; text-align: center; border-radius: 5px; }
          .content { padding: 20px 0; }
          .appointment-details { background-color: #fff3cd; padding: 15px; border-radius: 5px; margin: 15px 0; border-left: 4px solid #ffc107; }
          .footer { background-color: #f8f9fa; padding: 15px; text-align: center; font-size: 12px; color: #666; border-radius: 5px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>⏰ Randevu Hatırlatması</h1>
          </div>
          <div class="content">
            <h2>Merhaba ${appointment.user.firstName} ${appointment.user.lastName},</h2>
            <p>Yaklaşan randevunuzu hatırlatmak istiyoruz:</p>
            
            <div class="appointment-details">
              <h3>Randevu Detayları</h3>
              <p><strong>Takip Numarası:</strong> ${appointment.trackingNumber}</p>
              <p><strong>Hizmet:</strong> ${appointment.service.name}</p>
              <p><strong>Tarih ve Saat:</strong> ${appointmentDate}</p>
              ${appointment.staff ? `<p><strong>Uzman:</strong> ${appointment.staff.user.firstName} ${appointment.staff.user.lastName}</p>` : ''}
            </div>
            
            <p>Lütfen randevunuz için zamanında gelmeyi unutmayın. İyi günler dileriz!</p>
          </div>
          <div class="footer">
            <p>Bu email otomatik olarak gönderilmiştir.</p>
            <p>Beauty Salon Management System</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return {
      subject: 'Randevu Hatırlatması - Beauty Salon',
      html,
      text: `Randevu hatırlatması: ${appointment.service.name}, Tarih: ${appointmentDate}`,
    };
  }

  /**
   * Randevu iptal template'i
   * @param appointment Randevu bilgileri
   * @param reason İptal nedeni
   * @returns Email template
   */
  private getAppointmentCancellationTemplate(
    appointment: any,
    reason?: string,
  ): EmailTemplate {
    const appointmentDate = new Date(
      appointment.appointmentDate,
    ).toLocaleString('tr-TR');

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Randevu İptal Edildi</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #dc3545; color: white; padding: 20px; text-align: center; border-radius: 5px; }
          .content { padding: 20px 0; }
          .appointment-details { background-color: #f8d7da; padding: 15px; border-radius: 5px; margin: 15px 0; border-left: 4px solid #dc3545; }
          .footer { background-color: #f8f9fa; padding: 15px; text-align: center; font-size: 12px; color: #666; border-radius: 5px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>❌ Randevu İptal Edildi</h1>
          </div>
          <div class="content">
            <h2>Merhaba ${appointment.user.firstName} ${appointment.user.lastName},</h2>
            <p>Maalesef randevunuz iptal edilmiştir:</p>
            
            <div class="appointment-details">
              <h3>İptal Edilen Randevu</h3>
              <p><strong>Takip Numarası:</strong> ${appointment.trackingNumber}</p>
              <p><strong>Hizmet:</strong> ${appointment.service.name}</p>
              <p><strong>Tarih ve Saat:</strong> ${appointmentDate}</p>
              ${reason ? `<p><strong>İptal Nedeni:</strong> ${reason}</p>` : ''}
            </div>
            
            <p>Özür dileriz. Yeni bir randevu almak için lütfen bizimle iletişime geçin.</p>
          </div>
          <div class="footer">
            <p>Bu email otomatik olarak gönderilmiştir.</p>
            <p>Beauty Salon Management System</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return {
      subject: 'Randevu İptal Edildi - Beauty Salon',
      html,
      text: `Randevunuz iptal edildi. Takip numarası: ${appointment.trackingNumber}${reason ? `, Neden: ${reason}` : ''}`,
    };
  }

  /**
   * Veriyi email formatına çevirir
   * @param data Veri
   * @returns HTML formatında veri
   */
  private formatDataForEmail(data: Record<string, unknown>): string {
    if (!data || typeof data !== 'object') {
      return '';
    }

    let html =
      '<div style="background-color: #f8f9fa; padding: 15px; border-radius: 5px; margin: 15px 0;">';
    html += '<h3>Ek Bilgiler:</h3>';

    for (const [key, value] of Object.entries(data)) {
      if (value !== null && value !== undefined) {
        const formattedValue =
          typeof value === 'object' && value !== null
            ? JSON.stringify(value)
            : typeof value === 'string' ||
                typeof value === 'number' ||
                typeof value === 'boolean'
              ? String(value)
              : '[Object]';
        html += `<p><strong>${this.formatKey(key)}:</strong> ${formattedValue}</p>`;
      }
    }

    html += '</div>';
    return html;
  }

  /**
   * Key'i okunabilir formata çevirir
   * @param key Anahtar
   * @returns Formatlanmış anahtar
   */
  private formatKey(key: string): string {
    return key
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, (str) => str.toUpperCase())
      .trim();
  }

  /**
   * Email gönderir (mock implementation)
   * @param to Alıcı email
   * @param template Email template
   */
  private async sendEmail(to: string, template: EmailTemplate): Promise<void> {
    try {
      // Gerçek email servisi entegrasyonu burada yapılacak
      // Örnek: SendGrid, AWS SES, Nodemailer vb.

      this.logger.log(`[MOCK] Email sent to: ${to}`);
      this.logger.log(`[MOCK] Subject: ${template.subject}`);
      this.logger.debug(`[MOCK] Content: ${template.text}`);

      // Simulated delay
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Gerçek implementasyon örneği:
      /*
      const transporter = nodemailer.createTransporter({
        host: this.configService.get('SMTP_HOST'),
        port: this.configService.get('SMTP_PORT'),
        secure: false,
        auth: {
          user: this.configService.get('SMTP_USER'),
          pass: this.configService.get('SMTP_PASS'),
        },
      });

      await transporter.sendMail({
        from: this.configService.get('FROM_EMAIL'),
        to,
        subject: template.subject,
        text: template.text,
        html: template.html,
      });
      */
    } catch (error) {
      this.logger.error(`Error sending email to ${to}:`, error);
      throw error;
    }
  }
}
