import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import {
  NotificationService,
  NotificationType,
  NotificationPriority,
} from './notification.service';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from './email.service';
import { SmsService } from './sms.service';
import { NotificationQueueService } from './notification-queue.service';
import { NotificationPreferencesService } from './notification-preferences.service';

describe('NotificationService', () => {
  let service: NotificationService;
  let prismaService: PrismaService;
  let emailService: EmailService;
  let smsService: SmsService;
  let queueService: NotificationQueueService;
  let preferencesService: NotificationPreferencesService;
  let jwtService: JwtService;

  const mockUser = {
    id: 1,
    email: 'test@example.com',
    firstName: 'Test',
    lastName: 'User',
    role: 'CUSTOMER',
    phone: '+905551234567',
  };

  const mockAppointment = {
    id: 1,
    userId: 1,
    trackingNumber: 'TRK123456',
    appointmentDate: new Date('2024-01-15T10:00:00Z'),
    service: {
      name: 'Saç Kesimi',
      duration: 60,
      price: 100,
    },
    user: mockUser,
    staff: {
      user: {
        firstName: 'Staff',
        lastName: 'Member',
      },
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationService,
        {
          provide: PrismaService,
          useValue: {
            user: {
              findUnique: jest.fn(),
            },
          },
        },
        {
          provide: EmailService,
          useValue: {
            sendNotificationEmail: jest.fn(),
          },
        },
        {
          provide: SmsService,
          useValue: {
            sendNotificationSms: jest.fn(),
          },
        },
        {
          provide: NotificationQueueService,
          useValue: {
            addToQueue: jest.fn(),
          },
        },
        {
          provide: NotificationPreferencesService,
          useValue: {
            getUserChannels: jest.fn(),
            updatePreferences: jest.fn(),
          },
        },
        {
          provide: JwtService,
          useValue: {
            verifyAsync: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<NotificationService>(NotificationService);
    prismaService = module.get<PrismaService>(PrismaService);
    emailService = module.get<EmailService>(EmailService);
    smsService = module.get<SmsService>(SmsService);
    queueService = module.get<NotificationQueueService>(
      NotificationQueueService,
    );
    preferencesService = module.get<NotificationPreferencesService>(
      NotificationPreferencesService,
    );
    jwtService = module.get<JwtService>(JwtService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('validateUserToken', () => {
    it('should validate token and return user data', async () => {
      const token = 'Bearer valid-token';
      const payload = { sub: 1 };

      jest.spyOn(jwtService, 'verifyAsync').mockResolvedValue(payload);
      jest.spyOn(prismaService.user, 'findUnique').mockResolvedValue(mockUser);

      const result = await service.validateUserToken(token);

      expect(jwtService.verifyAsync).toHaveBeenCalledWith('valid-token');
      expect(prismaService.user.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          phone: true,
        },
      });
      expect(result).toEqual(mockUser);
    });

    it('should return null for invalid token', async () => {
      const token = 'Bearer invalid-token';

      jest
        .spyOn(jwtService, 'verifyAsync')
        .mockRejectedValue(new Error('Invalid token'));

      const result = await service.validateUserToken(token);

      expect(result).toBeNull();
    });

    it('should return null if user not found', async () => {
      const token = 'Bearer valid-token';
      const payload = { sub: 999 };

      jest.spyOn(jwtService, 'verifyAsync').mockResolvedValue(payload);
      jest.spyOn(prismaService.user, 'findUnique').mockResolvedValue(null);

      const result = await service.validateUserToken(token);

      expect(result).toBeNull();
    });
  });

  describe('sendNotification', () => {
    it('should send notification with user preferences', async () => {
      const notificationData = {
        userId: 1,
        type: NotificationType.APPOINTMENT_CREATED,
        title: 'Test Notification',
        message: 'Test message',
        priority: NotificationPriority.HIGH,
      };

      const channels = {
        websocket: true,
        email: true,
        sms: false,
      };

      jest
        .spyOn(preferencesService, 'getUserChannels')
        .mockResolvedValue(channels);
      jest.spyOn(queueService, 'addToQueue').mockResolvedValue();

      await service.sendNotification(notificationData);

      expect(preferencesService.getUserChannels).toHaveBeenCalledWith(
        1,
        NotificationType.APPOINTMENT_CREATED,
      );
      expect(queueService.addToQueue).toHaveBeenCalledWith({
        ...notificationData,
        channels,
        timestamp: expect.any(Date),
      });
    });

    it('should use default channels when no userId provided', async () => {
      const notificationData = {
        role: 'ADMIN' as any,
        type: NotificationType.SYSTEM_MAINTENANCE,
        title: 'System Maintenance',
        message: 'System will be down for maintenance',
        priority: NotificationPriority.MEDIUM,
      };

      jest.spyOn(queueService, 'addToQueue').mockResolvedValue();

      await service.sendNotification(notificationData);

      expect(preferencesService.getUserChannels).not.toHaveBeenCalled();
      expect(queueService.addToQueue).toHaveBeenCalledWith({
        ...notificationData,
        channels: {
          websocket: true,
          email: true,
          sms: true,
        },
        timestamp: expect.any(Date),
      });
    });
  });

  describe('sendAppointmentCreatedNotification', () => {
    it('should send notification to customer and staff', async () => {
      jest.spyOn(service, 'sendNotification').mockResolvedValue();

      await service.sendAppointmentCreatedNotification(mockAppointment);

      expect(service.sendNotification).toHaveBeenCalledTimes(3); // Customer, Admin, Staff

      // Customer notification
      expect(service.sendNotification).toHaveBeenCalledWith({
        userId: 1,
        type: NotificationType.APPOINTMENT_CREATED,
        title: 'Randevu Oluşturuldu',
        message: expect.stringContaining(
          'Saç Kesimi hizmeti için randevunuz oluşturuldu',
        ),
        data: expect.objectContaining({
          appointmentId: 1,
          trackingNumber: 'TRK123456',
        }),
        appointmentId: 1,
        priority: NotificationPriority.HIGH,
      });
    });

    it('should handle appointment without user', async () => {
      const appointmentWithoutUser = {
        ...mockAppointment,
        userId: null,
        user: null,
      };

      jest.spyOn(service, 'sendNotification').mockResolvedValue();

      await service.sendAppointmentCreatedNotification(appointmentWithoutUser);

      expect(service.sendNotification).toHaveBeenCalledTimes(2); // Only Admin and Staff
    });
  });

  describe('sendAppointmentConfirmedNotification', () => {
    it('should send confirmation notification to customer', async () => {
      jest.spyOn(service, 'sendNotification').mockResolvedValue();

      await service.sendAppointmentConfirmedNotification(mockAppointment);

      expect(service.sendNotification).toHaveBeenCalledWith({
        userId: 1,
        type: NotificationType.APPOINTMENT_CONFIRMED,
        title: 'Randevu Onaylandı',
        message: expect.stringContaining(
          'Saç Kesimi hizmeti için randevunuz onaylandı',
        ),
        data: expect.objectContaining({
          appointmentId: 1,
          trackingNumber: 'TRK123456',
        }),
        appointmentId: 1,
        priority: NotificationPriority.HIGH,
      });
    });

    it('should not send notification if no userId', async () => {
      const appointmentWithoutUser = {
        ...mockAppointment,
        userId: null,
      };

      jest.spyOn(service, 'sendNotification').mockResolvedValue();

      await service.sendAppointmentConfirmedNotification(
        appointmentWithoutUser,
      );

      expect(service.sendNotification).not.toHaveBeenCalled();
    });
  });

  describe('sendAppointmentCancelledNotification', () => {
    it('should send cancellation notification with reason', async () => {
      const reason = 'Staff unavailable';
      jest.spyOn(service, 'sendNotification').mockResolvedValue();

      await service.sendAppointmentCancelledNotification(
        mockAppointment,
        reason,
      );

      expect(service.sendNotification).toHaveBeenCalledWith({
        userId: 1,
        type: NotificationType.APPOINTMENT_CANCELLED,
        title: 'Randevu İptal Edildi',
        message: expect.stringContaining(reason),
        data: expect.objectContaining({
          reason,
        }),
        appointmentId: 1,
        priority: NotificationPriority.HIGH,
      });
    });

    it('should send cancellation notification without reason', async () => {
      jest.spyOn(service, 'sendNotification').mockResolvedValue();

      await service.sendAppointmentCancelledNotification(mockAppointment);

      expect(service.sendNotification).toHaveBeenCalledWith({
        userId: 1,
        type: NotificationType.APPOINTMENT_CANCELLED,
        title: 'Randevu İptal Edildi',
        message: expect.not.stringContaining('Neden:'),
        data: expect.objectContaining({
          reason: undefined,
        }),
        appointmentId: 1,
        priority: NotificationPriority.HIGH,
      });
    });
  });

  describe('sendAppointmentRescheduledNotification', () => {
    it('should send rescheduled notification', async () => {
      const oldDate = new Date('2024-01-14T10:00:00Z');
      jest.spyOn(service, 'sendNotification').mockResolvedValue();

      await service.sendAppointmentRescheduledNotification(
        mockAppointment,
        oldDate,
      );

      expect(service.sendNotification).toHaveBeenCalledWith({
        userId: 1,
        type: NotificationType.APPOINTMENT_RESCHEDULED,
        title: 'Randevu Yeniden Planlandı',
        message: expect.stringContaining('yeniden planlandı'),
        data: expect.objectContaining({
          oldDate,
          newDate: mockAppointment.appointmentDate,
        }),
        appointmentId: 1,
        priority: NotificationPriority.HIGH,
      });
    });
  });

  describe('sendPaymentReceivedNotification', () => {
    it('should send payment notification', async () => {
      const payment = {
        id: 1,
        amount: 100,
        transactionId: 'TXN123456',
        appointmentId: 1,
        appointment: mockAppointment,
      };

      jest.spyOn(service, 'sendNotification').mockResolvedValue();

      await service.sendPaymentReceivedNotification(payment);

      expect(service.sendNotification).toHaveBeenCalledWith({
        userId: 1,
        type: NotificationType.PAYMENT_RECEIVED,
        title: 'Ödeme Alındı',
        message: expect.stringContaining('100 TL tutarındaki ödemeniz alındı'),
        data: expect.objectContaining({
          paymentId: 1,
          amount: 100,
          transactionId: 'TXN123456',
        }),
        priority: NotificationPriority.MEDIUM,
      });
    });
  });

  describe('sendMaintenanceNotification', () => {
    it('should send maintenance notification to all roles', async () => {
      const message = 'System will be down for maintenance';
      const scheduledTime = new Date('2024-01-20T02:00:00Z');

      jest.spyOn(service, 'sendNotification').mockResolvedValue();

      await service.sendMaintenanceNotification(message, scheduledTime);

      expect(service.sendNotification).toHaveBeenCalledTimes(3); // Customer, Staff, Admin

      expect(service.sendNotification).toHaveBeenCalledWith({
        role: 'CUSTOMER',
        type: NotificationType.SYSTEM_MAINTENANCE,
        title: 'Sistem Bakımı',
        message,
        data: { scheduledTime },
        priority: NotificationPriority.MEDIUM,
      });
    });
  });

  describe('updateUserPreferences', () => {
    it('should update user preferences', async () => {
      const preferences = {
        emailEnabled: false,
        smsEnabled: true,
      };

      jest.spyOn(preferencesService, 'updatePreferences').mockResolvedValue();

      await service.updateUserPreferences(1, preferences);

      expect(preferencesService.updatePreferences).toHaveBeenCalledWith(
        1,
        preferences,
      );
    });
  });
});
