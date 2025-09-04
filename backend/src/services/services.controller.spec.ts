import { Test, TestingModule } from '@nestjs/testing';
import { ServicesController } from './services.controller';
import { ServicesService } from './services.service';

/**
 * ServicesController unit testleri
 * Hizmetler controller'ının tüm endpoint'lerini test eder
 */
describe('ServicesController', () => {
  let controller: ServicesController;
  let service: ServicesService;

  const mockServicesService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findActive: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    toggleActive: jest.fn(),
    getStatistics: jest.fn(),
  };

  const mockService = {
    id: 1,
    name: 'Saç Kesimi',
    description: 'Profesyonel saç kesimi',
    price: 150.0,
    duration: 60,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ServicesController],
      providers: [
        {
          provide: ServicesService,
          useValue: mockServicesService,
        },
      ],
    }).compile();

    controller = module.get<ServicesController>(ServicesController);
    service = module.get<ServicesService>(ServicesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('yeni hizmet oluşturmalı', async () => {
      const createDto = {
        name: 'Saç Kesimi',
        description: 'Profesyonel saç kesimi',
        price: 150.0,
        duration: 60,
        isActive: true,
      };

      mockServicesService.create.mockResolvedValue(mockService);

      const result = await controller.create(createDto);

      expect(result).toEqual(mockService);
      expect(service.create).toHaveBeenCalledWith(createDto);
    });
  });

  describe('findAll', () => {
    it('tüm hizmetleri getirmeli', async () => {
      const mockResult = [mockService];
      mockServicesService.findAll.mockResolvedValue(mockResult);

      const result = await controller.findAll({});

      expect(result).toEqual(mockResult);
      expect(service.findAll).toHaveBeenCalledWith({});
    });

    it('query parametreleri ile filtrelemeli', async () => {
      const query = { isActive: true, search: 'saç', categoryId: 1 };
      const mockResult = [mockService];
      mockServicesService.findAll.mockResolvedValue(mockResult);

      const result = await controller.findAll(query);

      expect(result).toEqual(mockResult);
      expect(service.findAll).toHaveBeenCalledWith(query);
    });
  });

  describe('findActive', () => {
    it('aktif hizmetleri getirmeli', async () => {
      const mockResult = [mockService];
      mockServicesService.findActive.mockResolvedValue(mockResult);

      const result = await controller.findActive();

      expect(result).toEqual(mockResult);
      expect(service.findActive).toHaveBeenCalled();
    });
  });

  describe('getStatistics', () => {
    it('hizmet istatistiklerini getirmeli', async () => {
      const mockStats = {
        total: 10,
        active: 8,
        inactive: 2,
        averagePrice: 150.0,
        averageDuration: 60,
      };
      mockServicesService.getStatistics.mockResolvedValue(mockStats);

      const result = await controller.getStatistics();

      expect(result).toEqual(mockStats);
      expect(service.getStatistics).toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('ID ile hizmet getirmeli', async () => {
      const id = 1;
      mockServicesService.findOne.mockResolvedValue(mockService);

      const result = await controller.findOne(id);

      expect(result).toEqual(mockService);
      expect(service.findOne).toHaveBeenCalledWith(id);
    });
  });

  describe('update', () => {
    it('hizmeti güncellemeli', async () => {
      const id = 1;
      const updateDto = {
        name: 'Yeni Saç Kesimi',
        price: 200.0,
      };
      const updatedService = { ...mockService, ...updateDto };
      mockServicesService.update.mockResolvedValue(updatedService);

      const result = await controller.update(id, updateDto);

      expect(result).toEqual(updatedService);
      expect(service.update).toHaveBeenCalledWith(id, updateDto);
    });
  });

  describe('toggleActive', () => {
    it('hizmet durumunu değiştirmeli', async () => {
      const id = 1;
      const isActive = 'false';
      const updatedService = { ...mockService, isActive: false };
      mockServicesService.toggleActive.mockResolvedValue(updatedService);

      const result = await controller.toggleActive(id, isActive);

      expect(result).toEqual(updatedService);
      expect(service.toggleActive).toHaveBeenCalledWith(id, false);
    });

    it('true değeri için doğru boolean dönüştürmeli', async () => {
      const id = 1;
      const isActive = 'true';
      const updatedService = { ...mockService, isActive: true };
      mockServicesService.toggleActive.mockResolvedValue(updatedService);

      const result = await controller.toggleActive(id, isActive);

      expect(result).toEqual(updatedService);
      expect(service.toggleActive).toHaveBeenCalledWith(id, true);
    });
  });

  describe('remove', () => {
    it('hizmeti silmeli', async () => {
      const id = 1;
      mockServicesService.remove.mockResolvedValue(mockService);

      await controller.remove(id);

      expect(service.remove).toHaveBeenCalledWith(id);
    });
  });
});
