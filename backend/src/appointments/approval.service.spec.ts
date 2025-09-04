import { Test, TestingModule } from '@nestjs/testing';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { ApprovalService } from './approval.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationService } from '../notifications/notification.service';
import { AvailabilityService } from './availability.service';
import { AppointmentStatus, UserRole } from '@prisma/client';
import { NotFoundException, BadRequestException } from '@nestjs/common';

/**
 * ApprovalService test suite
 * Context7 MCP server'dan öğrenilen modern NestJS test pattern'leri kullanır
 */
describe('ApprovalService', () => {
  let service: ApprovalService;
  let prismaService: PrismaService;
  let cacheManager: any;
  let notificationService: NotificationService;
  let availabilityService: AvailabilityService;

  // Mock data
  const mockAppointment = {
    id: 1,
    userId: 1,
    serviceId: 1,
    staffId: 1,
    appointmentDate: new Date('2024-01-15T10:00:00Z'),
    status: AppointmentStatus.PENDING,
    trackingNumber: 'BS202401151234',
    service: {
      id: 1,
      name: 'Saç Kesimi',
      duration: 60,
      price: 100,
    },
    staff: {
      id: 1,
      user: {
        id: 2,
        firstName: 'Ayşe',
        lastName: 'Yılmaz',
      },
    },
    user: {
      id: 1,
      firstName: 'Mehmet',
      lastName: 'Demir',
    },
  };

  const mockApprover = {
    id: 2,
    firstName: 'Ayşe',
    lastName: 'Yılmaz',
    role: UserRole.STAFF,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ApprovalService,
        {
          provide: PrismaService,
          useValue: {
            appointment: {
              findUnique: jest.fn(),
              update: jest.fn(),
              findMany: jest.fn(),
              count: jest.fn(),
            },
            user: {
              findUnique: jest.fn(),
            },
            approvalHistory: {
              create: jest.fn(),
              findMany: jest.fn(),
              groupBy: jest.fn(),
              count: jest.fn(),
            },
            $transaction: jest.fn(),
          },
        },
        {
          provide: CACHE_MANAGER,
          useValue: {
            get: jest.fn(),
            set: jest.fn(),
            del: jest.fn(),
          },
        },
        {
          provide: NotificationService,
          useValue: {
            sendAppointmentConfirmedNotification: jest.fn(),
            sendAppointmentCancelledNotification: jest.fn(),
          },
        },
        {
          provide: AvailabilityService,
          useValue: {
            detectConflicts: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<ApprovalService>(ApprovalService);
    prismaService = module.get<PrismaService>(PrismaService);
    cacheManager = module.get(CACHE_MANAGER);
    notificationService = module.get<NotificationService>(NotificationService);
    availabilityService = module.get<AvailabilityService>(AvailabilityService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('approveAppointment', () => {
    it('should successfully approve a pending appointment', async () => {
      // Arrange
      const appointmentId = 1;
      const approverId = 2;
      const reason = 'Müsait slot bulundu';

      cacheManager.get.mockResolvedValue(null);
      prismaService.appointment.findUnique.mockResolvedValue(mockAppointment);
      prismaService.user.findUnique.mockResolvedValue(mockApprover);
      availabilityService.detectConflicts.mockResolvedValue([]);

      const updatedAppointment = {
        ...mockAppointment,
        status: AppointmentStatus.CONFIRMED,
      };

      prismaService.$transaction.mockImplementation(async (callback) => {
        return callback({
          appointment: {
            update: jest.fn().mockResolvedValue(updatedAppointment),
          },
          approvalHistory: {
            create: jest.fn().mockResolvedValue({}),
          },
        });
      });

      // Act
      const result = await service.approveAppointment(
        appointmentId,
        approverId,
        false,
        reason,
      );

      // Assert
      expect(result.success).toBe(true);
      expect(result.appointmentId).toBe(appointmentId);
      expect(result.message).toBe('Randevu başarıyla onaylandı');
      expect(result.conflictOverridden).toBe(false);
      expect(
        notificationService.sendAppointmentConfirmedNotification,
      ).toHaveBeenCalledWith(updatedAppointment);
    });

    it('should approve appointment with conflict override', async () => {
      // Arrange
      const appointmentId = 1;
      const approverId = 2;
      const overrideConflicts = true;

      cacheManager.get.mockResolvedValue(null);
      prismaService.appointment.findUnique.mockResolvedValue(mockAppointment);
      prismaService.user.findUnique.mockResolvedValue(mockApprover);

      const updatedAppointment = {
        ...mockAppointment,
        status: AppointmentStatus.CONFIRMED,
      };

      prismaService.$transaction.mockImplementation(async (callback) => {
        return callback({
          appointment: {
            update: jest.fn().mockResolvedValue(updatedAppointment),
          },
          approvalHistory: {
            create: jest.fn().mockResolvedValue({}),
          },
        });
      });

      // Act
      const result = await service.approveAppointment(
        appointmentId,
        approverId,
        overrideConflicts,
      );

      // Assert
      expect(result.success).toBe(true);
      expect(result.conflictOverridden).toBe(true);
      expect(availabilityService.detectConflicts).not.toHaveBeenCalled();
    });

    it('should reject approval when appointment has conflicts', async () => {
      // Arrange
      const appointmentId = 1;
      const approverId = 2;

      cacheManager.get.mockResolvedValue(null);
      prismaService.appointment.findUnique.mockResolvedValue(mockAppointment);
      prismaService.user.findUnique.mockResolvedValue(mockApprover);
      availabilityService.detectConflicts.mockResolvedValue([
        { description: 'Çalışan aynı saatte başka randevusu var' },
      ]);

      // Act
      const result = await service.approveAppointment(
        appointmentId,
        approverId,
        false,
      );

      // Assert
      expect(result.success).toBe(false);
      expect(result.message).toContain('Çakışma tespit edildi');
    });

    it('should throw NotFoundException when appointment not found', async () => {
      // Arrange
      const appointmentId = 999;
      const approverId = 2;

      cacheManager.get.mockResolvedValue(null);
      prismaService.appointment.findUnique.mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.approveAppointment(appointmentId, approverId),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when approver has no permission', async () => {
      // Arrange
      const appointmentId = 1;
      const approverId = 3;

      const customerUser = {
        id: 3,
        role: UserRole.CUSTOMER,
      };

      cacheManager.get.mockResolvedValue(null);
      prismaService.appointment.findUnique.mockResolvedValue(mockAppointment);
      prismaService.user.findUnique.mockResolvedValue(customerUser);
      availabilityService.detectConflicts.mockResolvedValue([]);

      // Act & Assert
      await expect(
        service.approveAppointment(appointmentId, approverId),
      ).rejects.toThrow(BadRequestException);
    });

    it('should return failure when appointment is not pending', async () => {
      // Arrange
      const appointmentId = 1;
      const approverId = 2;

      const confirmedAppointment = {
        ...mockAppointment,
        status: AppointmentStatus.CONFIRMED,
      };

      cacheManager.get.mockResolvedValue(null);
      prismaService.appointment.findUnique.mockResolvedValue(
        confirmedAppointment,
      );

      // Act
      const result = await service.approveAppointment(
        appointmentId,
        approverId,
      );

      // Assert
      expect(result.success).toBe(false);
      expect(result.message).toContain('zaten CONFIRMED durumunda');
    });
  });

  describe('rejectAppointment', () => {
    it('should successfully reject a pending appointment', async () => {
      // Arrange
      const appointmentId = 1;
      const approverId = 2;
      const reason = 'Çalışan müsait değil';

      cacheManager.get.mockResolvedValue(null);
      prismaService.appointment.findUnique.mockResolvedValue(mockAppointment);
      prismaService.user.findUnique.mockResolvedValue(mockApprover);

      const cancelledAppointment = {
        ...mockAppointment,
        status: AppointmentStatus.CANCELLED,
      };

      prismaService.$transaction.mockImplementation(async (callback) => {
        return callback({
          appointment: {
            update: jest.fn().mockResolvedValue(cancelledAppointment),
          },
          approvalHistory: {
            create: jest.fn().mockResolvedValue({}),
          },
        });
      });

      // Act
      const result = await service.rejectAppointment(
        appointmentId,
        approverId,
        reason,
      );

      // Assert
      expect(result.success).toBe(true);
      expect(result.appointmentId).toBe(appointmentId);
      expect(result.message).toBe('Randevu başarıyla reddedildi');
      expect(
        notificationService.sendAppointmentCancelledNotification,
      ).toHaveBeenCalledWith(cancelledAppointment);
    });
  });

  describe('batchApproval', () => {
    it('should process batch approval successfully', async () => {
      // Arrange
      const batchApproval = {
        appointmentIds: [1, 2],
        action: 'approve' as const,
        reason: 'Toplu onay',
        overrideConflicts: false,
      };
      const approverId = 2;

      prismaService.user.findUnique.mockResolvedValue(mockApprover);

      // Mock individual approval calls
      jest.spyOn(service, 'approveAppointment').mockResolvedValue({
        appointmentId: 1,
        success: true,
        message: 'Randevu başarıyla onaylandı',
      });

      jest.spyOn(service, 'approveAppointment').mockResolvedValue({
        appointmentId: 2,
        success: true,
        message: 'Randevu başarıyla onaylandı',
      });

      // Act
      const results = await service.batchApproval(batchApproval, approverId);

      // Assert
      expect(results).toHaveLength(2);
      expect(results.every((r) => r.success)).toBe(true);
    });

    it('should throw BadRequestException for too many appointments', async () => {
      // Arrange
      const batchApproval = {
        appointmentIds: Array.from({ length: 51 }, (_, i) => i + 1),
        action: 'approve' as const,
      };
      const approverId = 2;

      // Act & Assert
      await expect(
        service.batchApproval(batchApproval, approverId),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getPendingAppointments', () => {
    it('should return pending appointments from cache', async () => {
      // Arrange
      const cachedAppointments = [mockAppointment];
      cacheManager.get.mockResolvedValue(cachedAppointments);

      // Act
      const result = await service.getPendingAppointments();

      // Assert
      expect(result).toEqual(cachedAppointments);
      expect(prismaService.appointment.findMany).not.toHaveBeenCalled();
    });

    it('should fetch pending appointments from database when not cached', async () => {
      // Arrange
      const appointments = [mockAppointment];
      cacheManager.get.mockResolvedValue(null);
      prismaService.appointment.findMany.mockResolvedValue(appointments);

      // Act
      const result = await service.getPendingAppointments();

      // Assert
      expect(result).toEqual(appointments);
      expect(cacheManager.set).toHaveBeenCalledWith(
        'pending_appointments:all:20',
        appointments,
        120,
      );
    });
  });

  describe('getApprovalHistory', () => {
    it('should return approval history with details', async () => {
      // Arrange
      const mockHistory = [
        {
          id: 1,
          appointmentId: 1,
          previousStatus: AppointmentStatus.PENDING,
          newStatus: AppointmentStatus.CONFIRMED,
          approverId: 2,
          reason: 'Test onay',
          conflictOverridden: false,
          createdAt: new Date(),
          approver: {
            id: 2,
            firstName: 'Ayşe',
            lastName: 'Yılmaz',
            role: UserRole.STAFF,
          },
          appointment: {
            trackingNumber: 'BS202401151234',
            appointmentDate: new Date(),
            service: { name: 'Saç Kesimi' },
            user: { firstName: 'Mehmet', lastName: 'Demir' },
          },
        },
      ];

      cacheManager.get.mockResolvedValue(null);
      prismaService.approvalHistory.findMany.mockResolvedValue(mockHistory);

      // Act
      const result = await service.getApprovalHistory(1);

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0].approverName).toBe('Ayşe Yılmaz');
      expect(cacheManager.set).toHaveBeenCalled();
    });
  });

  describe('getApprovalStats', () => {
    it('should return comprehensive approval statistics', async () => {
      // Arrange
      cacheManager.get.mockResolvedValue(null);

      // Mock all the parallel queries
      prismaService.appointment.count
        .mockResolvedValueOnce(5) // totalPending
        .mockResolvedValueOnce(15) // totalApproved
        .mockResolvedValueOnce(3) // totalRejected
        .mockResolvedValueOnce(2) // totalCompleted
        .mockResolvedValueOnce(25); // totalAppointments

      prismaService.approvalHistory.groupBy.mockResolvedValue([
        { newStatus: AppointmentStatus.CONFIRMED, _count: { id: 15 } },
        { newStatus: AppointmentStatus.CANCELLED, _count: { id: 3 } },
      ]);

      prismaService.approvalHistory.count.mockResolvedValue(2); // conflictOverrides

      prismaService.approvalHistory.findMany.mockResolvedValue([
        {
          createdAt: new Date('2024-01-15T11:00:00Z'),
          appointment: { createdAt: new Date('2024-01-15T10:00:00Z') },
        },
      ]);

      // Act
      const result = await service.getApprovalStats();

      // Assert
      expect(result.totalPending).toBe(5);
      expect(result.totalApproved).toBe(15);
      expect(result.totalRejected).toBe(3);
      expect(result.approvalRate).toBe(60); // 15/25 * 100
      expect(result.rejectionRate).toBe(12); // 3/25 * 100
      expect(result.conflictOverrides).toBe(2);
      expect(result.avgApprovalTimeMinutes).toBe(60); // 1 hour
    });
  });
});
