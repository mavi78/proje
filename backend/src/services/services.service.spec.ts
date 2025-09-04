import { Test, TestingModule } from '@nestjs/testing';
import { ServicesService } from './services.service';
import { PrismaService } from '../prisma/prisma.service';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { NotFoundException, ConflictException } from '@nestjs/common';

/**
 * ServicesService unit testleri
 * Hizmetler servisinin tüm fonksiyonlarını test eder
 */
describe('ServicesService', () => {
  let service: ServicesService;
  let cacheManager: any;

  const mockPrismaService = {
    service: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
      aggregate: jest.fn(),
    },
    serviceCategory: {
      findUnique: jest.fn(),
    },
    appointment: {
      count: jest.fn(),
    },
  };

  const mockCacheManager = {
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
  };

  const mockService = {
    id: 1,
    name: 'Saç Kesimi',
    description: 'Profesyonel saç kesimi',
    price: 150.0,
    duration: 60,
    categoryId: 1,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    category: {
      id: 1,
      name: 'Saç Bakımı',
    },
  };

  const mockCategory = {
    id: 1,
    name: 'Saç Bakımı',
    isActive: true,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ServicesService,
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

    service = module.get<ServicesService>(ServicesService);
    cacheManager = module.get(CACHE_MANAGER);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const createDto = {
      name: 'Saç Kesimi',
      description: 'Profesyonel saç kesimi',
      price: 150.0,
      duration: 60,
      categoryId: 1,
      isActive: true,
    };

    it('yeni hizmet oluşturmalı', async () => {
      mockPrismaService.service.findFirst.mockResolvedValue(null);
      mockPrismaService.serviceCategory.findUnique.mockResolvedValue(
        mockCategory,
      );
      mockPrismaService.service.create.mockResolvedValue(mockService);
      mockCacheManager.del.mockResolvedValue(undefined);

      const result = await service.create(createDto);

      expect(result).toEqual(mockService);
      expect(mockPrismaService.service.create).toHaveBeenCalledWith({
        data: createDto,
        include: {
          category: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });
    });

    it('aynı isimde hizmet varsa hata fırlatmalı', async () => {
      mockPrismaService.service.findFirst.mockResolvedValue(mockService);

      await expect(service.create(createDto)).rejects.toThrow(
        ConflictException,
      );
    });

    it('geçersiz kategori ID için hata fırlatmalı', async () => {
      mockPrismaService.service.findFirst.mockResolvedValue(null);
      mockPrismaService.serviceCategory.findUnique.mockResolvedValue(null);

      await expect(service.create(createDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('pasif kategori için hata fırlatmalı', async () => {
      mockPrismaService.service.findFirst.mockResolvedValue(null);
      mockPrismaService.serviceCategory.findUnique.mockResolvedValue({
        ...mockCategory,
        isActive: false,
      });

      await expect(service.create(createDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('findAll', () => {
    it("cache'den hizmetleri getirmeli", async () => {
      const mockResult = [mockService];
      mockCacheManager.get.mockResolvedValue(mockResult);

      const result = await service.findAll({});

      expect(result).toEqual(mockResult);
      expect(mockPrismaService.service.findMany).not.toHaveBeenCalled();
    });

    it('cache yoksa veritabanından getirmeli', async () => {
      const mockResult = [mockService];
      mockCacheManager.get.mockResolvedValue(null);
      mockPrismaService.service.findMany.mockResolvedValue(mockResult);
      mockCacheManager.set.mockResolvedValue(undefined);

      const result = await service.findAll({});

      expect(result).toEqual(mockResult);
      expect(mockPrismaService.service.findMany).toHaveBeenCalled();
      expect(mockCacheManager.set).toHaveBeenCalled();
    });

    it('arama parametresi ile filtrelemeli', async () => {
      mockCacheManager.get.mockResolvedValue(null);
      mockPrismaService.service.findMany.mockResolvedValue([mockService]);
      mockCacheManager.set.mockResolvedValue(undefined);

      await service.findAll({ search: 'saç' });

      expect(mockPrismaService.service.findMany).toHaveBeenCalledWith({
        where: {
          OR: [
            {
              name: {
                contains: 'saç',
                mode: 'insensitive',
              },
            },
            {
              description: {
                contains: 'saç',
                mode: 'insensitive',
              },
            },
          ],
        },
        include: {
          category: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
      });
    });

    it('kategori ID ile filtrelemeli', async () => {
      mockCacheManager.get.mockResolvedValue(null);
      mockPrismaService.service.findMany.mockResolvedValue([mockService]);
      mockCacheManager.set.mockResolvedValue(undefined);

      await service.findAll({ categoryId: 1 });

      expect(mockPrismaService.service.findMany).toHaveBeenCalledWith({
        where: {
          categoryId: 1,
        },
        include: {
          category: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
      });
    });
  });

  describe('findActive', () => {
    it("aktif hizmetleri cache'den getirmeli", async () => {
      const mockResult = [mockService];
      mockCacheManager.get.mockResolvedValue(mockResult);

      const result = await service.findActive();

      expect(result).toEqual(mockResult);
      expect(mockPrismaService.service.findMany).not.toHaveBeenCalled();
    });

    it('cache yoksa aktif hizmetleri veritabanından getirmeli', async () => {
      const mockResult = [mockService];
      mockCacheManager.get.mockResolvedValue(null);
      mockPrismaService.service.findMany.mockResolvedValue(mockResult);
      mockCacheManager.set.mockResolvedValue(undefined);

      const result = await service.findActive();

      expect(result).toEqual(mockResult);
      expect(mockPrismaService.service.findMany).toHaveBeenCalledWith({
        where: { isActive: true },
        include: {
          category: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: { name: 'asc' },
      });
    });
  });

  describe('findOne', () => {
    it('ID ile hizmet getirmeli', async () => {
      mockCacheManager.get.mockResolvedValue(null);
      mockPrismaService.service.findUnique.mockResolvedValue(mockService);
      mockCacheManager.set.mockResolvedValue(undefined);

      const result = await service.findOne(1);

      expect(result).toEqual(mockService);
      expect(mockPrismaService.service.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        include: {
          category: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });
    });

    it('bulunamayan ID için hata fırlatmalı', async () => {
      mockCacheManager.get.mockResolvedValue(null);
      mockPrismaService.service.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });

    it("cache'den hizmet getirmeli", async () => {
      mockCacheManager.get.mockResolvedValue(mockService);

      const result = await service.findOne(1);

      expect(result).toEqual(mockService);
      expect(mockPrismaService.service.findUnique).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    const updateDto = {
      name: 'Yeni Saç Kesimi',
      price: 200.0,
      categoryId: 1,
    };

    it('hizmeti güncellemeli', async () => {
      mockCacheManager.get.mockResolvedValue(mockService);
      mockPrismaService.service.findFirst.mockResolvedValue(null);
      mockPrismaService.serviceCategory.findUnique.mockResolvedValue(
        mockCategory,
      );
      mockPrismaService.service.update.mockResolvedValue({
        ...mockService,
        ...updateDto,
      });
      mockCacheManager.del.mockResolvedValue(undefined);

      const result = await service.update(1, updateDto);

      expect(result.name).toBe('Yeni Saç Kesimi');
      expect(result.price).toBe(200.0);
      expect(mockPrismaService.service.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: updateDto,
        include: {
          category: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });
    });

    it('aynı isimde başka hizmet varsa hata fırlatmalı', async () => {
      mockCacheManager.get.mockResolvedValue(mockService);
      mockPrismaService.service.findFirst.mockResolvedValue({
        ...mockService,
        id: 2,
      });

      await expect(service.update(1, updateDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('remove', () => {
    it('randevusu olmayan hizmeti silmeli', async () => {
      mockCacheManager.get.mockResolvedValue(mockService);
      mockPrismaService.appointment.count.mockResolvedValue(0);
      mockPrismaService.service.delete.mockResolvedValue(mockService);
      mockCacheManager.del.mockResolvedValue(undefined);

      const result = await service.remove(1);

      expect(result).toEqual(mockService);
      expect(mockPrismaService.service.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });

    it('randevusu olan hizmet için hata fırlatmalı', async () => {
      mockCacheManager.get.mockResolvedValue(mockService);
      mockPrismaService.appointment.count.mockResolvedValue(5);

      await expect(service.remove(1)).rejects.toThrow(ConflictException);
    });
  });

  describe('toggleActive', () => {
    it('hizmet durumunu değiştirmeli', async () => {
      mockCacheManager.get.mockResolvedValue(mockService);
      mockPrismaService.service.update.mockResolvedValue({
        ...mockService,
        isActive: false,
      });
      mockCacheManager.del.mockResolvedValue(undefined);

      const result = await service.toggleActive(1, false);

      expect(result.isActive).toBe(false);
      expect(mockPrismaService.service.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { isActive: false },
      });
    });
  });

  describe('getStatistics', () => {
    it("istatistikleri cache'den getirmeli", async () => {
      const mockStats = {
        total: 10,
        active: 8,
        inactive: 2,
        averagePrice: 150.0,
        averageDuration: 60,
      };
      mockCacheManager.get.mockResolvedValue(mockStats);

      const result = await service.getStatistics();

      expect(result).toEqual(mockStats);
    });

    it('cache yoksa istatistikleri hesaplamalı', async () => {
      mockCacheManager.get.mockResolvedValue(null);
      mockPrismaService.service.count
        .mockResolvedValueOnce(10) // total
        .mockResolvedValueOnce(8); // active
      mockPrismaService.service.aggregate
        .mockResolvedValueOnce({ _avg: { price: 150.0 } })
        .mockResolvedValueOnce({ _avg: { duration: 60 } });
      mockCacheManager.set.mockResolvedValue(undefined);

      const result = await service.getStatistics();

      expect(result).toEqual({
        total: 10,
        active: 8,
        inactive: 2,
        averagePrice: 150.0,
        averageDuration: 60,
      });
    });
  });
});
