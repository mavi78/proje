import { Test, TestingModule } from '@nestjs/testing';
import { DiscountsController } from './discounts.controller';
import { DiscountsService } from './discounts.service';
import { CreateDiscountDto, ValidateDiscountDto } from './dto';
import { Decimal } from '@prisma/client/runtime/library';

/**
 * İndirim controller unit testleri
 * Controller endpoint'lerinin doğru çalışıp çalışmadığını test eder
 */
describe('DiscountsController', () => {
  let controller: DiscountsController;
  let service: DiscountsService;

  // Mock data
  const mockDiscount = {
    id: 1,
    name: 'Test İndirim',
    code: 'TEST20',
    percentage: new Decimal(20),
    fixedAmount: null,
    validFrom: new Date('2024-01-01'),
    validTo: new Date('2024-12-31'),
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockDiscountsService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    validateAndApplyDiscount: jest.fn(),
    getUsageStatistics: jest.fn(),
    getActiveDiscounts: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DiscountsController],
      providers: [
        {
          provide: DiscountsService,
          useValue: mockDiscountsService,
        },
      ],
    }).compile();

    controller = module.get<DiscountsController>(DiscountsController);
    service = module.get<DiscountsService>(DiscountsService);

    // Mock'ları temizle
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('yeni indirim oluşturmalı', async () => {
      const createDto: CreateDiscountDto = {
        name: 'Test İndirim',
        code: 'TEST20',
        percentage: new Decimal(20),
        validFrom: '2024-01-01T00:00:00.000Z',
        validTo: '2024-12-31T23:59:59.000Z',
        isActive: true,
      };

      mockDiscountsService.create.mockResolvedValue(mockDiscount);

      const result = await controller.create(createDto);

      expect(result).toEqual(mockDiscount);
      expect(service.create).toHaveBeenCalledWith(createDto);
    });
  });

  describe('findAll', () => {
    it('indirimleri listelemelı', async () => {
      const mockResult = {
        discounts: [mockDiscount],
        total: 1,
        page: 1,
        limit: 10,
      };

      mockDiscountsService.findAll.mockResolvedValue(mockResult);

      const result = await controller.findAll(1, 10, 'true');

      expect(result).toEqual(mockResult);
      expect(service.findAll).toHaveBeenCalledWith(1, 10, true);
    });

    it('isActive parametresini doğru parse etmeli', async () => {
      const mockResult = {
        discounts: [mockDiscount],
        total: 1,
        page: 1,
        limit: 10,
      };

      mockDiscountsService.findAll.mockResolvedValue(mockResult);

      // Test different isActive values
      await controller.findAll(1, 10, 'false');
      expect(service.findAll).toHaveBeenCalledWith(1, 10, false);

      await controller.findAll(1, 10, undefined);
      expect(service.findAll).toHaveBeenCalledWith(1, 10, undefined);

      await controller.findAll(1, 10, 'other');
      expect(service.findAll).toHaveBeenCalledWith(1, 10, undefined);
    });
  });

  describe('getActiveDiscounts', () => {
    it('aktif indirimleri döndürmeli', async () => {
      const activeDiscounts = [mockDiscount];
      mockDiscountsService.getActiveDiscounts.mockResolvedValue(
        activeDiscounts,
      );

      const result = await controller.getActiveDiscounts();

      expect(result).toEqual(activeDiscounts);
      expect(service.getActiveDiscounts).toHaveBeenCalled();
    });
  });

  describe('validateDiscount', () => {
    it('indirim kodunu doğrulamalı', async () => {
      const validateDto: ValidateDiscountDto = {
        code: 'TEST20',
        totalAmount: new Decimal(100),
      };

      const mockResult = {
        isValid: true,
        discountAmount: 20,
        finalAmount: 80,
        discount: {
          id: 1,
          name: 'Test İndirim',
          code: 'TEST20',
          percentage: 20,
        },
      };

      mockDiscountsService.validateAndApplyDiscount.mockResolvedValue(
        mockResult,
      );

      const result = await controller.validateDiscount(validateDto);

      expect(result).toEqual(mockResult);
      expect(service.validateAndApplyDiscount).toHaveBeenCalledWith(
        validateDto,
      );
    });
  });

  describe('findOne', () => {
    it('ID ile indirim bulmalı', async () => {
      mockDiscountsService.findOne.mockResolvedValue(mockDiscount);

      const result = await controller.findOne(1);

      expect(result).toEqual(mockDiscount);
      expect(service.findOne).toHaveBeenCalledWith(1);
    });
  });

  describe('getStatistics', () => {
    it('indirim istatistiklerini döndürmeli', async () => {
      const mockStats = {
        usageCount: 10,
        totalDiscountAmount: 200,
      };

      mockDiscountsService.getUsageStatistics.mockResolvedValue(mockStats);

      const result = await controller.getStatistics(1);

      expect(result).toEqual(mockStats);
      expect(service.getUsageStatistics).toHaveBeenCalledWith(1);
    });
  });

  describe('update', () => {
    it('indirimi güncellemeli', async () => {
      const updateDto = {
        name: 'Güncellenmiş İndirim',
      };

      const updatedDiscount = { ...mockDiscount, ...updateDto };
      mockDiscountsService.update.mockResolvedValue(updatedDiscount);

      const result = await controller.update(1, updateDto);

      expect(result).toEqual(updatedDiscount);
      expect(service.update).toHaveBeenCalledWith(1, updateDto);
    });
  });

  describe('remove', () => {
    it('indirimi silmeli', async () => {
      mockDiscountsService.remove.mockResolvedValue(undefined);

      await controller.remove(1);

      expect(service.remove).toHaveBeenCalledWith(1);
    });
  });
});
