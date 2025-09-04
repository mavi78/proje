import { Test, TestingModule } from '@nestjs/testing';
import { ModificationService } from './modification.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationService } from '../notifications/notification.service';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { AppointmentStatus } from '@prisma/client';
import { NotFoundException } from '@nestjs/common';

/**
 * ModificationService test suite
 * Randevu değişiklik işlemlerinin test edilmesi
 */
describe('ModificationService', () => {
  let service: ModificationService;
  let prismaService: PrismaService;
  let notificationService: NotificationService;
  let cacheManager: any;

  // Mock data
  const mockAppointment = {
    id: 1,
    userId: 1,
    serviceId: 1,
    staffId: 1,
    appointmentDate: new Date('2024-12-25T14:30:00.000Z'),
    status: AppointmentStatus.CONFIRMED,
    trackingNumber: 'BS202412251234',
    notes: 'Test randevu',
    createdAt: new Date(),
    updatedAt: new Date(),
    service: {
      id: 1,
      name: 'Saç Kesimi',
      duration: 60,
      price: 100,
    },
    staff: {
      id: 1,
      userId: 2,
      user: {
        id: 2,
        firstName: 'Ahmet',
        lastName: 'Yılmaz',
      },
    },
    user: {
      id: 1,
      firstName: 'Ayşe',
      lastName: 'Demir',
      email: 'ayse@example.com',
    },
  };

  const mockCacheManager = {
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
  };

  const mockPrismaService = {
    appointment: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    staff: {
      findUnique: jest.fn(),
    },
    workingHours: {
      findFirst: jest.fn(),
    },
    modificationHistory: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const mockNotificationService = {
    sendAppointmentRescheduledNotification: jest.fn(),
    sendAppointmentCancelledNotification: jest.fn(),
    sendStaffReassignedNotification: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ModificationService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: NotificationService,
          useValue: mockNotificationService,
        },
        {
          provide: CACHE_MANAGER,
          useValue: mockCacheManager,
        },
      ],
    }).compile();

    service = module.get<ModificationService>(ModificationService);
    prismaService = module.get<PrismaService>(PrismaService);
    notificationService = module.get<NotificationService>(NotificationService);
    cacheManager = module.get(CACHE_MANAGER);

    // Reset all mocks
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('rescheduleAppointment', () => {
    it('randevu başarıyla yeniden planlanmalı', async () => {
      // Arrange
      const appointmentId = 1;
      const rescheduleDto = {
        newDate: '2024-12-26T15:00:00.000Z',
        reason: 'Müşteri talebi',
        notifyCustomer: true,
      };
      const modifierId = 1;

      mockPrismaService.appointment.findUnique.mockResolvedValue(
        mockAppointment,
      );
      mockPrismaService.appointment.findMany = jest.fn().mockResolvedValue([]);
      mockPrismaService.workingHours.findFirst.mockResolvedValue({
        startTime: '09:00',
        endTime: '18:00',
      });
      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        return callback({
          appointment: {
            update: jest.fn().mockResolvedValue({
              ...mockAppointment,
              appointmentDate: new Date(rescheduleDto.newDate),
            }),
          },
          modificationHistory: {
            create: jest.fn(),
          },
        });
      });
      mockNotificationService.sendAppointmentRescheduledNotification.mockResolvedValue(
        true,
      );

      // Act
      const result = await service.rescheduleAppointment(
        appointmentId,
        rescheduleDto,
        modifierId,
      );

      // Assert
      expect(result.success).toBe(true);
      expect(result.message).toBe('Randevu başarıyla yeniden planlandı');
      expect(result.appointmentId).toBe(appointmentId);
      expect(result.notificationSent).toBe(true);
      expect(mockPrismaService.appointment.findUnique).toHaveBeenCalledWith({
        where: { id: appointmentId },
        include: {
          service: true,
          staff: { include: { user: true } },
          user: true,
        },
      });
    });

    it('randevu bulunamadığında hata fırlatmalı', async () => {
      // Arrange
      const appointmentId = 999;
      const rescheduleDto = {
        newDate: '2024-12-26T15:00:00.000Z',
      };
      const modifierId = 1;

      mockPrismaService.appointment.findUnique.mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.rescheduleAppointment(appointmentId, rescheduleDto, modifierId),
      ).rejects.toThrow(NotFoundException);
    });

    it('iptal edilmiş randevu yeniden planlanamaz', async () => {
      // Arrange
      const appointmentId = 1;
      const rescheduleDto = {
        newDate: '2024-12-26T15:00:00.000Z',
      };
      const modifierId = 1;

      const cancelledAppointment = {
        ...mockAppointment,
        status: AppointmentStatus.CANCELLED,
      };

      mockPrismaService.appointment.findUnique.mockResolvedValue(
        cancelledAppointment,
      );

      // Act
      const result = await service.rescheduleAppointment(
        appointmentId,
        rescheduleDto,
        modifierId,
      );

      // Assert
      expect(result.success).toBe(false);
      expect(result.message).toBe('İptal edilmiş randevu yeniden planlanamaz');
    });

    it('çalışma saatleri dışında randevu planlanamaz', async () => {
      // Arrange
      const appointmentId = 1;
      const rescheduleDto = {
        newDate: '2024-12-26T20:00:00.000Z', // Çalışma saatleri dışında
      };
      const modifierId = 1;

      mockPrismaService.appointment.findUnique.mockResolvedValue(
        mockAppointment,
      );
      mockPrismaService.appointment.findMany = jest.fn().mockResolvedValue([]);
      mockPrismaService.workingHours.findFirst.mockResolvedValue({
        startTime: '09:00',
        endTime: '18:00',
      });

      // Act
      const result = await service.rescheduleAppointment(
        appointmentId,
        rescheduleDto,
        modifierId,
      );

      // Assert
      expect(result.success).toBe(false);
      expect(result.message).toBe('Seçilen saat çalışma saatleri dışında');
    });
  });

  describe('cancelAppointment', () => {
    it('randevu başarıyla iptal edilmeli', async () => {
      // Arrange
      const appointmentId = 1;
      const cancellationDto = {
        reason: 'Müşteri talebi',
        notifyCustomer: true,
      };
      const modifierId = 1;

      mockPrismaService.appointment.findUnique.mockResolvedValue(
        mockAppointment,
      );
      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        return callback({
          appointment: {
            update: jest.fn().mockResolvedValue({
              ...mockAppointment,
              status: AppointmentStatus.CANCELLED,
            }),
          },
          modificationHistory: {
            create: jest.fn(),
          },
        });
      });
      mockNotificationService.sendAppointmentCancelledNotification.mockResolvedValue(
        true,
      );

      // Act
      const result = await service.cancelAppointment(
        appointmentId,
        cancellationDto,
        modifierId,
      );

      // Assert
      expect(result.success).toBe(true);
      expect(result.message).toBe('Randevu başarıyla iptal edildi');
      expect(result.notificationSent).toBe(true);
    });

    it('zaten iptal edilmiş randevu tekrar iptal edilemez', async () => {
      // Arrange
      const appointmentId = 1;
      const cancellationDto = {
        reason: 'Test',
      };
      const modifierId = 1;

      const cancelledAppointment = {
        ...mockAppointment,
        status: AppointmentStatus.CANCELLED,
      };

      mockPrismaService.appointment.findUnique.mockResolvedValue(
        cancelledAppointment,
      );

      // Act
      const result = await service.cancelAppointment(
        appointmentId,
        cancellationDto,
        modifierId,
      );

      // Assert
      expect(result.success).toBe(false);
      expect(result.message).toBe('Randevu zaten iptal edilmiş');
    });
  });

  describe('reassignStaff', () => {
    it('çalışan başarıyla değiştirilmeli', async () => {
      // Arrange
      const appointmentId = 1;
      const reassignmentDto = {
        newStaffId: 2,
        reason: 'Çalışan müsaitlik durumu',
        notifyCustomer: true,
      };
      const modifierId = 1;

      const newStaff = {
        id: 2,
        userId: 3,
        isActive: true,
        user: {
          id: 3,
          firstName: 'Mehmet',
          lastName: 'Kaya',
        },
      };

      mockPrismaService.appointment.findUnique.mockResolvedValue(
        mockAppointment,
      );
      mockPrismaService.staff.findUnique.mockResolvedValue(newStaff);
      mockPrismaService.appointment.findMany = jest.fn().mockResolvedValue([]);
      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        return callback({
          appointment: {
            update: jest.fn().mockResolvedValue({
              ...mockAppointment,
              staffId: reassignmentDto.newStaffId,
            }),
          },
          modificationHistory: {
            create: jest.fn(),
          },
        });
      });
      mockNotificationService.sendStaffReassignedNotification.mockResolvedValue(
        true,
      );

      // Act
      const result = await service.reassignStaff(
        appointmentId,
        reassignmentDto,
        modifierId,
      );

      // Assert
      expect(result.success).toBe(true);
      expect(result.message).toBe('Çalışan başarıyla değiştirildi');
      expect(result.notificationSent).toBe(true);
    });

    it('aynı çalışan atanmaya çalışıldığında hata vermeli', async () => {
      // Arrange
      const appointmentId = 1;
      const reassignmentDto = {
        newStaffId: 1, // Aynı çalışan
      };
      const modifierId = 1;

      mockPrismaService.appointment.findUnique.mockResolvedValue(
        mockAppointment,
      );

      // Act
      const result = await service.reassignStaff(
        appointmentId,
        reassignmentDto,
        modifierId,
      );

      // Assert
      expect(result.success).toBe(false);
      expect(result.message).toBe('Randevu zaten bu çalışana atanmış');
    });
  });

  describe('getModificationHistory', () => {
    it('değişiklik geçmişini başarıyla getirmeli', async () => {
      // Arrange
      const appointmentId = 1;
      const mockHistory = [
        {
          id: 1,
          appointmentId: 1,
          fieldName: 'appointmentDate',
          oldValue: '2024-12-25T14:30:00.000Z',
          newValue: '2024-12-26T15:00:00.000Z',
          modifierId: 1,
          reason: 'Müşteri talebi',
          createdAt: new Date(),
          appointment: mockAppointment,
          modifier: {
            id: 1,
            firstName: 'Admin',
            lastName: 'User',
            role: 'ADMIN',
          },
        },
      ];

      mockCacheManager.get.mockResolvedValue(null);
      mockPrismaService.modificationHistory.findMany.mockResolvedValue(
        mockHistory,
      );

      // Act
      const result = await service.getModificationHistory(appointmentId);

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0].appointmentId).toBe(appointmentId);
      expect(result[0].fieldName).toBe('appointmentDate');
      expect(result[0].modifierName).toBe('Admin User');
    });

    it("cache'den veri getirmeli", async () => {
      // Arrange
      const appointmentId = 1;
      const cachedData = [
        {
          id: 1,
          appointmentId: 1,
          fieldName: 'status',
          oldValue: 'PENDING',
          newValue: 'CONFIRMED',
          modifiedBy: 1,
          modifierName: 'Admin User',
          reason: 'Onay',
          createdAt: new Date(),
        },
      ];

      mockCacheManager.get.mockResolvedValue(cachedData);

      // Act
      const result = await service.getModificationHistory(appointmentId);

      // Assert
      expect(result).toEqual(cachedData);
      expect(
        mockPrismaService.modificationHistory.findMany,
      ).not.toHaveBeenCalled();
    });
  });
});
