import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  UseGuards,
  Request,
  HttpStatus,
  HttpException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import {
  NotificationsService,
  NotificationType,
} from './notifications.service';
import { NotificationPreferencesService } from './notification-preferences.service';
import type { UpdateNotificationPreferencesDto } from './notification-preferences.service';
import { SmsProvider } from './providers/sms.provider';
import { EmailProvider } from './providers/email.provider';
import { ApiVersion } from '../common/decorators/api-version.decorator';

/**
 * Sistem duyurusu DTO'su
 */
class SystemAnnouncementDto {
  title: string;
  message: string;
  targetRole?: UserRole;
}

/**
 * Test bildirimi DTO'su
 */
class TestNotificationDto {
  type: NotificationType;
  title: string;
  message: string;
  userId?: number;
}

/**
 * Bildirimler Controller
 * Gerçek zamanlı bildirim sistemi ve tercihlerini yönetir
 */
@ApiTags('notifications')
@ApiBearerAuth()
@Controller({ path: 'notifications', version: '1' })
@ApiVersion('1')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(
    private notificationsService: NotificationsService,
    private preferencesService: NotificationPreferencesService,
    private smsProvider: SmsProvider,
    private emailProvider: EmailProvider,
  ) {}

  /**
   * Bağlantı istatistiklerini getirir
   */
  @Get('stats')
  @ApiOperation({ summary: 'Get connection statistics' })
  @ApiResponse({
    status: 200,
    description: 'Connection statistics retrieved successfully',
  })
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @UseGuards(RolesGuard)
  getConnectionStats() {
    return {
      success: true,
      data: this.notificationsService.getConnectionStats(),
    };
  }

  /**
   * Kullanıcının bildirim tercihlerini getirir
   */
  @Get('preferences')
  @ApiOperation({ summary: 'Get user notification preferences' })
  @ApiResponse({
    status: 200,
    description: 'Preferences retrieved successfully',
  })
  async getUserPreferences(@Request() req) {
    try {
      const preferences = await this.preferencesService.getUserPreferences(
        req.user.sub,
      );

      return {
        success: true,
        data: preferences,
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          message: 'Failed to get notification preferences',
          error: error.message,
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Kullanıcının bildirim tercihlerini günceller
   */
  @Put('preferences')
  @ApiOperation({ summary: 'Update user notification preferences' })
  @ApiResponse({ status: 200, description: 'Preferences updated successfully' })
  async updateUserPreferences(
    @Request() req,
    @Body() updateDto: UpdateNotificationPreferencesDto,
  ) {
    try {
      const preferences = await this.preferencesService.updateUserPreferences(
        req.user.sub,
        updateDto,
      );

      return {
        success: true,
        message: 'Notification preferences updated successfully',
        data: preferences,
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          message: 'Failed to update notification preferences',
          error: error.message,
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Email bildirimlerinden çıkar (unsubscribe)
   */
  @Post('unsubscribe/email')
  @ApiOperation({ summary: 'Unsubscribe from email notifications' })
  @ApiResponse({
    status: 200,
    description: 'Unsubscribed from email notifications',
  })
  async unsubscribeFromEmails(@Request() req) {
    try {
      await this.preferencesService.unsubscribeFromEmails(req.user.sub);

      return {
        success: true,
        message: 'Successfully unsubscribed from email notifications',
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          message: 'Failed to unsubscribe from email notifications',
          error: error.message,
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * SMS bildirimlerinden çıkar
   */
  @Post('unsubscribe/sms')
  @ApiOperation({ summary: 'Unsubscribe from SMS notifications' })
  @ApiResponse({
    status: 200,
    description: 'Unsubscribed from SMS notifications',
  })
  async unsubscribeFromSms(@Request() req) {
    try {
      await this.preferencesService.unsubscribeFromSms(req.user.sub);

      return {
        success: true,
        message: 'Successfully unsubscribed from SMS notifications',
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          message: 'Failed to unsubscribe from SMS notifications',
          error: error.message,
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Sistem duyurusu gönderir (sadece admin)
   */
  @Post('announcement')
  @ApiOperation({ summary: 'Send system announcement' })
  @ApiResponse({ status: 201, description: 'Announcement sent successfully' })
  @Roles([UserRole.ADMIN])
  @UseGuards(RolesGuard)
  sendSystemAnnouncement(@Body() announcementDto: SystemAnnouncementDto) {
    try {
      this.notificationsService.sendSystemAnnouncement(
        announcementDto.title,
        announcementDto.message,
        announcementDto.targetRole,
      );

      return {
        success: true,
        message: 'System announcement sent successfully',
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          message: 'Failed to send system announcement',
          error: error.message,
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Test bildirimi gönderir (sadece admin)
   */
  @Post('test')
  @ApiOperation({ summary: 'Send test notification' })
  @ApiResponse({
    status: 201,
    description: 'Test notification sent successfully',
  })
  @Roles([UserRole.ADMIN])
  @UseGuards(RolesGuard)
  sendTestNotification(@Body() testDto: TestNotificationDto) {
    try {
      this.notificationsService.sendRealTimeNotification({
        type: testDto.type,
        title: testDto.title,
        message: testDto.message,
        userId: testDto.userId,
        metadata: {
          isTest: true,
          sentAt: new Date().toISOString(),
        },
      });

      return {
        success: true,
        message: 'Test notification sent successfully',
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          message: 'Failed to send test notification',
          error: error.message,
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Belirli randevu için hatırlatma gönderir (admin/staff)
   */
  @Post('reminder/:appointmentId')
  @ApiOperation({ summary: 'Send appointment reminder' })
  @ApiResponse({ status: 201, description: 'Reminder sent successfully' })
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @UseGuards(RolesGuard)
  async sendAppointmentReminder(@Param('appointmentId') appointmentId: string) {
    try {
      await this.notificationsService.sendAppointmentReminder(
        parseInt(appointmentId),
      );

      return {
        success: true,
        message: 'Appointment reminder sent successfully',
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          message: 'Failed to send appointment reminder',
          error: error.message,
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * SMS servis durumunu kontrol eder (admin)
   */
  @Get('services/sms/status')
  @ApiOperation({ summary: 'Get SMS service status' })
  @ApiResponse({ status: 200, description: 'SMS service status retrieved' })
  @Roles([UserRole.ADMIN])
  @UseGuards(RolesGuard)
  getSmsServiceStatus() {
    return {
      success: true,
      data: this.smsProvider.getServiceStatus(),
    };
  }

  /**
   * Email servis durumunu kontrol eder (admin)
   */
  @Get('services/email/status')
  @ApiOperation({ summary: 'Get email service status' })
  @ApiResponse({ status: 200, description: 'Email service status retrieved' })
  @Roles([UserRole.ADMIN])
  @UseGuards(RolesGuard)
  getEmailServiceStatus() {
    return {
      success: true,
      data: this.emailProvider.getServiceStatus(),
    };
  }

  /**
   * Test SMS gönderir (admin)
   */
  @Post('test/sms')
  @ApiOperation({ summary: 'Send test SMS' })
  @ApiResponse({ status: 201, description: 'Test SMS sent successfully' })
  @Roles([UserRole.ADMIN])
  @UseGuards(RolesGuard)
  async sendTestSms(@Body() body: { phoneNumber: string; message: string }) {
    try {
      const result = await this.smsProvider.sendSms({
        to: body.phoneNumber,
        message: body.message,
      });

      return {
        success: true,
        message: 'Test SMS processed',
        data: result,
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          message: 'Failed to send test SMS',
          error: error.message,
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Test email gönderir (admin)
   */
  @Post('test/email')
  @ApiOperation({ summary: 'Send test email' })
  @ApiResponse({ status: 201, description: 'Test email sent successfully' })
  @Roles([UserRole.ADMIN])
  @UseGuards(RolesGuard)
  async sendTestEmail(
    @Body() body: { email: string; subject: string; message: string },
  ) {
    try {
      const result = await this.emailProvider.sendEmail({
        to: body.email,
        subject: body.subject,
        text: body.message,
      });

      return {
        success: true,
        message: 'Test email processed',
        data: result,
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          message: 'Failed to send test email',
          error: error.message,
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
