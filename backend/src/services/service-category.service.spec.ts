import { Test, TestingModule } from '@nestjs/testing';
import { ServiceCategoryService } from './service-category.service';
import { PrismaService } from '../prisma/prisma.service';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { NotFoundException, ConflictException } from '@nestjs/common';

/**
 * ServiceCategoryService unit testleri
 * Hizmet kategorileri servisinin tüm fonksiyonlarını test eder
 */
describe('ServiceCategoryService', () => {
  let service: ServiceCategoryService;
  let cacheManager: any;

  const mockPrismaService = {
    serviceCategory: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    service: {
      count: jest.fn(),
    },
  };

  const mockCacheManager = {
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
  };

  const mockCategory = {
    id: 1,
    name: 'Saç Bakımı',
    description: 'Saç kesimi ve bakım hizmetleri',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ServiceCategoryService,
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

    service = module.get<ServiceCategoryService>(ServiceCategoryService);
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
      name: 'Saç Bakımı',
      description: 'Saç kesimi ve bakım hizmetleri',
      isActive: true,
    };

    it('yeni kategori oluşturmalı', async () => {
      mockPrismaService.serviceCategory.findFirst.mockResolvedValue(null);
      mockPrismaService.serviceCategory.create.mockResolvedValue(mockCategory);
      mockCacheManager.del.mockResolvedValue(undefined);

      const result = await service.create(createDto);

      expect(result).toEqual(mockCategory);
      expect(mockPrismaService.serviceCategory.create).toHaveBeenCalledWith({
        data: createDto,
      });
    });

    it('aynı isimde kategori varsa hata fırlatmalı', async () => {
      mockPrismaService.serviceCategory.findFirst.mockResolvedValue(
        mockCategory,
      );

      await expect(service.create(createDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('findAll', () => {
    it("cache'den kategorileri getirmeli", async () => {
      const mockResult = [mockCategory];
      mockCacheManager.get.mockResolvedValue(mockResult);

      const result = await service.findAll({});

      expect(result).toEqual(mockResult);
      expect(mockPrismaService.serviceCategory.findMany).not.toHaveBeenCalled();
    });

    it('cache yoksa veritabanından getirmeli', async () => {
      const mockResult = [mockCategory];
      mockCacheManager.get.mockResolvedValue(null);
      mockPrismaService.serviceCategory.findMany.mockResolvedValue(mockResult);
      mockCacheManager.set.mockResolvedValue(undefined);

      const result = await service.findAll({});

      expect(result).toEqual(mockResult);
      expect(mockPrismaService.serviceCategory.findMany).toHaveBeenCalled();
      expect(mockCacheManager.set).toHaveBeenCalled();
    });

    it('arama parametresi ile filtrelemeli', async () => {
      mockCacheManager.get.mockResolvedValue(null);
      mockPrismaService.serviceCategory.findMany.mockResolvedValue([
        mockCategory,
      ]);
      mockCacheManager.set.mockResolvedValue(undefined);

      await service.findAll({ search: 'saç' });

      expect(mockPrismaService.serviceCategory.findMany).toHaveBeenCalledWith({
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
        orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
        include: {
          _count: {
            select: {
              services: true,
            },
          },
        },
      });
    });
  });

  describe('findActive', () => {
    it("aktif kategorileri cache'den getirmeli", async () => {
      const mockResult = [mockCategory];
      mockCacheManager.get.mockResolvedValue(mockResult);

      const result = await service.findActive();

      expect(result).toEqual(mockResult);
      expect(mockPrismaService.serviceCategory.findMany).not.toHaveBeenCalled();
    });

    it('cache yoksa aktif kategorileri veritabanından getirmeli', async () => {
      const mockResult = [mockCategory];
      mockCacheManager.get.mockResolvedValue(null);
      mockPrismaService.serviceCategory.findMany.mockResolvedValue(mockResult);
      mockCacheManager.set.mockResolvedValue(undefined);

      const result = await service.findActive();

      expect(result).toEqual(mockResult);
      expect(mockPrismaService.serviceCategory.findMany).toHaveBeenCalledWith({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        include: {
          _count: {
            select: {
              services: true,
            },
          },
        },
      });
    });
  });

  describe('findOne', () => {
    it('ID ile kategori getirmeli', async () => {
      mockCacheManager.get.mockResolvedValue(null);
      mockPrismaService.serviceCategory.findUnique.mockResolvedValue(
        mockCategory,
      );
      mockCacheManager.set.mockResolvedValue(undefined);

      const result = await service.findOne(1);

      expect(result).toEqual(mockCategory);
      expect(mockPrismaService.serviceCategory.findUnique).toHaveBeenCalledWith(
        {
          where: { id: 1 },
          include: {
            services: {
              where: { isActive: true },
              select: {
                id: true,
                name: true,
                price: true,
                duration: true,
              },
            },
            _count: {
              select: {
                services: true,
              },
            },
          },
        },
      );
    });

    it('bulunamayan ID için hata fırlatmalı', async () => {
      mockCacheManager.get.mockResolvedValue(null);
      mockPrismaService.serviceCategory.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });

    it("cache'den kategori getirmeli", async () => {
      mockCacheManager.get.mockResolvedValue(mockCategory);

      const result = await service.findOne(1);

      expect(result).toEqual(mockCategory);
      expect(
        mockPrismaService.serviceCategory.findUnique,
      ).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    const updateDto = {
      name: 'Yeni Saç Bakımı',
      description: 'Güncellenmiş açıklama',
    };

    it('kategoriyi güncellemeli', async () => {
      mockCacheManager.get.mockResolvedValue(mockCategory);
      mockPrismaService.serviceCategory.findFirst.mockResolvedValue(null);
      mockPrismaService.serviceCategory.update.mockResolvedValue({
        ...mockCategory,
        ...updateDto,
      });
      mockCacheManager.del.mockResolvedValue(undefined);

      const result = await service.update(1, updateDto);

      expect(result.name).toBe('Yeni Saç Bakımı');
      expect(result.description).toBe('Güncellenmiş açıklama');
    });

    it('aynı isimde başka kategori varsa hata fırlatmalı', async () => {
      mockCacheManager.get.mockResolvedValue(mockCategory);
      mockPrismaService.serviceCategory.findFirst.mockResolvedValue({
        ...mockCategory,
        id: 2,
      });

      await expect(service.update(1, updateDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('remove', () => {
    it('hizmeti olmayan kategoriyi silmeli', async () => {
      mockCacheManager.get.mockResolvedValue(mockCategory);
      mockPrismaService.service.count.mockResolvedValue(0);
      mockPrismaService.serviceCategory.delete.mockResolvedValue(mockCategory);
      mockCacheManager.del.mockResolvedValue(undefined);

      const result = await service.remove(1);

      expect(result).toEqual(mockCategory);
      expect(mockPrismaService.serviceCategory.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });

    it('hizmeti olan kategori için hata fırlatmalı', async () => {
      mockCacheManager.get.mockResolvedValue(mockCategory);
      mockPrismaService.service.count.mockResolvedValue(5);

      await expect(service.remove(1)).rejects.toThrow(ConflictException);
    });
  });

  describe('toggleActive', () => {
    it('kategori durumunu değiştirmeli', async () => {
      mockCacheManager.get.mockResolvedValue(mockCategory);
      mockPrismaService.serviceCategory.update.mockResolvedValue({
        ...mockCategory,
        isActive: false,
      });
      mockCacheManager.del.mockResolvedValue(undefined);

      const result = await service.toggleActive(1, false);

      expect(result.isActive).toBe(false);
      expect(mockPrismaService.serviceCategory.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { isActive: false },
      });
    });
  });

  describe('getStatistics', () => {
    it("istatistikleri cache'den getirmeli", async () => {
      const mockStats = {
        total: 5,
        active: 4,
        inactive: 1,
        withServices: 3,
        withoutServices: 2,
      };
      mockCacheManager.get.mockResolvedValue(mockStats);

      const result = await service.getStatistics();

      expect(result).toEqual(mockStats);
    });

    it('cache yoksa istatistikleri hesaplamalı', async () => {
      mockCacheManager.get.mockResolvedValue(null);
      mockPrismaService.serviceCategory.count
        .mockResolvedValueOnce(5) // total
        .mockResolvedValueOnce(4) // active
        .mockResolvedValueOnce(3); // withServices
      mockCacheManager.set.mockResolvedValue(undefined);

      const result = await service.getStatistics();

      expect(result).toEqual({
        total: 5,
        active: 4,
        inactive: 1,
        withServices: 3,
        withoutServices: 2,
      });
    });
  });
});
