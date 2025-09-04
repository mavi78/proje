import { Test, TestingModule } from '@nestjs/testing';
import { WorkingHoursController } from './working-hours.controller';
import { WorkingHoursService } from './working-hours.service';
import { DayOfWeek } from '@prisma/client';

/**
 * WorkingHoursController unit testleri
 * Controller'ın tüm endpoint'lerini test eder
 */
describe('WorkingHoursController', () => {
  let controller: WorkingHoursController;
  let service: WorkingHoursService;

  // Mock data
  const mockWorkingHours = {
    id: 1,
    staffId: 1,
    dayOfWeek: DayOfWeek.MONDAY,
    startTime: '09:00',
    endTime: '18:00',
    specificDate: null,
    isSpecialDay: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    staff: {
      id: 1,
      userId: 1,
      specialization: 'Hair Styling',
      isActive: true,
      user: {
        id: 1,
        firstName: 'John',
        lastName: 'Doe',
      },
    },
  };

  // Mock WorkingHoursService
  const mockWorkingHoursService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    calculateAvailability: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [WorkingHoursController],
      providers: [
        {
          provide: WorkingHoursService,
          useValue: mockWorkingHoursService,
        },
      ],
    }).compile();

    controller = module.get<WorkingHoursController>(WorkingHoursController);
    service = module.get<WorkingHoursService>(WorkingHoursService);

    // Mock'ları temizle
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    const createDto = {
      staffId: 1,
      dayOfWeek: DayOfWeek.MONDAY,
      startTime: '09:00',
      endTime: '18:00',
      isSpecialDay: false,
    };

    it('yeni çalışma saati oluşturması', async () => {
      mockWorkingHoursService.create.mockResolvedValue(mockWorkingHours);

      const result = await controller.create(createDto);

      expect(result).toEqual(mockWorkingHours);
      expect(service.create).toHaveBeenCalledWith(createDto);
    });
  });

  describe('findAll', () => {
    it('tüm çalışma saatlerini getirmesi', async () => {
      const query = { staffId: 1 };
      mockWorkingHoursService.findAll.mockResolvedValue([mockWorkingHours]);

      const result = await controller.findAll(query);

      expect(result).toEqual([mockWorkingHours]);
      expect(service.findAll).toHaveBeenCalledWith(query);
    });
  });

  describe('checkAvailability', () => {
    it('müsaitlik kontrolü yapması', async () => {
      const dateString = '2024-12-30';
      const staffId = 1;
      const availabilityResult = {
        isAvailable: true,
        workingHours: [mockWorkingHours],
      };

      mockWorkingHoursService.calculateAvailability.mockResolvedValue(
        availabilityResult,
      );

      const result = await controller.checkAvailability(dateString, staffId);

      expect(result).toEqual(availabilityResult);
      expect(service.calculateAvailability).toHaveBeenCalledWith(
        new Date(dateString),
        staffId,
      );
    });

    it('staffId olmadan müsaitlik kontrolü yapması', async () => {
      const dateString = '2024-12-30';
      const availabilityResult = {
        isAvailable: true,
        workingHours: [mockWorkingHours],
      };

      mockWorkingHoursService.calculateAvailability.mockResolvedValue(
        availabilityResult,
      );

      const result = await controller.checkAvailability(dateString);

      expect(result).toEqual(availabilityResult);
      expect(service.calculateAvailability).toHaveBeenCalledWith(
        new Date(dateString),
        undefined,
      );
    });
  });

  describe('findOne', () => {
    it('ID ile çalışma saati getirmesi', async () => {
      mockWorkingHoursService.findOne.mockResolvedValue(mockWorkingHours);

      const result = await controller.findOne(1);

      expect(result).toEqual(mockWorkingHours);
      expect(service.findOne).toHaveBeenCalledWith(1);
    });
  });

  describe('update', () => {
    const updateDto = {
      startTime: '10:00',
      endTime: '19:00',
    };

    it('çalışma saati güncellemesi yapması', async () => {
      const updatedWorkingHours = { ...mockWorkingHours, ...updateDto };
      mockWorkingHoursService.update.mockResolvedValue(updatedWorkingHours);

      const result = await controller.update(1, updateDto);

      expect(result).toEqual(updatedWorkingHours);
      expect(service.update).toHaveBeenCalledWith(1, updateDto);
    });
  });

  describe('remove', () => {
    it('çalışma saati silmesi yapması', async () => {
      mockWorkingHoursService.remove.mockResolvedValue(mockWorkingHours);

      const result = await controller.remove(1);

      expect(result).toEqual(mockWorkingHours);
      expect(service.remove).toHaveBeenCalledWith(1);
    });
  });
});
