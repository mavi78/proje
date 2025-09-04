import { Test, TestingModule } from '@nestjs/testing';
import { PaymentsService } from './payments.service';
import { PaymentRepository } from './payment.repository';
import { NotificationService } from '../notifications/notification.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import {
  PaymentStatus,
  PaymentMethod,
  AppointmentStatus,
  Prisma,
} from '@prisma/client';

/**
 * PaymentsService unit testleri
 * Ödeme işleme servisinin tüm fonksiyonlarını test eder
 */
describe('PaymentsService', () => {
  let service: PaymentsService;
  let paymentRepository: jest.Mocked<PaymentRepository>;
  let notificationService: jest.Mocked<NotificationService>;
  let prismaService: jest.Mocked<PrismaService>;

  // Test verileri
  const mockAppointment = {
    id: 1,
    userId: 1,
    serviceId: 1,
    staffId: 1,
    appointmentDate: new Date('2024-01-15T10:00:00Z'),
    status: AppointmentStatus.COMPLETED,
    trackingNumber: 'TRK123456',
    service: {
      id: 1,
      name: 'Saç Kesimi',
      price: new Prisma.Decimal(100),
    },
    user: {
      id: 1,
      firstName: 'Ayşe',
      lastName: 'Yılmaz',
      email: 'ayse@example.com',
    },
    payment: null,
  };

  const mockPayment = {
    id: 1,
    appointmentId: 1,
    amount: new Prisma.Decimal(100),
    discountAmount: new Prisma.Decimal(10),
    paymentMethod: PaymentMethod.CARD,
    status: PaymentStatus.COMPLETED,
    transactionId: 'TXN123456',
    createdAt: new Date('2024-01-15T10:30:00Z'),
    updatedAt: new Date('2024-01-15T10:30:00Z'),
    appointment: mockAppointment,
    discount: {
      id: 1,
      name: 'Yeni Müşteri İndirimi',
      code: 'NEWCUSTOMER',
      percentage: new Prisma.Decimal(10),
      fixedAmount: null,
    },
  };

  const mockService = {
    id: 1,
    name: 'Saç Kesimi',
    price: new Prisma.Decimal(100),
    isActive: true,
  };

  const mockDiscount = {
    id: 1,
    name: 'Yeni Müşteri İndirimi',
    code: 'NEWCUSTOMER',
    percentage: new Prisma.Decimal(10),
    fixedAmount: null,
    isActive: true,
    validFrom: new Date('2024-01-01'),
    validTo: new Date('2024-12-31'),
  };

  beforeEach(async () => {
    // Mock servisleri oluştur
    const mockPaymentRepository = {
      create: jest.fn(),
      findById: jest.fn(),
      findByAppointmentId: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
      findByUserId: jest.fn(),
      getPaymentStats: jest.fn(),
    };

    const mockNotificationService = {
      sendPaymentNotification: jest.fn(),
      sendPaymentStatusUpdateNotification: jest.fn(),
    };

    const mockPrismaService = {
      appointment: {
        findUnique: jest.fn(),
      },
      service: {
        findMany: jest.fn(),
      },
      discount: {
        findFirst: jest.fn(),
      },
      $transaction: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentsService,
        {
          provide: PaymentRepository,
          useValue: mockPaymentRepository,
        },
        {
          provide: NotificationService,
          useValue: mockNotificationService,
        },
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<PaymentsService>(PaymentsService);
    paymentRepository = module.get(PaymentRepository);
    notificationService = module.get(NotificationService);
    prismaService = module.get(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('calculatePayment', () => {
    it('should calculate payment correctly without discount', async () => {
      // Arrange
      const calculationDto = {
        services: [{ serviceId: 1, quantity: 2 }],
      };

      prismaService.service.findMany.mockResolvedValue([mockService]);

      // Act
      const result = await service.calculatePayment(calculationDto);

      // Assert
      expect(result.subtotal).toEqual(new Prisma.Decimal(200)); // 100 * 2
      expect(result.discountAmount).toEqual(new Prisma.Decimal(0));
      expect(result.total).toEqual(new Prisma.Decimal(200));
      expect(result.services).toHaveLength(1);
      expect(result.services[0].quantity).toBe(2);
      expect(result.appliedDiscount).toBeNull();
    });

    it('should calculate payment correctly with percentage discount', async () => {
      // Arrange
      const calculationDto = {
        services: [{ serviceId: 1, quantity: 1 }],
        discountCode: 'NEWCUSTOMER',
      };

      prismaService.service.findMany.mockResolvedValue([mockService]);
      prismaService.discount.findFirst.mockResolvedValue(mockDiscount);

      // Act
      const result = await service.calculatePayment(calculationDto);

      // Assert
      expect(result.subtotal).toEqual(new Prisma.Decimal(100));
      expect(result.discountAmount).toEqual(new Prisma.Decimal(10)); // 100 * 10%
      expect(result.total).toEqual(new Prisma.Decimal(90));
      expect(result.appliedDiscount).toBeDefined();
      expect(result.appliedDiscount?.name).toBe('Yeni Müşteri İndirimi');
    });

    it('should throw error for invalid service', async () => {
      // Arrange
      const calculationDto = {
        services: [{ serviceId: 999, quantity: 1 }],
      };

      prismaService.service.findMany.mockResolvedValue([]);

      // Act & Assert
      await expect(service.calculatePayment(calculationDto)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('createPayment', () => {
    it('should create payment successfully', async () => {
      // Arrange
      const createPaymentDto = {
        appointmentId: 1,
        amount: '100.00',
        paymentMethod: PaymentMethod.CARD,
      };

      prismaService.appointment.findUnique.mockResolvedValue(mockAppointment);
      prismaService.$transaction.mockImplementation(async (callback) => {
        return callback(prismaService);
      });
      paymentRepository.create.mockResolvedValue(mockPayment);
      notificationService.sendPaymentNotification.mockResolvedValue();

      // Act
      const result = await service.createPayment(createPaymentDto);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe(1);
      expect(result.amount).toEqual(new Prisma.Decimal(100));
      expect(paymentRepository.create).toHaveBeenCalledWith(createPaymentDto);
      expect(notificationService.sendPaymentNotification).toHaveBeenCalledWith(
        mockPayment,
      );
    });

    it('should throw error if appointment not found', async () => {
      // Arrange
      const createPaymentDto = {
        appointmentId: 999,
        amount: '100.00',
        paymentMethod: PaymentMethod.CARD,
      };

      prismaService.appointment.findUnique.mockResolvedValue(null);

      // Act & Assert
      await expect(service.createPayment(createPaymentDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw error if payment already exists', async () => {
      // Arrange
      const createPaymentDto = {
        appointmentId: 1,
        amount: '100.00',
        paymentMethod: PaymentMethod.CARD,
      };

      const appointmentWithPayment = {
        ...mockAppointment,
        payment: mockPayment,
      };

      prismaService.appointment.findUnique.mockResolvedValue(
        appointmentWithPayment,
      );

      // Act & Assert
      await expect(service.createPayment(createPaymentDto)).rejects.toThrow(
        ConflictException,
      );
    });

    it('should throw error if appointment not completed', async () => {
      // Arrange
      const createPaymentDto = {
        appointmentId: 1,
        amount: '100.00',
        paymentMethod: PaymentMethod.CARD,
      };

      const pendingAppointment = {
        ...mockAppointment,
        status: AppointmentStatus.PENDING,
      };

      prismaService.appointment.findUnique.mockResolvedValue(
        pendingAppointment,
      );

      // Act & Assert
      await expect(service.createPayment(createPaymentDto)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('findPaymentById', () => {
    it('should return payment when found', async () => {
      // Arrange
      paymentRepository.findById.mockResolvedValue(mockPayment);

      // Act
      const result = await service.findPaymentById(1);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe(1);
      expect(paymentRepository.findById).toHaveBeenCalledWith(1);
    });

    it('should throw error when payment not found', async () => {
      // Arrange
      paymentRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(service.findPaymentById(999)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('updatePayment', () => {
    it('should update payment successfully', async () => {
      // Arrange
      const updateDto = {
        status: PaymentStatus.COMPLETED,
        transactionId: 'TXN789',
      };

      const existingPayment = {
        ...mockPayment,
        status: PaymentStatus.PENDING, // Farklı durum
      };

      const updatedPayment = {
        ...mockPayment,
        status: PaymentStatus.COMPLETED,
        transactionId: 'TXN789',
      };

      paymentRepository.findById.mockResolvedValue(existingPayment);
      paymentRepository.update.mockResolvedValue(updatedPayment);
      notificationService.sendPaymentStatusUpdateNotification.mockResolvedValue();

      // Act
      const result = await service.updatePayment(1, updateDto);

      // Assert
      expect(result).toBeDefined();
      expect(result.status).toBe(PaymentStatus.COMPLETED);
      expect(result.transactionId).toBe('TXN789');
      expect(paymentRepository.update).toHaveBeenCalledWith(1, updateDto);
      expect(
        notificationService.sendPaymentStatusUpdateNotification,
      ).toHaveBeenCalledWith(updatedPayment);
    });

    it('should throw error when trying to update amount of completed payment', async () => {
      // Arrange
      const updateDto = {
        amount: '150.00',
      };

      const completedPayment = {
        ...mockPayment,
        status: PaymentStatus.COMPLETED,
      };

      paymentRepository.findById.mockResolvedValue(completedPayment);

      // Act & Assert
      await expect(service.updatePayment(1, updateDto)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('getUserPaymentHistory', () => {
    it('should return user payment history', async () => {
      // Arrange
      const payments = [mockPayment];
      paymentRepository.findByUserId.mockResolvedValue(payments);
      paymentRepository.count.mockResolvedValue(1);

      // Act
      const result = await service.getUserPaymentHistory(1, 1, 10);

      // Assert
      expect(result.payments).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(paymentRepository.findByUserId).toHaveBeenCalledWith(1, 0, 10);
    });
  });

  describe('getPaymentStatistics', () => {
    it('should return payment statistics', async () => {
      // Arrange
      const stats = {
        totalPayments: 10,
        completedPayments: 8,
        pendingPayments: 1,
        failedPayments: 1,
        totalRevenue: new Prisma.Decimal(1000),
      };

      paymentRepository.getPaymentStats.mockResolvedValue(stats);

      // Act
      const result = await service.getPaymentStatistics();

      // Assert
      expect(result).toEqual(stats);
      expect(paymentRepository.getPaymentStats).toHaveBeenCalledWith(
        undefined,
        undefined,
      );
    });
  });
});
