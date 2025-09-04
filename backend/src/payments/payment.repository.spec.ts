import { Test, TestingModule } from '@nestjs/testing';
import { PaymentRepository } from './payment.repository';
import { PrismaService } from '../prisma/prisma.service';
import { PaymentStatus, PaymentMethod, Prisma } from '@prisma/client';

/**
 * PaymentRepository unit testleri
 * Ödeme veri erişim katmanının tüm fonksiyonlarını test eder
 */
describe('PaymentRepository', () => {
  let repository: PaymentRepository;
  let prismaService: jest.Mocked<PrismaService>;

  // Test verileri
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
    discount: {
      id: 1,
      name: 'Yeni Müşteri İndirimi',
      code: 'NEWCUSTOMER',
      percentage: new Prisma.Decimal(10),
      fixedAmount: null,
    },
  };

  const createPaymentDto = {
    appointmentId: 1,
    amount: '100.00',
    discountAmount: '10.00',
    paymentMethod: PaymentMethod.CARD,
    discountId: 1,
    transactionId: 'TXN123456',
  };

  beforeEach(async () => {
    // Mock PrismaService
    const mockPrismaService = {
      payment: {
        create: jest.fn(),
        findUnique: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
        aggregate: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentRepository,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    repository = module.get<PaymentRepository>(PaymentRepository);
    prismaService = module.get(PrismaService);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });

  describe('create', () => {
    it('should create payment successfully', async () => {
      // Arrange
      prismaService.payment.create.mockResolvedValue(mockPayment);

      // Act
      const result = await repository.create(createPaymentDto);

      // Assert
      expect(result).toEqual(mockPayment);
      expect(prismaService.payment.create).toHaveBeenCalledWith({
        data: {
          amount: new Prisma.Decimal('100.00'),
          discountAmount: new Prisma.Decimal('10.00'),
          paymentMethod: PaymentMethod.CARD,
          status: PaymentStatus.PENDING,
          transactionId: 'TXN123456',
          appointment: {
            connect: { id: 1 },
          },
          discount: {
            connect: { id: 1 },
          },
        },
        include: {
          appointment: {
            include: {
              service: true,
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
            },
          },
          discount: true,
        },
      });
    });

    it('should create payment without optional fields', async () => {
      // Arrange
      const minimalDto = {
        appointmentId: 1,
        amount: '100.00',
        paymentMethod: PaymentMethod.CASH,
      };

      prismaService.payment.create.mockResolvedValue(mockPayment);

      // Act
      const result = await repository.create(minimalDto);

      // Assert
      expect(result).toEqual(mockPayment);
      expect(prismaService.payment.create).toHaveBeenCalledWith({
        data: {
          amount: new Prisma.Decimal('100.00'),
          paymentMethod: PaymentMethod.CASH,
          status: PaymentStatus.PENDING,
          appointment: {
            connect: { id: 1 },
          },
        },
        include: {
          appointment: {
            include: {
              service: true,
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
            },
          },
          discount: true,
        },
      });
    });
  });

  describe('findById', () => {
    it('should find payment by id', async () => {
      // Arrange
      prismaService.payment.findUnique.mockResolvedValue(mockPayment);

      // Act
      const result = await repository.findById(1);

      // Assert
      expect(result).toEqual(mockPayment);
      expect(prismaService.payment.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        include: {
          appointment: {
            include: {
              service: true,
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
            },
          },
          discount: true,
        },
      });
    });

    it('should return null when payment not found', async () => {
      // Arrange
      prismaService.payment.findUnique.mockResolvedValue(null);

      // Act
      const result = await repository.findById(999);

      // Assert
      expect(result).toBeNull();
    });
  });

  describe('findByAppointmentId', () => {
    it('should find payment by appointment id', async () => {
      // Arrange
      prismaService.payment.findUnique.mockResolvedValue(mockPayment);

      // Act
      const result = await repository.findByAppointmentId(1);

      // Assert
      expect(result).toEqual(mockPayment);
      expect(prismaService.payment.findUnique).toHaveBeenCalledWith({
        where: { appointmentId: 1 },
        include: {
          appointment: {
            include: {
              service: true,
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
            },
          },
          discount: true,
        },
      });
    });
  });

  describe('findMany', () => {
    it('should find payments with pagination', async () => {
      // Arrange
      const payments = [mockPayment];
      prismaService.payment.findMany.mockResolvedValue(payments);

      // Act
      const result = await repository.findMany(0, 10);

      // Assert
      expect(result).toEqual(payments);
      expect(prismaService.payment.findMany).toHaveBeenCalledWith({
        skip: 0,
        take: 10,
        where: undefined,
        include: {
          appointment: {
            include: {
              service: true,
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
            },
          },
          discount: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      });
    });

    it('should find payments with where condition', async () => {
      // Arrange
      const payments = [mockPayment];
      const whereCondition = { status: PaymentStatus.COMPLETED };
      prismaService.payment.findMany.mockResolvedValue(payments);

      // Act
      const result = await repository.findMany(0, 10, whereCondition);

      // Assert
      expect(result).toEqual(payments);
      expect(prismaService.payment.findMany).toHaveBeenCalledWith({
        skip: 0,
        take: 10,
        where: whereCondition,
        include: {
          appointment: {
            include: {
              service: true,
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
            },
          },
          discount: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      });
    });
  });

  describe('update', () => {
    it('should update payment successfully', async () => {
      // Arrange
      const updateDto = {
        status: PaymentStatus.COMPLETED,
        transactionId: 'TXN789',
      };

      const updatedPayment = {
        ...mockPayment,
        status: PaymentStatus.COMPLETED,
        transactionId: 'TXN789',
      };

      prismaService.payment.update.mockResolvedValue(updatedPayment);

      // Act
      const result = await repository.update(1, updateDto);

      // Assert
      expect(result).toEqual(updatedPayment);
      expect(prismaService.payment.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: {
          status: PaymentStatus.COMPLETED,
          transactionId: 'TXN789',
        },
        include: {
          appointment: {
            include: {
              service: true,
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
            },
          },
          discount: true,
        },
      });
    });

    it('should handle discount disconnect', async () => {
      // Arrange
      const updateDto = {
        discountId: null, // null olarak değiştirdik çünkü undefined boş data objesi oluşturuyor
      };

      prismaService.payment.update.mockResolvedValue(mockPayment);

      // Act
      const result = await repository.update(1, updateDto);

      // Assert
      expect(prismaService.payment.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: {
          discount: { disconnect: true },
        },
        include: {
          appointment: {
            include: {
              service: true,
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
            },
          },
          discount: true,
        },
      });
    });
  });

  describe('count', () => {
    it('should count payments', async () => {
      // Arrange
      prismaService.payment.count.mockResolvedValue(5);

      // Act
      const result = await repository.count();

      // Assert
      expect(result).toBe(5);
      expect(prismaService.payment.count).toHaveBeenCalledWith({
        where: undefined,
      });
    });

    it('should count payments with where condition', async () => {
      // Arrange
      const whereCondition = { status: PaymentStatus.COMPLETED };
      prismaService.payment.count.mockResolvedValue(3);

      // Act
      const result = await repository.count(whereCondition);

      // Assert
      expect(result).toBe(3);
      expect(prismaService.payment.count).toHaveBeenCalledWith({
        where: whereCondition,
      });
    });
  });

  describe('getPaymentStats', () => {
    it('should return payment statistics', async () => {
      // Arrange
      const mockStats = {
        totalPayments: 10,
        completedPayments: 8,
        pendingPayments: 1,
        failedPayments: 1,
        totalRevenue: new Prisma.Decimal(1000),
      };

      // Mock count calls
      prismaService.payment.count
        .mockResolvedValueOnce(10) // total
        .mockResolvedValueOnce(8) // completed
        .mockResolvedValueOnce(1) // pending
        .mockResolvedValueOnce(1); // failed

      // Mock aggregate call
      prismaService.payment.aggregate.mockResolvedValue({
        _sum: { amount: new Prisma.Decimal(1000) },
      });

      // Act
      const result = await repository.getPaymentStats();

      // Assert
      expect(result).toEqual(mockStats);
      expect(prismaService.payment.count).toHaveBeenCalledTimes(4);
      expect(prismaService.payment.aggregate).toHaveBeenCalledWith({
        where: { status: PaymentStatus.COMPLETED },
        _sum: { amount: true },
      });
    });

    it('should handle null revenue', async () => {
      // Arrange
      prismaService.payment.count
        .mockResolvedValueOnce(0)
        .mockResolvedValueOnce(0)
        .mockResolvedValueOnce(0)
        .mockResolvedValueOnce(0);

      prismaService.payment.aggregate.mockResolvedValue({
        _sum: { amount: null },
      });

      // Act
      const result = await repository.getPaymentStats();

      // Assert
      expect(result.totalRevenue).toEqual(new Prisma.Decimal(0));
    });
  });
});
