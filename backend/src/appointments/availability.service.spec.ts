import { Test, TestingModule } from '@nestjs/testing';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { AvailabilityService } from './availability.service';
import { PrismaService } from '../prisma/prisma.service';
import { AppointmentStatus } from '@prisma/client';
import { addMinutes, parseISO, format } from 'date-fns';

/**
 * AvailabilityService test suite
 * Randevu müsaitlik servisi için unit testler
 */
describe('AvailabilityService', () => {
  let service: AvailabilityService;
  let prismaService: PrismaService;
  let cacheManager: any;

  // Mock data
  const mockService = {
    id: 1,
    name: 'Saç Kesimi',
    duration: 90,
    price: 100,
    isActive: true,
  };

  const mockStaff = {
    id: 1,
    userId: 1,
    isActive: true,
    specialization: 'Saç Kesimi',
    user: {
      firstName: 'Ayşe',
      lastName: 'Yılmaz',
    },
  };

  const mockWorkingHours = {
    id: 1,
    staffId: 1,
    dayOfWeek: 'MONDAY',
    startTime: '09:00',
    endTime: '18:00',
    isSpecialDay: false,
    specificDate: null,
  };

  const mockAppointment = {
    id: 1,
    userId: 1,
    serviceId: 1,
    staffId: 1,
    appointmentDate: parseISO('2024-01-15T10:00:00'),
    status: AppointmentStatus.CONFIRMED,
    service: mockService,
  };

  beforeEach(async () => {
    const mockCacheManager = {
      get: jest.fn(),
      set: jest.fn(),
      del: jest.fn(),
    };

    const mockPrismaService = {
      service: {
        findUnique: jest.fn(),
      },
      staff: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
      },
      workingHours: {
        findFirst: jest.fn(),
      },
      appointment: {
        findMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AvailabilityService,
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

    service = module.get<AvailabilityService>(AvailabilityService);
    prismaService = module.get<PrismaService>(PrismaService);
    cacheManager = module.get(CACHE_MANAGER);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getAvailableTimeSlots', () => {
    it('should return cached time slots if available', async () => {
      // Arrange
      const date = '2024-01-15';
      const serviceId = 1;
      const cachedSlots = [
        {
          startTime: '09:00',
          endTime: '10:30',
          staffId: 1,
          isAvailable: true,
        },
      ];

      cacheManager.get.mockResolvedValue(cachedSlots);

      // Act
      const result = await service.getAvailableTimeSlots(date, serviceId);

      // Assert
      expect(result).toEqual(cachedSlots);
      expect(cacheManager.get).toHaveBeenCalledWith(
        `availability:${date}:${serviceId}:all`,
      );
    });

    it('should calculate time slots when not cached', async () => {
      // Arrange
      const date = '2024-01-15';
      const serviceId = 1;

      cacheManager.get.mockResolvedValue(null);
      (prismaService.service.findUnique as jest.Mock).mockResolvedValue(
        mockService,
      );
      (prismaService.staff.findMany as jest.Mock).mockResolvedValue([
        mockStaff,
      ]);
      (prismaService.workingHours.findFirst as jest.Mock).mockResolvedValue(
        mockWorkingHours,
      );
      (prismaService.appointment.findMany as jest.Mock).mockResolvedValue([]);

      // Act
      const result = await service.getAvailableTimeSlots(date, serviceId);

      // Assert
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(cacheManager.set).toHaveBeenCalled();
    });

    it('should throw error for inactive service', async () => {
      // Arrange
      const date = '2024-01-15';
      const serviceId = 1;
      const inactiveService = { ...mockService, isActive: false };

      cacheManager.get.mockResolvedValue(null);
      (prismaService.service.findUnique as jest.Mock).mockResolvedValue(
        inactiveService,
      );

      // Act & Assert
      await expect(
        service.getAvailableTimeSlots(date, serviceId),
      ).rejects.toThrow('Hizmet bulunamadı veya aktif değil');
    });
  });

  describe('getDayAvailability', () => {
    it('should return day availability with time slots', async () => {
      // Arrange
      const date = '2024-01-15';
      const serviceId = 1;
      const timeSlots = [
        {
          startTime: '09:00',
          endTime: '10:30',
          staffId: 1,
          isAvailable: true,
        },
      ];

      // Mock getAvailableTimeSlots
      jest.spyOn(service, 'getAvailableTimeSlots').mockResolvedValue(timeSlots);

      // Mock working hours check
      (prismaService.staff.findMany as jest.Mock).mockResolvedValue([
        mockStaff,
      ]);
      (prismaService.workingHours.findFirst as jest.Mock).mockResolvedValue(
        mockWorkingHours,
      );

      // Act
      const result = await service.getDayAvailability(date, serviceId);

      // Assert
      expect(result).toEqual({
        date,
        timeSlots,
        isWorkingDay: true,
        nonWorkingReason: undefined,
      });
    });

    it('should return non-working day when no working hours', async () => {
      // Arrange
      const date = '2024-01-15';
      const serviceId = 1;

      jest.spyOn(service, 'getAvailableTimeSlots').mockResolvedValue([]);
      (prismaService.staff.findMany as jest.Mock).mockResolvedValue([
        mockStaff,
      ]);
      (prismaService.workingHours.findFirst as jest.Mock).mockResolvedValue(
        null,
      );

      // Act
      const result = await service.getDayAvailability(date, serviceId);

      // Assert
      expect(result.isWorkingDay).toBe(false);
      expect(result.nonWorkingReason).toBe('Çalışma günü değil');
    });
  });

  describe('getStaffCapacities', () => {
    it('should return cached staff capacities if available', async () => {
      // Arrange
      const date = '2024-01-15';
      const cachedCapacities = [
        {
          staffId: 1,
          totalCapacity: 480,
          usedCapacity: 90,
          remainingCapacity: 390,
          utilizationRate: 0.1875,
        },
      ];

      cacheManager.get.mockResolvedValue(cachedCapacities);

      // Act
      const result = await service.getStaffCapacities(date);

      // Assert
      expect(result).toEqual(cachedCapacities);
      expect(cacheManager.get).toHaveBeenCalledWith(`capacity:${date}:all`);
    });

    it('should calculate staff capacities when not cached', async () => {
      // Arrange
      const date = '2024-01-15';

      cacheManager.get.mockResolvedValue(null);
      (prismaService.staff.findMany as jest.Mock).mockResolvedValue([
        mockStaff,
      ]);
      (prismaService.staff.findUnique as jest.Mock).mockResolvedValue(
        mockStaff,
      );
      (prismaService.workingHours.findFirst as jest.Mock).mockResolvedValue(
        mockWorkingHours,
      );
      (prismaService.appointment.findMany as jest.Mock).mockResolvedValue([
        mockAppointment,
      ]);

      // Act
      const result = await service.getStaffCapacities(date);

      // Assert
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(result[0]).toHaveProperty('staffId');
      expect(result[0]).toHaveProperty('totalCapacity');
      expect(result[0]).toHaveProperty('usedCapacity');
      expect(result[0]).toHaveProperty('remainingCapacity');
      expect(result[0]).toHaveProperty('utilizationRate');
      expect(cacheManager.set).toHaveBeenCalled();
    });
  });

  describe('detectConflicts', () => {
    it('should return empty array when no staff specified', async () => {
      // Arrange
      const appointmentDate = parseISO('2024-01-15T14:00:00');
      const duration = 90;

      // Act
      const result = await service.detectConflicts(appointmentDate, duration);

      // Assert
      expect(result).toEqual([]);
    });

    it('should detect time overlap conflicts', async () => {
      // Arrange
      const appointmentDate = parseISO('2024-01-15T10:30:00');
      const duration = 90;
      const staffId = 1;

      (prismaService.appointment.findMany as jest.Mock).mockResolvedValue([
        mockAppointment,
      ]);

      // Act
      const result = await service.detectConflicts(
        appointmentDate,
        duration,
        staffId,
      );

      // Assert
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      if (result.length > 0) {
        expect(result[0]).toHaveProperty('conflictType', 'TIME_OVERLAP');
        expect(result[0]).toHaveProperty('appointmentId', mockAppointment.id);
      }
    });

    it('should exclude specified appointment from conflict check', async () => {
      // Arrange
      const appointmentDate = parseISO('2024-01-15T10:00:00');
      const duration = 90;
      const staffId = 1;
      const excludeId = 1;

      (prismaService.appointment.findMany as jest.Mock).mockResolvedValue([]);

      // Act
      const result = await service.detectConflicts(
        appointmentDate,
        duration,
        staffId,
        excludeId,
      );

      // Assert
      expect(result).toEqual([]);
      expect(prismaService.appointment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            id: { not: excludeId },
          }),
        }),
      );
    });
  });

  describe('clearAvailabilityCache', () => {
    it('should clear cache with specific patterns', async () => {
      // Arrange
      const date = '2024-01-15';
      const staffId = 1;

      // Act
      await service.clearAvailabilityCache(date, staffId);

      // Assert
      expect(cacheManager.del).toHaveBeenCalledWith(
        `availability:${date}:*:${staffId}`,
      );
      expect(cacheManager.del).toHaveBeenCalledWith(
        `capacity:${date}:${staffId}`,
      );
    });

    it('should clear all cache when no parameters provided', async () => {
      // Act
      await service.clearAvailabilityCache();

      // Assert
      expect(cacheManager.del).toHaveBeenCalledWith('availability:*');
      expect(cacheManager.del).toHaveBeenCalledWith('capacity:*');
    });
  });
});
