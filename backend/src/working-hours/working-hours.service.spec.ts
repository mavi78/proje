import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { WorkingHoursService } from './working-hours.service';
import { PrismaService } from '../prisma/prisma.service';
import { DayOfWeek } from '@prisma/client';

/**
 * WorkingHoursService unit testleri
 * Çalışma saatleri yönetimi servisinin tüm fonksiyonlarını test eder
 */
describe('WorkingHoursService', () => {
  let service: WorkingHoursService;
  let prismaService: PrismaService;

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

  const mockStaff = {
    id: 1,
    userId: 1,
    specialization: 'Hair Styling',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  // Mock PrismaService
  const mockPrismaService = {
    workingHours: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    staff: {
      findUnique: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WorkingHoursService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<WorkingHoursService>(WorkingHoursService);
    prismaService = module.get<PrismaService>(PrismaService);

    // Mock'ları temizle
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const createDto = {
      staffId: 1,
      dayOfWeek: DayOfWeek.MONDAY,
      startTime: '09:00',
      endTime: '18:00',
      isSpecialDay: false,
    };

    it('başarılı çalışma saati oluşturması', async () => {
      mockPrismaService.staff.findUnique.mockResolvedValue(mockStaff);
      mockPrismaService.workingHours.findMany.mockResolvedValue([]);
      mockPrismaService.workingHours.create.mockResolvedValue(mockWorkingHours);

      const result = await service.create(createDto);

      expect(result).toEqual(mockWorkingHours);
      expect(mockPrismaService.staff.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
      });
      expect(mockPrismaService.workingHours.create).toHaveBeenCalled();
    });

    it('geçersiz saat formatı ile hata fırlatması', async () => {
      const invalidDto = { ...createDto, startTime: '25:00' };

      await expect(service.create(invalidDto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('başlangıç saati bitiş saatinden sonra ise hata fırlatması', async () => {
      const invalidDto = { ...createDto, startTime: '18:00', endTime: '09:00' };

      await expect(service.create(invalidDto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('minimum çalışma süresi kontrolü', async () => {
      const invalidDto = { ...createDto, startTime: '09:00', endTime: '09:15' };

      await expect(service.create(invalidDto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('çakışan çalışma saatleri ile hata fırlatması', async () => {
      mockPrismaService.staff.findUnique.mockResolvedValue(mockStaff);
      mockPrismaService.workingHours.findMany.mockResolvedValue([
        mockWorkingHours,
      ]);

      await expect(service.create(createDto)).rejects.toThrow(
        ConflictException,
      );
    });

    it('olmayan çalışan ile hata fırlatması', async () => {
      mockPrismaService.staff.findUnique.mockResolvedValue(null);

      await expect(service.create(createDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('pasif çalışan ile hata fırlatması', async () => {
      mockPrismaService.staff.findUnique.mockResolvedValue({
        ...mockStaff,
        isActive: false,
      });

      await expect(service.create(createDto)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('findAll', () => {
    it('tüm çalışma saatlerini getirmesi', async () => {
      mockPrismaService.workingHours.findMany.mockResolvedValue([
        mockWorkingHours,
      ]);

      const result = await service.findAll({});

      expect(result).toEqual([mockWorkingHours]);
      expect(mockPrismaService.workingHours.findMany).toHaveBeenCalled();
    });

    it('staffId ile filtreleme yapması', async () => {
      mockPrismaService.workingHours.findMany.mockResolvedValue([
        mockWorkingHours,
      ]);

      await service.findAll({ staffId: 1 });

      expect(mockPrismaService.workingHours.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            staffId: 1,
          }),
        }),
      );
    });

    it('dayOfWeek ile filtreleme yapması', async () => {
      mockPrismaService.workingHours.findMany.mockResolvedValue([
        mockWorkingHours,
      ]);

      await service.findAll({ dayOfWeek: DayOfWeek.MONDAY });

      expect(mockPrismaService.workingHours.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            dayOfWeek: DayOfWeek.MONDAY,
          }),
        }),
      );
    });
  });

  describe('findOne', () => {
    it('ID ile çalışma saati getirmesi', async () => {
      mockPrismaService.workingHours.findUnique.mockResolvedValue(
        mockWorkingHours,
      );

      const result = await service.findOne(1);

      expect(result).toEqual(mockWorkingHours);
      expect(mockPrismaService.workingHours.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        include: expect.any(Object),
      });
    });

    it('olmayan ID ile hata fırlatması', async () => {
      mockPrismaService.workingHours.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    const updateDto = {
      startTime: '10:00',
      endTime: '19:00',
    };

    it('başarılı güncelleme yapması', async () => {
      mockPrismaService.workingHours.findUnique.mockResolvedValue(
        mockWorkingHours,
      );
      mockPrismaService.workingHours.findMany.mockResolvedValue([]);
      mockPrismaService.workingHours.update.mockResolvedValue({
        ...mockWorkingHours,
        ...updateDto,
      });

      const result = await service.update(1, updateDto);

      expect(result.startTime).toBe('10:00');
      expect(result.endTime).toBe('19:00');
      expect(mockPrismaService.workingHours.update).toHaveBeenCalled();
    });

    it('olmayan kayıt ile hata fırlatması', async () => {
      mockPrismaService.workingHours.findUnique.mockResolvedValue(null);

      await expect(service.update(999, updateDto)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('başarılı silme işlemi yapması', async () => {
      mockPrismaService.workingHours.findUnique.mockResolvedValue(
        mockWorkingHours,
      );
      mockPrismaService.workingHours.delete.mockResolvedValue(mockWorkingHours);

      const result = await service.remove(1);

      expect(result).toEqual(mockWorkingHours);
      expect(mockPrismaService.workingHours.delete).toHaveBeenCalledWith({
        where: { id: 1 },
        include: expect.any(Object),
      });
    });

    it('olmayan kayıt ile hata fırlatması', async () => {
      mockPrismaService.workingHours.findUnique.mockResolvedValue(null);

      await expect(service.remove(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('calculateAvailability', () => {
    const testDate = new Date('2024-12-30'); // Pazartesi

    it('özel gün müsaitliği kontrolü yapması', async () => {
      const specialDayHours = {
        ...mockWorkingHours,
        isSpecialDay: true,
        specificDate: testDate,
      };

      // Mock'u her çağrı için ayrı ayrı ayarla
      mockPrismaService.workingHours.findMany.mockResolvedValueOnce([
        specialDayHours,
      ]); // Özel gün sorgusu

      const result = await service.calculateAvailability(testDate, 1);

      expect(mockPrismaService.workingHours.findMany).toHaveBeenCalledTimes(1);
      expect(result.isAvailable).toBe(true);
      expect(result.workingHours).toEqual([specialDayHours]);
    });

    it('normal gün müsaitliği kontrolü yapması', async () => {
      // Mock'u her çağrı için ayrı ayrı ayarla
      mockPrismaService.workingHours.findMany
        .mockResolvedValueOnce([]) // Özel gün sorgusu
        .mockResolvedValueOnce([mockWorkingHours]); // Normal gün sorgusu

      const result = await service.calculateAvailability(testDate, 1);

      expect(mockPrismaService.workingHours.findMany).toHaveBeenCalledTimes(2);
      expect(result.isAvailable).toBe(true);
      expect(result.workingHours).toEqual([mockWorkingHours]);
    });

    it('müsait olmayan gün kontrolü yapması', async () => {
      // Mock'u her çağrı için ayrı ayrı ayarla
      mockPrismaService.workingHours.findMany
        .mockResolvedValueOnce([]) // Özel gün sorgusu
        .mockResolvedValueOnce([]); // Normal gün sorgusu

      const result = await service.calculateAvailability(testDate, 1);

      expect(mockPrismaService.workingHours.findMany).toHaveBeenCalledTimes(2);
      expect(result.isAvailable).toBe(false);
      expect(result.workingHours).toEqual([]);
      expect(result.reason).toBeDefined();
    });
  });
});
