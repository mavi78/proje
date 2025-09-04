import { Test, TestingModule } from '@nestjs/testing';
import { AppointmentsController } from './appointments.controller';
import { AppointmentsService } from './appointments.service';
import { AvailabilityService } from './availability.service';
import { ApprovalService } from './approval.service';
import { ModificationService } from './modification.service';
import { AppointmentStatus } from '@prisma/client';

/**
 * AppointmentsController test suite
 * Randevu controller'ı için kapsamlı unit testler
 */
describe('AppointmentsController', () => {
  let controller: AppointmentsController;
  let service: AppointmentsService;

  // Mock data
  const mockAppointment = {
    id: 1,
    userId: 1,
    serviceId: 1,
    staffId: 1,
    appointmentDate: new Date('2024-01-15T10:00:00Z'),
    status: AppointmentStatus.PENDING,
    trackingNumber: 'BS202401151234',
    notes: 'Test randevu',
    createdAt: new Date(),
    updatedAt: new Date(),
    user: {
      id: 1,
      firstName: 'Mehmet',
      lastName: 'Demir',
      email: 'mehmet@example.com',
    },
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
        firstName: 'Ayşe',
        lastName: 'Yılmaz',
      },
    },
  };

  const mockAppointmentsList = {
    appointments: [mockAppointment],
    total: 1,
  };

  beforeEach(async () => {
    const mockAppointmentsService = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
      findByTrackingNumber: jest.fn(),
      update: jest.fn(),
      updateStatus: jest.fn(),
      remove: jest.fn(),
    };

    const mockAvailabilityService = {
      getAvailableTimeSlots: jest.fn(),
      getStaffCapacity: jest.fn(),
      hasConflict: jest.fn(),
      assignOptimalStaff: jest.fn(),
    };

    const mockApprovalService = {
      approveAppointment: jest.fn(),
      rejectAppointment: jest.fn(),
      batchApproval: jest.fn(),
      getApprovalHistory: jest.fn(),
      getPendingAppointments: jest.fn(),
      getApprovalStats: jest.fn(),
    };

    const mockModificationService = {
      rescheduleAppointment: jest.fn(),
      cancelAppointment: jest.fn(),
      reassignStaff: jest.fn(),
      getModificationHistory: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AppointmentsController],
      providers: [
        {
          provide: AppointmentsService,
          useValue: mockAppointmentsService,
        },
        {
          provide: AvailabilityService,
          useValue: mockAvailabilityService,
        },
        {
          provide: ApprovalService,
          useValue: mockApprovalService,
        },
        {
          provide: ModificationService,
          useValue: mockModificationService,
        },
      ],
    }).compile();

    controller = module.get<AppointmentsController>(AppointmentsController);
    service = module.get<AppointmentsService>(AppointmentsService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    const createAppointmentDto = {
      userId: 1,
      serviceId: 1,
      staffId: 1,
      appointmentDate: '2024-01-15T10:00:00Z',
      notes: 'Test randevu',
    };

    it('should create appointment', async () => {
      (service.create as jest.Mock).mockResolvedValue(mockAppointment);

      const result = await controller.create(createAppointmentDto);

      expect(result).toEqual(mockAppointment);
      expect(service.create).toHaveBeenCalledWith(createAppointmentDto);
    });

    it('should handle guest appointment creation', async () => {
      const guestAppointmentDto = {
        serviceId: 1,
        appointmentDate: '2024-01-15T10:00:00Z',
        customerFirstName: 'Ali',
        customerLastName: 'Veli',
        customerPhone: '05551234567',
      };

      (service.create as jest.Mock).mockResolvedValue({
        ...mockAppointment,
        userId: null,
      });

      const result = await controller.create(guestAppointmentDto);

      expect(result.userId).toBeNull();
      expect(service.create).toHaveBeenCalledWith(guestAppointmentDto);
    });
  });

  describe('findAll', () => {
    const query = {
      page: 1,
      limit: 10,
      status: AppointmentStatus.PENDING,
    };

    it('should return paginated appointments', async () => {
      (service.findAll as jest.Mock).mockResolvedValue(mockAppointmentsList);

      const result = await controller.findAll(query);

      expect(result).toEqual(mockAppointmentsList);
      expect(service.findAll).toHaveBeenCalledWith(query);
    });

    it('should handle empty query', async () => {
      (service.findAll as jest.Mock).mockResolvedValue(mockAppointmentsList);

      const result = await controller.findAll({});

      expect(result).toEqual(mockAppointmentsList);
      expect(service.findAll).toHaveBeenCalledWith({});
    });
  });

  describe('findByTrackingNumber', () => {
    const trackingNumber = 'BS202401151234';

    it('should return appointment by tracking number', async () => {
      (service.findByTrackingNumber as jest.Mock).mockResolvedValue(
        mockAppointment,
      );

      const result = await controller.findByTrackingNumber(trackingNumber);

      expect(result).toEqual(mockAppointment);
      expect(service.findByTrackingNumber).toHaveBeenCalledWith(trackingNumber);
    });
  });

  describe('getTodayAppointments', () => {
    it('should return today appointments', async () => {
      (service.findAll as jest.Mock).mockResolvedValue(mockAppointmentsList);

      const result = await controller.getTodayAppointments();

      expect(result).toEqual(mockAppointmentsList);
      expect(service.findAll).toHaveBeenCalledWith({
        startDate: expect.any(String),
        endDate: expect.any(String),
        page: 1,
        limit: 100,
      });
    });
  });

  describe('getPendingAppointments', () => {
    it('should return pending appointments', async () => {
      (service.findAll as jest.Mock).mockResolvedValue(mockAppointmentsList);

      const result = await controller.getPendingAppointments();

      expect(result).toEqual(mockAppointmentsList);
      expect(service.findAll).toHaveBeenCalledWith({
        status: AppointmentStatus.PENDING,
        page: 1,
        limit: 50,
      });
    });
  });

  describe('findOne', () => {
    it('should return appointment by id', async () => {
      (service.findOne as jest.Mock).mockResolvedValue(mockAppointment);

      const result = await controller.findOne(1);

      expect(result).toEqual(mockAppointment);
      expect(service.findOne).toHaveBeenCalledWith(1);
    });
  });

  describe('update', () => {
    const updateAppointmentDto = {
      appointmentDate: '2024-01-15T14:00:00Z',
      notes: 'Updated notes',
    };

    it('should update appointment', async () => {
      const updatedAppointment = {
        ...mockAppointment,
        ...updateAppointmentDto,
      };

      (service.update as jest.Mock).mockResolvedValue(updatedAppointment);

      const result = await controller.update(1, updateAppointmentDto);

      expect(result).toEqual(updatedAppointment);
      expect(service.update).toHaveBeenCalledWith(1, updateAppointmentDto);
    });
  });

  describe('updateStatus', () => {
    it('should update appointment status', async () => {
      const updatedAppointment = {
        ...mockAppointment,
        status: AppointmentStatus.CONFIRMED,
      };

      (service.updateStatus as jest.Mock).mockResolvedValue(updatedAppointment);

      const result = await controller.updateStatus(
        1,
        AppointmentStatus.CONFIRMED,
      );

      expect(result).toEqual(updatedAppointment);
      expect(service.updateStatus).toHaveBeenCalledWith(
        1,
        AppointmentStatus.CONFIRMED,
      );
    });
  });

  describe('approveAppointment', () => {
    it('should approve appointment', async () => {
      const approvedAppointment = {
        ...mockAppointment,
        status: AppointmentStatus.CONFIRMED,
      };

      (service.updateStatus as jest.Mock).mockResolvedValue(
        approvedAppointment,
      );

      const result = await controller.approveAppointment(1);

      expect(result).toEqual(approvedAppointment);
      expect(service.updateStatus).toHaveBeenCalledWith(
        1,
        AppointmentStatus.CONFIRMED,
      );
    });
  });

  describe('cancelAppointment', () => {
    it('should cancel appointment', async () => {
      const cancelledAppointment = {
        ...mockAppointment,
        status: AppointmentStatus.CANCELLED,
      };

      (service.updateStatus as jest.Mock).mockResolvedValue(
        cancelledAppointment,
      );

      const result = await controller.cancelAppointment(1);

      expect(result).toEqual(cancelledAppointment);
      expect(service.updateStatus).toHaveBeenCalledWith(
        1,
        AppointmentStatus.CANCELLED,
      );
    });
  });

  describe('completeAppointment', () => {
    it('should complete appointment', async () => {
      const completedAppointment = {
        ...mockAppointment,
        status: AppointmentStatus.COMPLETED,
      };

      (service.updateStatus as jest.Mock).mockResolvedValue(
        completedAppointment,
      );

      const result = await controller.completeAppointment(1);

      expect(result).toEqual(completedAppointment);
      expect(service.updateStatus).toHaveBeenCalledWith(
        1,
        AppointmentStatus.COMPLETED,
      );
    });
  });

  describe('remove', () => {
    it('should remove appointment', async () => {
      (service.remove as jest.Mock).mockResolvedValue(undefined);

      await controller.remove(1);

      expect(service.remove).toHaveBeenCalledWith(1);
    });
  });
});
