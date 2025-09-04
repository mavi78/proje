import { Test, TestingModule } from '@nestjs/testing';
import { CustomerNotesService } from './customer-notes.service';
import { PrismaService } from '../prisma/prisma.service';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import {
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';

/**
 * CustomerNotesService unit testleri
 * Müşteri notları servisinin tüm fonksiyonlarını test eder
 */
describe('CustomerNotesService', () => {
  let service: CustomerNotesService;
  let prismaService: PrismaService;
  let cacheManager: Cache;

  // Mock data
  const mockStaff = {
    id: 1,
    userId: 2,
    isActive: true,
    user: {
      id: 2,
      firstName: 'Ahmet',
      lastName: 'Yılmaz',
      role: UserRole.STAFF,
    },
  };

  const mockCustomer = {
    id: 3,
    firstName: 'Ayşe',
    lastName: 'Demir',
    email: 'ayse@example.com',
    role: UserRole.CUSTOMER,
  };

  const mockCustomerNote = {
    id: 1,
    userId: 3,
    staffId: 1,
    note: 'Test müşteri notu',
    createdAt: new Date(),
    updatedAt: new Date(),
    user: mockCustomer,
    staff: mockStaff,
  };

  const mockPrismaService = {
    staff: {
      findUnique: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
    },
    customerNote: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
  };

  const mockCacheManager = {
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
    reset: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CustomerNotesService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: CACHE_MANAGER,
          useValue: mockCacheManager,
        },
      ],
    }).compile();

    service = module.get<CustomerNotesService>(CustomerNotesService);
    prismaService = module.get<PrismaService>(PrismaService);
    cacheManager = module.get<Cache>(CACHE_MANAGER);

    // Reset all mocks before each test
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const createDto = {
      userId: 3,
      note: 'Test müşteri notu',
    };

    it('should create a customer note successfully', async () => {
      // Arrange
      mockPrismaService.staff.findUnique.mockResolvedValue(mockStaff);
      mockPrismaService.user.findUnique.mockResolvedValue(mockCustomer);
      mockPrismaService.customerNote.create.mockResolvedValue(mockCustomerNote);
      mockCacheManager.reset.mockResolvedValue(undefined);

      // Act
      const result = await service.create(createDto, 2);

      // Assert
      expect(result).toEqual(mockCustomerNote);
      expect(mockPrismaService.staff.findUnique).toHaveBeenCalledWith({
        where: { userId: 2 },
        include: { user: true },
      });
      expect(mockPrismaService.user.findUnique).toHaveBeenCalledWith({
        where: { id: 3 },
      });
      expect(mockPrismaService.customerNote.create).toHaveBeenCalledWith({
        data: {
          userId: 3,
          staffId: 1,
          note: 'Test müşteri notu',
        },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          staff: {
            include: {
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
        },
      });
    });

    it('should throw ForbiddenException if user is not staff', async () => {
      // Arrange
      mockPrismaService.staff.findUnique.mockResolvedValue(null);

      // Act & Assert
      await expect(service.create(createDto, 2)).rejects.toThrow(
        ForbiddenException,
      );
      expect(mockPrismaService.staff.findUnique).toHaveBeenCalledWith({
        where: { userId: 2 },
        include: { user: true },
      });
    });

    it('should throw ForbiddenException if staff is inactive', async () => {
      // Arrange
      const inactiveStaff = { ...mockStaff, isActive: false };
      mockPrismaService.staff.findUnique.mockResolvedValue(inactiveStaff);

      // Act & Assert
      await expect(service.create(createDto, 2)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should throw NotFoundException if customer not found', async () => {
      // Arrange
      mockPrismaService.staff.findUnique.mockResolvedValue(mockStaff);
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      // Act & Assert
      await expect(service.create(createDto, 2)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException if user is not customer', async () => {
      // Arrange
      const nonCustomer = { ...mockCustomer, role: UserRole.STAFF };
      mockPrismaService.staff.findUnique.mockResolvedValue(mockStaff);
      mockPrismaService.user.findUnique.mockResolvedValue(nonCustomer);

      // Act & Assert
      await expect(service.create(createDto, 2)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('findAll', () => {
    const query = {
      page: 1,
      limit: 10,
    };

    const mockAdmin = {
      id: 1,
      role: UserRole.ADMIN,
      staff: null,
    };

    it('should return paginated customer notes for admin', async () => {
      // Arrange
      const mockResult = {
        notes: [mockCustomerNote],
        total: 1,
        page: 1,
        limit: 10,
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockAdmin);
      mockCacheManager.get.mockResolvedValue(null);
      mockPrismaService.customerNote.count.mockResolvedValue(1);
      mockPrismaService.customerNote.findMany.mockResolvedValue([
        mockCustomerNote,
      ]);
      mockCacheManager.set.mockResolvedValue(undefined);

      // Act
      const result = await service.findAll(query, 1);

      // Assert
      expect(result).toEqual(mockResult);
      expect(mockPrismaService.customerNote.count).toHaveBeenCalled();
      expect(mockPrismaService.customerNote.findMany).toHaveBeenCalled();
    });

    it('should throw ForbiddenException for customer role', async () => {
      // Arrange
      mockPrismaService.user.findUnique.mockResolvedValue(mockCustomer);

      // Act & Assert
      await expect(service.findAll(query, 3)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should return cached result if available', async () => {
      // Arrange
      const cachedResult = {
        notes: [mockCustomerNote],
        total: 1,
        page: 1,
        limit: 10,
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockAdmin);
      mockCacheManager.get.mockResolvedValue(cachedResult);

      // Act
      const result = await service.findAll(query, 1);

      // Assert
      expect(result).toEqual(cachedResult);
      expect(mockPrismaService.customerNote.count).not.toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should return customer note for admin', async () => {
      // Arrange
      const mockAdmin = {
        id: 1,
        role: UserRole.ADMIN,
        staff: null,
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockAdmin);
      mockCacheManager.get.mockResolvedValue(null);
      mockPrismaService.customerNote.findUnique.mockResolvedValue(
        mockCustomerNote,
      );
      mockCacheManager.set.mockResolvedValue(undefined);

      // Act
      const result = await service.findOne(1, 1);

      // Assert
      expect(result).toEqual(mockCustomerNote);
      expect(mockPrismaService.customerNote.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          staff: {
            include: {
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
        },
      });
    });

    it('should throw NotFoundException if note not found', async () => {
      // Arrange
      const mockAdmin = {
        id: 1,
        role: UserRole.ADMIN,
        staff: null,
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockAdmin);
      mockCacheManager.get.mockResolvedValue(null);
      mockPrismaService.customerNote.findUnique.mockResolvedValue(null);

      // Act & Assert
      await expect(service.findOne(1, 1)).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if staff tries to access other staff note', async () => {
      // Arrange
      const mockStaffUser = {
        id: 4,
        role: UserRole.STAFF,
        staff: { id: 2 }, // Different staff ID
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockStaffUser);
      mockCacheManager.get.mockResolvedValue(null);
      mockPrismaService.customerNote.findUnique.mockResolvedValue(
        mockCustomerNote,
      );

      // Act & Assert
      await expect(service.findOne(1, 4)).rejects.toThrow(ForbiddenException);
    });
  });

  describe('update', () => {
    const updateDto = {
      note: 'Güncellenmiş not',
    };

    it('should update customer note successfully', async () => {
      // Arrange
      const mockAdmin = {
        id: 1,
        role: UserRole.ADMIN,
        staff: null,
      };

      const updatedNote = { ...mockCustomerNote, note: 'Güncellenmiş not' };

      // Mock findOne method
      jest.spyOn(service, 'findOne').mockResolvedValue(mockCustomerNote);
      mockPrismaService.user.findUnique.mockResolvedValue(mockAdmin);
      mockPrismaService.customerNote.update.mockResolvedValue(updatedNote);
      mockCacheManager.reset.mockResolvedValue(undefined);

      // Act
      const result = await service.update(1, updateDto, 1);

      // Assert
      expect(result).toEqual(updatedNote);
      expect(mockPrismaService.customerNote.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { note: 'Güncellenmiş not' },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          staff: {
            include: {
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
        },
      });
    });

    it('should throw ForbiddenException if staff tries to update other staff note', async () => {
      // Arrange
      const mockStaffUser = {
        id: 4,
        role: UserRole.STAFF,
        staff: { id: 2 }, // Different staff ID
      };

      jest.spyOn(service, 'findOne').mockResolvedValue(mockCustomerNote);
      mockPrismaService.user.findUnique.mockResolvedValue(mockStaffUser);

      // Act & Assert
      await expect(service.update(1, updateDto, 4)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('remove', () => {
    it('should delete customer note successfully', async () => {
      // Arrange
      const mockAdmin = {
        id: 1,
        role: UserRole.ADMIN,
        staff: null,
      };

      jest.spyOn(service, 'findOne').mockResolvedValue(mockCustomerNote);
      mockPrismaService.user.findUnique.mockResolvedValue(mockAdmin);
      mockPrismaService.customerNote.delete.mockResolvedValue(mockCustomerNote);
      mockCacheManager.reset.mockResolvedValue(undefined);

      // Act
      const result = await service.remove(1, 1);

      // Assert
      expect(result).toEqual(mockCustomerNote);
      expect(mockPrismaService.customerNote.delete).toHaveBeenCalledWith({
        where: { id: 1 },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          staff: {
            include: {
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
        },
      });
    });
  });

  describe('getCustomerHistory', () => {
    it('should return customer note history', async () => {
      // Arrange
      const mockAdmin = {
        id: 1,
        role: UserRole.ADMIN,
        staff: null,
      };

      mockPrismaService.user.findUnique
        .mockResolvedValueOnce(mockAdmin) // First call for requesting user
        .mockResolvedValueOnce(mockCustomer); // Second call for customer
      mockCacheManager.get.mockResolvedValue(null);
      mockPrismaService.customerNote.findMany.mockResolvedValue([
        mockCustomerNote,
      ]);
      mockCacheManager.set.mockResolvedValue(undefined);

      // Act
      const result = await service.getCustomerHistory(3, 1);

      // Assert
      expect(result).toEqual([mockCustomerNote]);
      expect(mockPrismaService.customerNote.findMany).toHaveBeenCalledWith({
        where: { userId: 3 },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          staff: {
            include: {
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });
    });

    it('should throw NotFoundException if customer not found', async () => {
      // Arrange
      const mockAdmin = {
        id: 1,
        role: UserRole.ADMIN,
        staff: null,
      };

      mockPrismaService.user.findUnique
        .mockResolvedValueOnce(mockAdmin)
        .mockResolvedValueOnce(null);

      // Act & Assert
      await expect(service.getCustomerHistory(3, 1)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
