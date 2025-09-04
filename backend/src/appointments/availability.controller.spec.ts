import { Test, TestingModule } from '@nestjs/testing';
import { AvailabilityController } from './availability.controller';
import { AvailabilityService } from './availability.service';
import { AvailabilityQueryDto } from './dto/availability-query.dto';
import {
  TimeSlot,
  DayAvailability,
  StaffCapacity,
} from './interfaces/availability.interface';

/**
 * AvailabilityController test suite
 * Randevu müsaitlik controller'ı için unit testler
 */
describe('AvailabilityController', () => {
  let controller: AvailabilityController;
  let availabilityService: AvailabilityService;

  // Mock data
  const mockTimeSlots: TimeSlot[] = [
    {
      startTime: '09:00',
      endTime: '10:30',
      staffId: 1,
      staff: {
        id: 1,
        user: {
          firstName: 'Ayşe',
          lastName: 'Yılmaz',
        },
        specialization: 'Saç Kesimi',
      },
      isAvailable: true,
    },
    {
      startTime: '11:00',
      endTime: '12:30',
      staffId: 1,
      staff: {
        id: 1,
        user: {
          firstName: 'Ayşe',
          lastName: 'Yılmaz',
        },
        specialization: 'Saç Kesimi',
      },
      isAvailable: false,
      unavailableReason: 'Çalışan müsait değil',
    },
  ];

  const mockDayAvailability: DayAvailability = {
    date: '2024-01-15',
    timeSlots: mockTimeSlots,
    isWorkingDay: true,
  };

  const mockStaffCapacities: StaffCapacity[] = [
    {
      staffId: 1,
      staff: {
        id: 1,
        user: {
          firstName: 'Ayşe',
          lastName: 'Yılmaz',
        },
        specialization: 'Saç Kesimi',
        isActive: true,
      },
      totalCapacity: 480,
      usedCapacity: 90,
      remainingCapacity: 390,
      utilizationRate: 0.1875,
    },
  ];

  beforeEach(async () => {
    const mockAvailabilityService = {
      getAvailableTimeSlots: jest.fn(),
      getDayAvailability: jest.fn(),
      getStaffCapacities: jest.fn(),
      clearAvailabilityCache: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AvailabilityController],
      providers: [
        {
          provide: AvailabilityService,
          useValue: mockAvailabilityService,
        },
      ],
    }).compile();

    controller = module.get<AvailabilityController>(AvailabilityController);
    availabilityService = module.get<AvailabilityService>(AvailabilityService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getTimeSlots', () => {
    it('should return available time slots', async () => {
      // Arrange
      const query: AvailabilityQueryDto = {
        date: '2024-01-15',
        serviceId: 1,
      };

      (
        availabilityService.getAvailableTimeSlots as jest.Mock
      ).mockResolvedValue(mockTimeSlots);

      // Act
      const result = await controller.getTimeSlots(query);

      // Assert
      expect(result).toEqual(mockTimeSlots);
      expect(availabilityService.getAvailableTimeSlots).toHaveBeenCalledWith(
        query.date,
        query.serviceId,
        query.staffId,
      );
    });

    it('should handle staff-specific query', async () => {
      // Arrange
      const query: AvailabilityQueryDto = {
        date: '2024-01-15',
        serviceId: 1,
        staffId: 1,
      };

      const staffSpecificSlots = mockTimeSlots.filter(
        (slot) => slot.staffId === 1,
      );

      (
        availabilityService.getAvailableTimeSlots as jest.Mock
      ).mockResolvedValue(staffSpecificSlots);

      // Act
      const result = await controller.getTimeSlots(query);

      // Assert
      expect(result).toEqual(staffSpecificSlots);
      expect(availabilityService.getAvailableTimeSlots).toHaveBeenCalledWith(
        query.date,
        query.serviceId,
        query.staffId,
      );
    });
  });

  describe('getDayAvailability', () => {
    it('should return day availability information', async () => {
      // Arrange
      const query: AvailabilityQueryDto = {
        date: '2024-01-15',
        serviceId: 1,
      };

      (availabilityService.getDayAvailability as jest.Mock).mockResolvedValue(
        mockDayAvailability,
      );

      // Act
      const result = await controller.getDayAvailability(query);

      // Assert
      expect(result).toEqual(mockDayAvailability);
      expect(availabilityService.getDayAvailability).toHaveBeenCalledWith(
        query.date,
        query.serviceId,
        query.staffId,
      );
    });

    it('should handle non-working day', async () => {
      // Arrange
      const query: AvailabilityQueryDto = {
        date: '2024-01-14', // Sunday
        serviceId: 1,
      };

      const nonWorkingDay: DayAvailability = {
        date: '2024-01-14',
        timeSlots: [],
        isWorkingDay: false,
        nonWorkingReason: 'Çalışma günü değil',
      };

      (availabilityService.getDayAvailability as jest.Mock).mockResolvedValue(
        nonWorkingDay,
      );

      // Act
      const result = await controller.getDayAvailability(query);

      // Assert
      expect(result).toEqual(nonWorkingDay);
      expect(result.isWorkingDay).toBe(false);
      expect(result.nonWorkingReason).toBe('Çalışma günü değil');
    });
  });

  describe('getStaffCapacities', () => {
    it('should return staff capacities for all staff', async () => {
      // Arrange
      const date = '2024-01-15';

      (availabilityService.getStaffCapacities as jest.Mock).mockResolvedValue(
        mockStaffCapacities,
      );

      // Act
      const result = await controller.getStaffCapacities(date);

      // Assert
      expect(result).toEqual(mockStaffCapacities);
      expect(availabilityService.getStaffCapacities).toHaveBeenCalledWith(
        date,
        undefined,
      );
    });

    it('should return capacity for specific staff', async () => {
      // Arrange
      const date = '2024-01-15';
      const staffId = 1;

      const specificStaffCapacity = mockStaffCapacities.filter(
        (capacity) => capacity.staffId === staffId,
      );

      (availabilityService.getStaffCapacities as jest.Mock).mockResolvedValue(
        specificStaffCapacity,
      );

      // Act
      const result = await controller.getStaffCapacities(date, staffId);

      // Assert
      expect(result).toEqual(specificStaffCapacity);
      expect(availabilityService.getStaffCapacities).toHaveBeenCalledWith(
        date,
        staffId,
      );
    });

    it('should show correct utilization rate calculation', async () => {
      // Arrange
      const date = '2024-01-15';
      const highUtilizationCapacity: StaffCapacity[] = [
        {
          ...mockStaffCapacities[0],
          usedCapacity: 400,
          remainingCapacity: 80,
          utilizationRate: 0.833, // 400/480
        },
      ];

      (availabilityService.getStaffCapacities as jest.Mock).mockResolvedValue(
        highUtilizationCapacity,
      );

      // Act
      const result = await controller.getStaffCapacities(date);

      // Assert
      expect(result[0].utilizationRate).toBeCloseTo(0.833, 2);
      expect(result[0].usedCapacity + result[0].remainingCapacity).toBe(
        result[0].totalCapacity,
      );
    });
  });

  describe('clearCache', () => {
    it('should clear all cache when no parameters provided', async () => {
      // Arrange
      (
        availabilityService.clearAvailabilityCache as jest.Mock
      ).mockResolvedValue(undefined);

      // Act
      const result = await controller.clearCache();

      // Assert
      expect(result).toEqual({ message: 'Cache başarıyla temizlendi' });
      expect(availabilityService.clearAvailabilityCache).toHaveBeenCalledWith(
        undefined,
        undefined,
      );
    });

    it('should clear cache for specific date', async () => {
      // Arrange
      const date = '2024-01-15';

      (
        availabilityService.clearAvailabilityCache as jest.Mock
      ).mockResolvedValue(undefined);

      // Act
      const result = await controller.clearCache(date);

      // Assert
      expect(result).toEqual({ message: 'Cache başarıyla temizlendi' });
      expect(availabilityService.clearAvailabilityCache).toHaveBeenCalledWith(
        date,
        undefined,
      );
    });

    it('should clear cache for specific staff', async () => {
      // Arrange
      const date = '2024-01-15';
      const staffId = 1;

      (
        availabilityService.clearAvailabilityCache as jest.Mock
      ).mockResolvedValue(undefined);

      // Act
      const result = await controller.clearCache(date, staffId);

      // Assert
      expect(result).toEqual({ message: 'Cache başarıyla temizlendi' });
      expect(availabilityService.clearAvailabilityCache).toHaveBeenCalledWith(
        date,
        staffId,
      );
    });
  });

  describe('Integration scenarios', () => {
    it('should handle peak hours with limited availability', async () => {
      // Arrange
      const query: AvailabilityQueryDto = {
        date: '2024-01-15',
        serviceId: 1,
      };

      const peakHourSlots: TimeSlot[] = [
        {
          startTime: '14:00',
          endTime: '15:30',
          staffId: 1,
          isAvailable: false,
          unavailableReason: 'Çalışan müsait değil',
        },
        {
          startTime: '16:00',
          endTime: '17:30',
          staffId: 1,
          isAvailable: true,
        },
      ];

      (
        availabilityService.getAvailableTimeSlots as jest.Mock
      ).mockResolvedValue(peakHourSlots);

      // Act
      const result = await controller.getTimeSlots(query);

      // Assert
      const availableSlots = result.filter((slot) => slot.isAvailable);
      const unavailableSlots = result.filter((slot) => !slot.isAvailable);

      expect(availableSlots).toHaveLength(1);
      expect(unavailableSlots).toHaveLength(1);
      expect(unavailableSlots[0].unavailableReason).toBe(
        'Çalışan müsait değil',
      );
    });

    it('should handle multiple staff members with different availabilities', async () => {
      // Arrange
      const query: AvailabilityQueryDto = {
        date: '2024-01-15',
        serviceId: 1,
      };

      const multiStaffSlots: TimeSlot[] = [
        {
          startTime: '09:00',
          endTime: '10:30',
          staffId: 1,
          staff: {
            id: 1,
            user: { firstName: 'Ayşe', lastName: 'Yılmaz' },
            specialization: 'Saç Kesimi',
          },
          isAvailable: true,
        },
        {
          startTime: '09:00',
          endTime: '10:30',
          staffId: 2,
          staff: {
            id: 2,
            user: { firstName: 'Mehmet', lastName: 'Demir' },
            specialization: 'Saç Boyama',
          },
          isAvailable: false,
          unavailableReason: 'Çalışan müsait değil',
        },
      ];

      (
        availabilityService.getAvailableTimeSlots as jest.Mock
      ).mockResolvedValue(multiStaffSlots);

      // Act
      const result = await controller.getTimeSlots(query);

      // Assert
      const staff1Slots = result.filter((slot) => slot.staffId === 1);
      const staff2Slots = result.filter((slot) => slot.staffId === 2);

      expect(staff1Slots[0].isAvailable).toBe(true);
      expect(staff2Slots[0].isAvailable).toBe(false);
    });
  });
});
