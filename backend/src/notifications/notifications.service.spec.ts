import { Test, TestingModule } from '@nestjs/testing';
import {
  NotificationsService,
  NotificationType,
} from './notifications.service';
import { NotificationsGateway } from './notifications.gateway';
import { PrismaService } from '../prisma/prisma.service';
import { AppointmentStatus, UserRole } from '@prisma/client';

/**
 * Mock NotificationsGateway for testing
 */
const mockNotificationsGateway = {
  sendToUser: jest.fn(),
  sendToRole: jest.fn(),
  broadcast: jest.fn(),
  sendAppointmentNotification: jest.fn(),
};

/**
 * Mock PrismaService for testing
 */
const mockPrismaService = {
  appointment: {
    findUnique: jest.fn(),
  },
};

describe('NotificationsService', () => {
  let service: NotificationsService;
  let notificationsGateway: NotificationsGateway;
  let prismaService: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationsService,
        {
          provide: NotificationsGateway,
          useValue: mockNotificationsGateway,
        },
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<NotificationsService>(NotificationsService);
    notificationsGateway =
      module.get<NotificationsGateway>(NotificationsGateway);
    prismaService = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('sendRealTimeNotification', () => {
    it('should send notification to specific user', async () => {
      const notificationData = {
        type: NotificationType.APPOINTMENT_CONFIRMED,
        title: 'Test Notification',
        message: 'Test message',
        userId: 1,
      };

      await service.sendRealTimeNotification(notificationData);

      expect(mockNotificationsGateway.sendToUser).toHaveBeenCalledWith(
        1,
        NotificationType.APPOINTMENT_CONFIRMED,
        expect.objectContaining({
          type: NotificationType.APPOINTMENT_CONFIRMED,
          title: 'Test Notification',
          message: 'Test message',
          timestamp: expect.any(String),
        }),
      );
    });

    it('should send notification to admin and staff when no userId provided', async () => {
      const notificationData = {
        type: NotificationType.APPOINTMENT_CREATED,
        title: 'New Appointment',
        message: 'New appointment created',
      };

      await service.sendRealTimeNotification(notificationData);

      expect(mockNotificationsGateway.sendToRole).toHaveBeenCalledWith(
        UserRole.ADMIN,
        NotificationType.APPOINTMENT_CREATED,
        expect.any(Object),
      );
      expect(mockNotificationsGateway.sendToRole).toHaveBeenCalledWith(
        UserRole.STAFF,
        NotificationType.APPOINTMENT_CREATED,
        expect.any(Object),
      );
    });
  });

  describe('sendAppointmentNotification', () => {
    const mockAppointment = {
      id: 1,
      trackingNumber: 'TRK123',
      status: AppointmentStatus.CONFIRMED,
      appointmentDate: new Date('2024-01-15T10:00:00Z'),
      userId: 1,
      user: {
        firstName: 'John',
        lastName: 'Doe',
      },
      service: {
        name: 'Haircut',
      },
      staff: {
        user: {
          firstName: 'Jane',
          lastName: 'Smith',
        },
      },
    };

    it('should send appointment notification successfully', async () => {
      mockPrismaService.appointment.findUnique.mockResolvedValue(
        mockAppointment,
      );

      await service.sendAppointmentNotification(
        1,
        NotificationType.APPOINTMENT_CONFIRMED,
      );

      expect(mockPrismaService.appointment.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        include: {
          user: true,
          service: true,
          staff: { include: { user: true } },
        },
      });

      expect(
        mockNotificationsGateway.sendAppointmentNotification,
      ).toHaveBeenCalledWith(
        1,
        NotificationType.APPOINTMENT_CONFIRMED,
        expect.objectContaining({
          title: expect.any(String),
          message: expect.any(String),
          appointment: expect.objectContaining({
            id: 1,
            trackingNumber: 'TRK123',
            status: AppointmentStatus.CONFIRMED,
          }),
        }),
      );
    });

    it('should throw error when appointment not found', async () => {
      mockPrismaService.appointment.findUnique.mockResolvedValue(null);

      await expect(
        service.sendAppointmentNotification(
          999,
          NotificationType.APPOINTMENT_CONFIRMED,
        ),
      ).rejects.toThrow('Appointment not found: 999');
    });
  });

  describe('queueNotification', () => {
    it('should queue notification with delay', async () => {
      const notificationData = {
        type: NotificationType.APPOINTMENT_REMINDER,
        title: 'Reminder',
        message: 'Appointment reminder',
      };

      const notificationId = await service.queueNotification(
        notificationData,
        60,
      );

      expect(notificationId).toMatch(/^notif_\d+_[a-z0-9]+$/);
      expect((service as any).notificationQueue.size).toBe(1);
    });

    it('should queue notification without delay', async () => {
      const notificationData = {
        type: NotificationType.SYSTEM_ANNOUNCEMENT,
        title: 'Announcement',
        message: 'System announcement',
      };

      const notificationId = await service.queueNotification(notificationData);

      expect(notificationId).toMatch(/^notif_\d+_[a-z0-9]+$/);
      expect((service as any).notificationQueue.size).toBe(1);
    });
  });

  describe('sendAppointmentReminder', () => {
    const mockAppointment = {
      id: 1,
      userId: 1,
      status: AppointmentStatus.CONFIRMED,
      appointmentDate: new Date('2024-01-15T10:00:00Z'),
      user: {
        firstName: 'John',
        lastName: 'Doe',
      },
      service: {
        name: 'Haircut',
      },
      trackingNumber: 'TRK123',
    };

    it('should send appointment reminder for confirmed appointment', async () => {
      mockPrismaService.appointment.findUnique.mockResolvedValue(
        mockAppointment,
      );

      await service.sendAppointmentReminder(1);

      expect(mockPrismaService.appointment.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        include: {
          user: true,
          service: true,
        },
      });
    });

    it('should not send reminder for non-confirmed appointment', async () => {
      const pendingAppointment = {
        ...mockAppointment,
        status: AppointmentStatus.PENDING,
      };
      mockPrismaService.appointment.findUnique.mockResolvedValue(
        pendingAppointment,
      );

      await service.sendAppointmentReminder(1);

      // Should not call sendRealTimeNotification
      expect(mockNotificationsGateway.sendToUser).not.toHaveBeenCalled();
    });

    it('should not send reminder for non-existent appointment', async () => {
      mockPrismaService.appointment.findUnique.mockResolvedValue(null);

      await service.sendAppointmentReminder(999);

      // Should not call sendRealTimeNotification
      expect(mockNotificationsGateway.sendToUser).not.toHaveBeenCalled();
    });
  });

  describe('sendSystemAnnouncement', () => {
    it('should send announcement to specific role', async () => {
      await service.sendSystemAnnouncement(
        'System Maintenance',
        'System will be down for maintenance',
        UserRole.ADMIN,
      );

      expect(mockNotificationsGateway.sendToRole).toHaveBeenCalledWith(
        UserRole.ADMIN,
        NotificationType.SYSTEM_ANNOUNCEMENT,
        expect.objectContaining({
          title: 'System Maintenance',
          message: 'System will be down for maintenance',
        }),
      );
    });

    it('should broadcast announcement to all users when no role specified', async () => {
      await service.sendSystemAnnouncement(
        'General Announcement',
        'General message for all users',
      );

      expect(mockNotificationsGateway.broadcast).toHaveBeenCalledWith(
        NotificationType.SYSTEM_ANNOUNCEMENT,
        expect.objectContaining({
          title: 'General Announcement',
          message: 'General message for all users',
        }),
      );
    });
  });

  describe('getConnectionStats', () => {
    it('should return connection statistics', () => {
      // Mock gateway method
      mockNotificationsGateway.getConnectedUsersCount = jest
        .fn()
        .mockReturnValue(5);

      const stats = service.getConnectionStats();

      expect(stats).toEqual({
        connectedUsers: 5,
        queuedNotifications: 0, // Initially empty
        timestamp: expect.any(String),
      });
    });
  });

  describe('notification queue processing', () => {
    beforeEach(() => {
      // Clear any existing intervals
      if ((service as any).queueProcessor) {
        clearInterval((service as any).queueProcessor);
      }
    });

    it('should process queued notifications when time comes', async () => {
      const notificationData = {
        type: NotificationType.APPOINTMENT_REMINDER,
        title: 'Test',
        message: 'Test message',
      };

      // Queue a notification with past scheduled time
      const pastTime = new Date(Date.now() - 1000);
      const queuedNotification = {
        id: 'test-id',
        data: notificationData,
        retryCount: 0,
        scheduledAt: pastTime,
        createdAt: new Date(),
      };

      (service as any).notificationQueue.set('test-id', queuedNotification);

      // Process the queue
      await (service as any).processNotificationQueue();

      // Should have processed and removed the notification
      expect((service as any).notificationQueue.size).toBe(0);
    });

    it('should retry failed notifications', async () => {
      const notificationData = {
        type: NotificationType.APPOINTMENT_REMINDER,
        title: 'Test',
        message: 'Test message',
      };

      // Mock sendRealTimeNotification to fail
      jest
        .spyOn(service, 'sendRealTimeNotification')
        .mockRejectedValue(new Error('Test error'));

      const pastTime = new Date(Date.now() - 1000);
      const queuedNotification = {
        id: 'test-id',
        data: notificationData,
        retryCount: 0,
        scheduledAt: pastTime,
        createdAt: new Date(),
      };

      (service as any).notificationQueue.set('test-id', queuedNotification);

      await (service as any).processNotificationQueue();

      // Should still be in queue with incremented retry count
      const updatedNotification = (service as any).notificationQueue.get(
        'test-id',
      );
      expect(updatedNotification.retryCount).toBe(1);
    });
  });
});
