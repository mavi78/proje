import { Test, TestingModule } from '@nestjs/testing';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { StaffService } from './staff.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { UserRole, DayOfWeek } from '@prisma/client';

describe('StaffService', () => {
  let service: StaffService;
  let prismaService: PrismaService;
  let cacheManager: any;

  const mockUser = {
    id: 1,
    email: 'staff@example.com',
    firstName: 'Staff',
    lastName: 'User',
    phone: '1234567890',
    role: UserRole.CUSTOMER,
  };

  const mockStaff = {
    id: 1,
    userId: 1,
    specialization: 'Saç Kesimi',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    user: mockUser,
  };

  const mockCacheManager = {
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
  };

  const mockPrismaService = {
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    staff: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    appointment: {
      count: jest.fn(),
      findMany: jest.fn(),
    },
    workingHours: {
      create: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StaffService,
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

    service = module.get<StaffService>(StaffService);
    prismaService = module.get<PrismaService>(PrismaService);
    cacheManager = module.get(CACHE_MANAGER);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const createStaffDto = {
      userId: 1,
      specialization: 'Saç Kesimi',
      isActive: true,
    };

    it('should create a new staff member', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      mockPrismaService.staff.findUnique.mockResolvedValue(null);
      mockPrismaService.user.update.mockResolvedValue({
        ...mockUser,
        role: UserRole.STAFF,
      });
      mockPrismaService.staff.create.mockResolvedValue(mockStaff);

      const result = await service.create(createStaffDto);

      expect(result).toEqual(mockStaff);
      expect(mockPrismaService.user.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { role: UserRole.STAFF },
      });
      expect(mockPrismaService.staff.create).toHaveBeenCalledWith({
        data: {
          userId: 1,
          specialization: 'Saç Kesimi',
          isActive: true,
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              phone: true,
              role: true,
            },
          },
        },
      });
    });

    it('should throw NotFoundException if user not found', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(service.create(createStaffDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ConflictException if user is already staff', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      mockPrismaService.staff.findUnique.mockResolvedValue(mockStaff);

      await expect(service.create(createStaffDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('findAll', () => {
    it('should return all staff members from cache', async () => {
      const staffList = [mockStaff];
      mockCacheManager.get.mockResolvedValue(staffList);

      const result = await service.findAll();

      expect(result).toEqual(staffList);
      expect(mockCacheManager.get).toHaveBeenCalledWith('staff:all:all');
      expect(mockPrismaService.staff.findMany).not.toHaveBeenCalled();
    });

    it('should return all staff members from database when not in cache', async () => {
      const staffList = [mockStaff];
      mockCacheManager.get.mockResolvedValue(null);
      mockPrismaService.staff.findMany.mockResolvedValue(staffList);

      const result = await service.findAll();

      expect(result).toEqual(staffList);
      expect(mockCacheManager.get).toHaveBeenCalledWith('staff:all:all');
      expect(mockPrismaService.staff.findMany).toHaveBeenCalled();
      expect(mockCacheManager.set).toHaveBeenCalledWith(
        'staff:all:all',
        staffList,
        300,
      );
    });

    it('should filter by active status', async () => {
      const staffList = [mockStaff];
      mockCacheManager.get.mockResolvedValue(null);
      mockPrismaService.staff.findMany.mockResolvedValue(staffList);

      await service.findAll(true);

      expect(mockCacheManager.get).toHaveBeenCalledWith('staff:all:true');
      expect(mockPrismaService.staff.findMany).toHaveBeenCalledWith({
        where: { isActive: true },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              phone: true,
              role: true,
            },
          },
          _count: {
            select: {
              appointments: true,
              workingHours: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });
    });
  });

  describe('findOne', () => {
    it('should return staff by id', async () => {
      mockPrismaService.staff.findUnique.mockResolvedValue(mockStaff);

      const result = await service.findOne(1);

      expect(result).toEqual(mockStaff);
      expect(mockPrismaService.staff.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              phone: true,
              role: true,
            },
          },
          workingHours: true,
          _count: {
            select: {
              appointments: true,
            },
          },
        },
      });
    });
  });

  describe('findByUserId', () => {
    it('should return staff by user id', async () => {
      mockPrismaService.staff.findUnique.mockResolvedValue(mockStaff);

      const result = await service.findByUserId(1);

      expect(result).toEqual(mockStaff);
      expect(mockPrismaService.staff.findUnique).toHaveBeenCalledWith({
        where: { userId: 1 },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              phone: true,
              role: true,
            },
          },
          workingHours: true,
        },
      });
    });
  });

  describe('update', () => {
    const updateStaffDto = {
      specialization: 'Saç Boyama',
      isActive: false,
    };

    it('should update staff member', async () => {
      const updatedStaff = { ...mockStaff, ...updateStaffDto };
      mockPrismaService.staff.findUnique.mockResolvedValue(mockStaff);
      mockPrismaService.staff.update.mockResolvedValue(updatedStaff);

      const result = await service.update(1, updateStaffDto);

      expect(result).toEqual(updatedStaff);
      expect(mockPrismaService.staff.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: updateStaffDto,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              phone: true,
              role: true,
            },
          },
        },
      });
    });

    it('should throw NotFoundException if staff not found', async () => {
      mockPrismaService.staff.findUnique.mockResolvedValue(null);

      await expect(service.update(1, updateStaffDto)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('should remove staff member', async () => {
      mockPrismaService.staff.findUnique.mockResolvedValue(mockStaff);
      mockPrismaService.appointment.count.mockResolvedValue(0);
      mockPrismaService.user.update.mockResolvedValue({
        ...mockUser,
        role: UserRole.CUSTOMER,
      });
      mockPrismaService.staff.delete.mockResolvedValue(mockStaff);

      const result = await service.remove(1);

      expect(result).toEqual(mockStaff);
      expect(mockPrismaService.user.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { role: UserRole.CUSTOMER },
      });
      expect(mockPrismaService.staff.delete).toHaveBeenCalledWith({
        where: { id: 1 },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              phone: true,
              role: true,
            },
          },
        },
      });
    });

    it('should throw NotFoundException if staff not found', async () => {
      mockPrismaService.staff.findUnique.mockResolvedValue(null);

      await expect(service.remove(1)).rejects.toThrow(NotFoundException);
    });

    it('should throw ConflictException if staff has active appointments', async () => {
      mockPrismaService.staff.findUnique.mockResolvedValue(mockStaff);
      mockPrismaService.appointment.count.mockResolvedValue(2);

      await expect(service.remove(1)).rejects.toThrow(ConflictException);
    });
  });

  describe('getDashboardData', () => {
    it('should return dashboard data for staff', async () => {
      const todayAppointments = [
        {
          id: 1,
          status: 'CONFIRMED',
          appointmentDate: new Date(),
          service: { name: 'Saç Kesimi' },
          user: { firstName: 'John', lastName: 'Doe' },
        },
      ];

      mockPrismaService.staff.findUnique.mockResolvedValue(mockStaff);
      mockPrismaService.appointment.findMany.mockResolvedValue(
        todayAppointments,
      );

      const result = await service.getDashboardData(1);

      expect(result).toHaveProperty('staff');
      expect(result).toHaveProperty('todayAppointments');
      expect(result).toHaveProperty('stats');
      expect(result.stats.todayTotal).toBe(1);
      expect(result.stats.todayConfirmed).toBe(1);
    });

    it('should throw NotFoundException if staff not found', async () => {
      mockPrismaService.staff.findUnique.mockResolvedValue(null);

      await expect(service.getDashboardData(1)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('blockAvailability', () => {
    const startDate = new Date('2024-01-01T09:00:00Z');
    const endDate = new Date('2024-01-01T17:00:00Z');

    it('should block staff availability', async () => {
      const blockRecord = {
        id: 1,
        staffId: 1,
        specificDate: startDate,
        startTime: '00:00',
        endTime: '00:00',
        isSpecialDay: true,
      };

      mockPrismaService.staff.findUnique.mockResolvedValue(mockStaff);
      mockPrismaService.appointment.findMany.mockResolvedValue([]);
      mockPrismaService.workingHours.create.mockResolvedValue(blockRecord);

      const result = await service.blockAvailability(1, startDate, endDate);

      expect(result).toEqual(blockRecord);
      expect(mockPrismaService.workingHours.create).toHaveBeenCalledWith({
        data: {
          staffId: 1,
          specificDate: startDate,
          startTime: '00:00',
          endTime: '00:00',
          isSpecialDay: true,
        },
      });
    });

    it('should throw NotFoundException if staff not found', async () => {
      mockPrismaService.staff.findUnique.mockResolvedValue(null);

      await expect(
        service.blockAvailability(1, startDate, endDate),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ConflictException if conflicting appointments exist', async () => {
      const conflictingAppointments = [
        { id: 1, appointmentDate: new Date('2024-01-01T10:00:00Z') },
      ];

      mockPrismaService.staff.findUnique.mockResolvedValue(mockStaff);
      mockPrismaService.appointment.findMany.mockResolvedValue(
        conflictingAppointments,
      );

      await expect(
        service.blockAvailability(1, startDate, endDate),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('setWorkingHours', () => {
    it('should set working hours for staff', async () => {
      const workingHour = {
        id: 1,
        staffId: 1,
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '09:00',
        endTime: '17:00',
        isSpecialDay: false,
      };

      mockPrismaService.staff.findUnique.mockResolvedValue(mockStaff);
      mockPrismaService.workingHours.findFirst.mockResolvedValue(null);
      mockPrismaService.workingHours.create.mockResolvedValue(workingHour);

      const result = await service.setWorkingHours(
        1,
        DayOfWeek.MONDAY,
        '09:00',
        '17:00',
      );

      expect(result).toEqual(workingHour);
      expect(mockPrismaService.workingHours.create).toHaveBeenCalledWith({
        data: {
          staffId: 1,
          dayOfWeek: DayOfWeek.MONDAY,
          startTime: '09:00',
          endTime: '17:00',
          isSpecialDay: false,
        },
      });
    });

    it('should update existing working hours', async () => {
      const existingWorkingHour = {
        id: 1,
        staffId: 1,
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '08:00',
        endTime: '16:00',
        isSpecialDay: false,
      };

      const updatedWorkingHour = {
        ...existingWorkingHour,
        startTime: '09:00',
        endTime: '17:00',
      };

      mockPrismaService.staff.findUnique.mockResolvedValue(mockStaff);
      mockPrismaService.workingHours.findFirst.mockResolvedValue(
        existingWorkingHour,
      );
      mockPrismaService.workingHours.update.mockResolvedValue(
        updatedWorkingHour,
      );

      const result = await service.setWorkingHours(
        1,
        DayOfWeek.MONDAY,
        '09:00',
        '17:00',
      );

      expect(result).toEqual(updatedWorkingHour);
      expect(mockPrismaService.workingHours.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: {
          startTime: '09:00',
          endTime: '17:00',
        },
      });
    });

    it('should throw NotFoundException if staff not found', async () => {
      mockPrismaService.staff.findUnique.mockResolvedValue(null);

      await expect(
        service.setWorkingHours(1, DayOfWeek.MONDAY, '09:00', '17:00'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException for invalid time format', async () => {
      mockPrismaService.staff.findUnique.mockResolvedValue(mockStaff);

      await expect(
        service.setWorkingHours(1, DayOfWeek.MONDAY, '25:00', '17:00'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if start time is after end time', async () => {
      mockPrismaService.staff.findUnique.mockResolvedValue(mockStaff);

      await expect(
        service.setWorkingHours(1, DayOfWeek.MONDAY, '18:00', '17:00'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getWorkingHours', () => {
    it('should return working hours for staff', async () => {
      const workingHours = [
        {
          id: 1,
          staffId: 1,
          dayOfWeek: DayOfWeek.MONDAY,
          startTime: '09:00',
          endTime: '17:00',
          isSpecialDay: false,
        },
      ];

      mockPrismaService.staff.findUnique.mockResolvedValue(mockStaff);
      mockPrismaService.workingHours.findMany.mockResolvedValue(workingHours);

      const result = await service.getWorkingHours(1);

      expect(result).toEqual(workingHours);
      expect(mockPrismaService.workingHours.findMany).toHaveBeenCalledWith({
        where: {
          staffId: 1,
          isSpecialDay: false,
        },
        orderBy: {
          dayOfWeek: 'asc',
        },
      });
    });

    it('should throw NotFoundException if staff not found', async () => {
      mockPrismaService.staff.findUnique.mockResolvedValue(null);

      await expect(service.getWorkingHours(1)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
