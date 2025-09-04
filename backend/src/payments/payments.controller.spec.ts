import { Test, TestingModule } from '@nestjs/testing';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { PaymentStatus, PaymentMethod, Prisma } from '@prisma/client';

/**
 * PaymentsController unit testleri
 * Ödeme API endpoint'lerinin tüm fonksiyonlarını test eder
 */
describe('PaymentsController', () => {
  let controller: PaymentsController;
  let paymentsService: jest.Mocked<PaymentsService>;

  // Test verileri
  const mockPaymentResponse = {
    id: 1,
    appointmentId: 1,
    amount: new Prisma.Decimal(100),
    discountAmount: new Prisma.Decimal(10),
    netAmount: new Prisma.Decimal(90),
    paymentMethod: PaymentMethod.CARD,
    status: PaymentStatus.COMPLETED,
    transactionId: 'TXN123456',
    createdAt: new Date('2024-01-15T10:30:00Z'),
    updatedAt: new Date('2024-01-15T10:30:00Z'),
    appointment: {
      id: 1,
      trackingNumber: 'TRK123456',
      appointmentDate: new Date('2024-01-15T10:00:00Z'),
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
    },
  };

  const mockCalculationResponse = {
    subtotal: new Prisma.Decimal(200),
    discountAmount: new Prisma.Decimal(20),
    total: new Prisma.Decimal(180),
    services: [
      {
        id: 1,
        name: 'Saç Kesimi',
        price: new Prisma.Decimal(100),
        quantity: 2,
        subtotal: new Prisma.Decimal(200),
      },
    ],
    appliedDiscount: {
      id: 1,
      name: 'Yeni Müşteri İndirimi',
      code: 'NEWCUSTOMER',
      percentage: new Prisma.Decimal(10),
      fixedAmount: null,
      discountAmount: new Prisma.Decimal(20),
    },
  };

  beforeEach(async () => {
    // Mock PaymentsService
    const mockPaymentsService = {
      calculatePayment: jest.fn(),
      createPayment: jest.fn(),
      findPaymentById: jest.fn(),
      findPaymentByAppointmentId: jest.fn(),
      findAllPayments: jest.fn(),
      updatePayment: jest.fn(),
      getUserPaymentHistory: jest.fn(),
      getPaymentStatistics: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [PaymentsController],
      providers: [
        {
          provide: PaymentsService,
          useValue: mockPaymentsService,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: jest.fn(() => true) })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: jest.fn(() => true) })
      .compile();

    controller = module.get<PaymentsController>(PaymentsController);
    paymentsService = module.get(PaymentsService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('calculatePayment', () => {
    it('should calculate payment successfully', async () => {
      // Arrange
      const calculationDto = {
        services: [{ serviceId: 1, quantity: 2 }],
        discountCode: 'NEWCUSTOMER',
      };

      paymentsService.calculatePayment.mockResolvedValue(
        mockCalculationResponse,
      );

      // Act
      const result = await controller.calculatePayment(calculationDto);

      // Assert
      expect(result).toEqual(mockCalculationResponse);
      expect(paymentsService.calculatePayment).toHaveBeenCalledWith(
        calculationDto,
      );
    });
  });

  describe('createPayment', () => {
    it('should create payment successfully', async () => {
      // Arrange
      const createPaymentDto = {
        appointmentId: 1,
        amount: '100.00',
        discountAmount: '10.00',
        paymentMethod: PaymentMethod.CARD,
        transactionId: 'TXN123456',
      };

      paymentsService.createPayment.mockResolvedValue(mockPaymentResponse);

      // Act
      const result = await controller.createPayment(createPaymentDto);

      // Assert
      expect(result).toEqual(mockPaymentResponse);
      expect(paymentsService.createPayment).toHaveBeenCalledWith(
        createPaymentDto,
      );
    });
  });

  describe('findAllPayments', () => {
    it('should return paginated payments', async () => {
      // Arrange
      const mockResponse = {
        payments: [mockPaymentResponse],
        total: 1,
      };

      paymentsService.findAllPayments.mockResolvedValue(mockResponse);

      // Act
      const result = await controller.findAllPayments(
        1,
        10,
        PaymentStatus.COMPLETED,
      );

      // Assert
      expect(result).toEqual(mockResponse);
      expect(paymentsService.findAllPayments).toHaveBeenCalledWith(
        1,
        10,
        PaymentStatus.COMPLETED,
      );
    });

    it('should use default pagination values', async () => {
      // Arrange
      const mockResponse = {
        payments: [mockPaymentResponse],
        total: 1,
      };

      paymentsService.findAllPayments.mockResolvedValue(mockResponse);

      // Act
      const result = await controller.findAllPayments();

      // Assert
      expect(result).toEqual(mockResponse);
      expect(paymentsService.findAllPayments).toHaveBeenCalledWith(
        1,
        10,
        undefined,
      );
    });
  });

  describe('findPaymentById', () => {
    it('should return payment by id', async () => {
      // Arrange
      paymentsService.findPaymentById.mockResolvedValue(mockPaymentResponse);

      // Act
      const result = await controller.findPaymentById(1);

      // Assert
      expect(result).toEqual(mockPaymentResponse);
      expect(paymentsService.findPaymentById).toHaveBeenCalledWith(1);
    });
  });

  describe('findPaymentByAppointmentId', () => {
    it('should return payment by appointment id', async () => {
      // Arrange
      paymentsService.findPaymentByAppointmentId.mockResolvedValue(
        mockPaymentResponse,
      );

      // Act
      const result = await controller.findPaymentByAppointmentId(1);

      // Assert
      expect(result).toEqual(mockPaymentResponse);
      expect(paymentsService.findPaymentByAppointmentId).toHaveBeenCalledWith(
        1,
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

      const updatedPayment = {
        ...mockPaymentResponse,
        status: PaymentStatus.COMPLETED,
        transactionId: 'TXN789',
      };

      paymentsService.updatePayment.mockResolvedValue(updatedPayment);

      // Act
      const result = await controller.updatePayment(1, updateDto);

      // Assert
      expect(result).toEqual(updatedPayment);
      expect(paymentsService.updatePayment).toHaveBeenCalledWith(1, updateDto);
    });
  });

  describe('getUserPaymentHistory', () => {
    it('should return user payment history', async () => {
      // Arrange
      const mockResponse = {
        payments: [mockPaymentResponse],
        total: 1,
      };

      paymentsService.getUserPaymentHistory.mockResolvedValue(mockResponse);

      // Act
      const result = await controller.getUserPaymentHistory(1, 1, 10);

      // Assert
      expect(result).toEqual(mockResponse);
      expect(paymentsService.getUserPaymentHistory).toHaveBeenCalledWith(
        1,
        1,
        10,
      );
    });

    it('should use default pagination for user history', async () => {
      // Arrange
      const mockResponse = {
        payments: [mockPaymentResponse],
        total: 1,
      };

      paymentsService.getUserPaymentHistory.mockResolvedValue(mockResponse);

      // Act
      const result = await controller.getUserPaymentHistory(1);

      // Assert
      expect(result).toEqual(mockResponse);
      expect(paymentsService.getUserPaymentHistory).toHaveBeenCalledWith(
        1,
        1,
        10,
      );
    });
  });

  describe('getSpecificUserPaymentHistory', () => {
    it('should return specific user payment history', async () => {
      // Arrange
      const mockResponse = {
        payments: [mockPaymentResponse],
        total: 1,
      };

      paymentsService.getUserPaymentHistory.mockResolvedValue(mockResponse);

      // Act
      const result = await controller.getSpecificUserPaymentHistory(1, 1, 10);

      // Assert
      expect(result).toEqual(mockResponse);
      expect(paymentsService.getUserPaymentHistory).toHaveBeenCalledWith(
        1,
        1,
        10,
      );
    });
  });

  describe('getPaymentStatistics', () => {
    it('should return payment statistics', async () => {
      // Arrange
      const mockStats = {
        totalPayments: 10,
        completedPayments: 8,
        pendingPayments: 1,
        failedPayments: 1,
        totalRevenue: new Prisma.Decimal(1000),
      };

      paymentsService.getPaymentStatistics.mockResolvedValue(mockStats);

      // Act
      const result = await controller.getPaymentStatistics();

      // Assert
      expect(result).toEqual(mockStats);
      expect(paymentsService.getPaymentStatistics).toHaveBeenCalledWith(
        undefined,
        undefined,
      );
    });

    it('should return payment statistics with date range', async () => {
      // Arrange
      const mockStats = {
        totalPayments: 5,
        completedPayments: 4,
        pendingPayments: 1,
        failedPayments: 0,
        totalRevenue: new Prisma.Decimal(500),
      };

      const startDate = '2024-01-01T00:00:00Z';
      const endDate = '2024-01-31T23:59:59Z';

      paymentsService.getPaymentStatistics.mockResolvedValue(mockStats);

      // Act
      const result = await controller.getPaymentStatistics(startDate, endDate);

      // Assert
      expect(result).toEqual(mockStats);
      expect(paymentsService.getPaymentStatistics).toHaveBeenCalledWith(
        new Date(startDate),
        new Date(endDate),
      );
    });
  });
});
