import { Test, TestingModule } from '@nestjs/testing';
import { ServiceCategoryController } from './service-category.controller';
import { ServiceCategoryService } from './service-category.service';

/**
 * ServiceCategoryController unit testleri
 * Hizmet kategorileri controller'ının tüm endpoint'lerini test eder
 */
describe('ServiceCategoryController', () => {
  let controller: ServiceCategoryController;
  let service: ServiceCategoryService;

  const mockServiceCategoryService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findActive: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    toggleActive: jest.fn(),
    getStatistics: jest.fn(),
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
      controllers: [ServiceCategoryController],
      providers: [
        {
          provide: ServiceCategoryService,
          useValue: mockServiceCategoryService,
        },
      ],
    }).compile();

    controller = module.get<ServiceCategoryController>(
      ServiceCategoryController,
    );
    service = module.get<ServiceCategoryService>(ServiceCategoryService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('yeni kategori oluşturmalı', async () => {
      const createDto = {
        name: 'Saç Bakımı',
        description: 'Saç kesimi ve bakım hizmetleri',
        isActive: true,
      };

      mockServiceCategoryService.create.mockResolvedValue(mockCategory);

      const result = await controller.create(createDto);

      expect(result).toEqual(mockCategory);
      expect(service.create).toHaveBeenCalledWith(createDto);
    });
  });

  describe('findAll', () => {
    it('tüm kategorileri getirmeli', async () => {
      const mockResult = [mockCategory];
      mockServiceCategoryService.findAll.mockResolvedValue(mockResult);

      const result = await controller.findAll({});

      expect(result).toEqual(mockResult);
      expect(service.findAll).toHaveBeenCalledWith({});
    });

    it('query parametreleri ile filtrelemeli', async () => {
      const query = { isActive: true, search: 'saç' };
      const mockResult = [mockCategory];
      mockServiceCategoryService.findAll.mockResolvedValue(mockResult);

      const result = await controller.findAll(query);

      expect(result).toEqual(mockResult);
      expect(service.findAll).toHaveBeenCalledWith(query);
    });
  });

  describe('findActive', () => {
    it('aktif kategorileri getirmeli', async () => {
      const mockResult = [mockCategory];
      mockServiceCategoryService.findActive.mockResolvedValue(mockResult);

      const result = await controller.findActive();

      expect(result).toEqual(mockResult);
      expect(service.findActive).toHaveBeenCalled();
    });
  });

  describe('getStatistics', () => {
    it('kategori istatistiklerini getirmeli', async () => {
      const mockStats = {
        total: 5,
        active: 4,
        inactive: 1,
        withServices: 3,
        withoutServices: 2,
      };
      mockServiceCategoryService.getStatistics.mockResolvedValue(mockStats);

      const result = await controller.getStatistics();

      expect(result).toEqual(mockStats);
      expect(service.getStatistics).toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('ID ile kategori getirmeli', async () => {
      const id = 1;
      mockServiceCategoryService.findOne.mockResolvedValue(mockCategory);

      const result = await controller.findOne(id);

      expect(result).toEqual(mockCategory);
      expect(service.findOne).toHaveBeenCalledWith(id);
    });
  });

  describe('update', () => {
    it('kategoriyi güncellemeli', async () => {
      const id = 1;
      const updateDto = {
        name: 'Yeni Saç Bakımı',
        description: 'Güncellenmiş açıklama',
      };
      const updatedCategory = { ...mockCategory, ...updateDto };
      mockServiceCategoryService.update.mockResolvedValue(updatedCategory);

      const result = await controller.update(id, updateDto);

      expect(result).toEqual(updatedCategory);
      expect(service.update).toHaveBeenCalledWith(id, updateDto);
    });
  });

  describe('toggleActive', () => {
    it('kategori durumunu değiştirmeli', async () => {
      const id = 1;
      const isActive = 'false';
      const updatedCategory = { ...mockCategory, isActive: false };
      mockServiceCategoryService.toggleActive.mockResolvedValue(
        updatedCategory,
      );

      const result = await controller.toggleActive(id, isActive);

      expect(result).toEqual(updatedCategory);
      expect(service.toggleActive).toHaveBeenCalledWith(id, false);
    });

    it('true değeri için doğru boolean dönüştürmeli', async () => {
      const id = 1;
      const isActive = 'true';
      const updatedCategory = { ...mockCategory, isActive: true };
      mockServiceCategoryService.toggleActive.mockResolvedValue(
        updatedCategory,
      );

      const result = await controller.toggleActive(id, isActive);

      expect(result).toEqual(updatedCategory);
      expect(service.toggleActive).toHaveBeenCalledWith(id, true);
    });
  });

  describe('remove', () => {
    it('kategoriyi silmeli', async () => {
      const id = 1;
      mockServiceCategoryService.remove.mockResolvedValue(mockCategory);

      await controller.remove(id);

      expect(service.remove).toHaveBeenCalledWith(id);
    });
  });
});
