import { Test, TestingModule } from '@nestjs/testing';
import { ReviewsController } from './reviews.controller';
import { ReviewsService } from './reviews.service';
import { ReviewStatus, UserRole } from '@prisma/client';
import { ReviewEntity } from './entities/review.entity';

/**
 * ReviewsController unit testleri
 * Bu test dosyası review controller'ının tüm endpoint'lerini test eder
 */
describe('ReviewsController', () => {
  let controller: ReviewsController;
  let service: ReviewsService;

  const mockReviewEntity: ReviewEntity = {
    id: 1,
    userId: 1,
    appointmentId: 1,
    rating: 5,
    comment: 'Harika hizmet!',
    status: ReviewStatus.PENDING,
    createdAt: new Date(),
    updatedAt: new Date(),
    maskedUserName: 'J*** D**',
    service: {
      id: 1,
      name: 'Saç Kesimi',
    },
  };

  const mockReviewsService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findApproved: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    moderate: jest.fn(),
    getStatistics: jest.fn(),
    findByUser: jest.fn(),
  };

  const mockRequest = {
    user: {
      sub: 1,
      email: 'test@example.com',
      role: UserRole.CUSTOMER,
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ReviewsController],
      providers: [
        {
          provide: ReviewsService,
          useValue: mockReviewsService,
        },
      ],
    }).compile();

    controller = module.get<ReviewsController>(ReviewsController);
    service = module.get<ReviewsService>(ReviewsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    const createReviewDto = {
      appointmentId: 1,
      rating: 5,
      comment: 'Harika hizmet!',
    };

    it('should create a review', async () => {
      mockReviewsService.create.mockResolvedValue(mockReviewEntity);

      const result = await controller.create(mockRequest, createReviewDto);

      expect(result).toEqual(mockReviewEntity);
      expect(service.create).toHaveBeenCalledWith(1, createReviewDto);
    });
  });

  describe('findAll', () => {
    const query = {
      page: 1,
      limit: 10,
      status: ReviewStatus.APPROVED,
    };

    const mockResponse = {
      data: [mockReviewEntity],
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1,
    };

    it('should return all reviews', async () => {
      mockReviewsService.findAll.mockResolvedValue(mockResponse);

      const result = await controller.findAll(query);

      expect(result).toEqual(mockResponse);
      expect(service.findAll).toHaveBeenCalledWith(query);
    });
  });

  describe('findApproved', () => {
    const query = {
      page: 1,
      limit: 10,
    };

    const mockResponse = {
      data: [mockReviewEntity],
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1,
    };

    it('should return approved reviews', async () => {
      mockReviewsService.findApproved.mockResolvedValue(mockResponse);

      const result = await controller.findApproved(query);

      expect(result).toEqual(mockResponse);
      expect(service.findApproved).toHaveBeenCalledWith(query);
    });
  });

  describe('getStatistics', () => {
    const mockStatistics = {
      totalReviews: 100,
      averageRating: 4.5,
      ratingDistribution: {
        1: 5,
        2: 10,
        3: 15,
        4: 30,
        5: 40,
      },
      pendingModeration: 5,
    };

    it('should return review statistics', async () => {
      mockReviewsService.getStatistics.mockResolvedValue(mockStatistics);

      const result = await controller.getStatistics();

      expect(result).toEqual(mockStatistics);
      expect(service.getStatistics).toHaveBeenCalled();
    });
  });

  describe('findMyReviews', () => {
    const query = {
      page: 1,
      limit: 10,
    };

    const mockResponse = {
      data: [mockReviewEntity],
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1,
    };

    it('should return user reviews', async () => {
      mockReviewsService.findByUser.mockResolvedValue(mockResponse);

      const result = await controller.findMyReviews(mockRequest, query);

      expect(result).toEqual(mockResponse);
      expect(service.findByUser).toHaveBeenCalledWith(1, query);
    });
  });

  describe('findOne', () => {
    it('should return a review by id', async () => {
      mockReviewsService.findOne.mockResolvedValue(mockReviewEntity);

      const result = await controller.findOne(1);

      expect(result).toEqual(mockReviewEntity);
      expect(service.findOne).toHaveBeenCalledWith(1);
    });
  });

  describe('update', () => {
    const updateReviewDto = {
      rating: 4,
      comment: 'Güncellenen yorum',
    };

    it('should update a review', async () => {
      const updatedReview = { ...mockReviewEntity, ...updateReviewDto };
      mockReviewsService.update.mockResolvedValue(updatedReview);

      const result = await controller.update(1, mockRequest, updateReviewDto);

      expect(result).toEqual(updatedReview);
      expect(service.update).toHaveBeenCalledWith(1, 1, updateReviewDto);
    });
  });

  describe('remove', () => {
    it('should delete a review', async () => {
      mockReviewsService.remove.mockResolvedValue(undefined);

      await controller.remove(1, mockRequest);

      expect(service.remove).toHaveBeenCalledWith(1, 1);
    });
  });

  describe('moderate', () => {
    const moderateDto = {
      status: ReviewStatus.APPROVED,
      reason: 'Onaylandı',
    };

    it('should moderate a review', async () => {
      const moderatedReview = {
        ...mockReviewEntity,
        status: ReviewStatus.APPROVED,
      };
      mockReviewsService.moderate.mockResolvedValue(moderatedReview);

      const result = await controller.moderate(1, moderateDto);

      expect(result).toEqual(moderatedReview);
      expect(service.moderate).toHaveBeenCalledWith(1, moderateDto);
    });
  });
});
