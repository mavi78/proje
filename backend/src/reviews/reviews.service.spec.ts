import { Test, TestingModule } from '@nestjs/testing';
import { ReviewsService } from './reviews.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { ReviewStatus, AppointmentStatus, UserRole } from '@prisma/client';

/**
 * ReviewsService unit testleri
 * Bu test dosyası review servisinin tüm fonksiyonlarını test eder
 */
describe('ReviewsService', () => {
  let service: ReviewsService;
  let prismaService: PrismaService;

  // Mock data
  const mockUser = {
    id: 1,
    email: 'test@example.com',
    firstName: 'John',
    lastName: 'Doe',
    role: UserRole.CUSTOMER,
  };

  const mockAppointment = {
    id: 1,
    userId: 1,
    serviceId: 1,
    staffId: 1,
    status: AppointmentStatus.COMPLETED,
    service: {
      id: 1,
      name: 'Saç Kesimi',
    },
    user: mockUser,
  };

  const mockReview = {
    id: 1,
    userId: 1,
    appointmentId: 1,
    rating: 5,
    comment: 'Harika hizmet!',
    status: ReviewStatus.PENDING,
    createdAt: new Date(),
    updatedAt: new Date(),
    user: mockUser,
    appointment: mockAppointment,
  };

  const mockPrismaService = {
    appointment: {
      findUnique: jest.fn(),
    },
    review: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
      aggregate: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReviewsService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<ReviewsService>(ReviewsService);
    prismaService = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const createReviewDto = {
      appointmentId: 1,
      rating: 5,
      comment: 'Harika hizmet!',
    };

    it('should create a review successfully', async () => {
      mockPrismaService.appointment.findUnique.mockResolvedValue(
        mockAppointment,
      );
      mockPrismaService.review.findFirst.mockResolvedValue(null);
      mockPrismaService.review.create.mockResolvedValue(mockReview);

      const result = await service.create(1, createReviewDto);

      expect(result).toBeDefined();
      expect(result.rating).toBe(5);
      expect(result.comment).toBe('Harika hizmet!');
      expect(mockPrismaService.review.create).toHaveBeenCalledWith({
        data: {
          userId: 1,
          appointmentId: 1,
          rating: 5,
          comment: 'Harika hizmet!',
          status: ReviewStatus.PENDING,
        },
        include: {
          user: true,
          appointment: {
            include: {
              service: true,
            },
          },
        },
      });
    });

    it('should throw NotFoundException when appointment not found', async () => {
      mockPrismaService.appointment.findUnique.mockResolvedValue(null);

      await expect(service.create(1, createReviewDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ForbiddenException when appointment does not belong to user', async () => {
      const otherUserAppointment = { ...mockAppointment, userId: 2 };
      mockPrismaService.appointment.findUnique.mockResolvedValue(
        otherUserAppointment,
      );

      await expect(service.create(1, createReviewDto)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should throw BadRequestException when appointment is not completed', async () => {
      const pendingAppointment = {
        ...mockAppointment,
        status: AppointmentStatus.PENDING,
      };
      mockPrismaService.appointment.findUnique.mockResolvedValue(
        pendingAppointment,
      );

      await expect(service.create(1, createReviewDto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw ConflictException when review already exists', async () => {
      mockPrismaService.appointment.findUnique.mockResolvedValue(
        mockAppointment,
      );
      mockPrismaService.review.findFirst.mockResolvedValue(mockReview);

      await expect(service.create(1, createReviewDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('findAll', () => {
    it('should return paginated reviews', async () => {
      const mockReviews = [mockReview];
      mockPrismaService.review.count.mockResolvedValue(1);
      mockPrismaService.review.findMany.mockResolvedValue(mockReviews);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result).toEqual({
        data: expect.any(Array),
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      });
    });

    it('should apply filters correctly', async () => {
      mockPrismaService.review.count.mockResolvedValue(0);
      mockPrismaService.review.findMany.mockResolvedValue([]);

      await service.findAll({
        page: 1,
        limit: 10,
        status: ReviewStatus.APPROVED,
        minRating: 4,
        maxRating: 5,
        userId: 1,
      });

      expect(mockPrismaService.review.findMany).toHaveBeenCalledWith({
        where: {
          status: ReviewStatus.APPROVED,
          rating: { gte: 4, lte: 5 },
          userId: 1,
        },
        skip: 0,
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          user: true,
          appointment: {
            include: {
              service: true,
            },
          },
        },
      });
    });
  });

  describe('findOne', () => {
    it('should return a review by id', async () => {
      mockPrismaService.review.findUnique.mockResolvedValue(mockReview);

      const result = await service.findOne(1);

      expect(result).toBeDefined();
      expect(result.id).toBe(1);
    });

    it('should throw NotFoundException when review not found', async () => {
      mockPrismaService.review.findUnique.mockResolvedValue(null);

      await expect(service.findOne(1)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    const updateReviewDto = {
      rating: 4,
      comment: 'Güncellenen yorum',
    };

    it('should update a review successfully', async () => {
      const updatedReview = { ...mockReview, ...updateReviewDto };
      mockPrismaService.review.findUnique.mockResolvedValue(mockReview);
      mockPrismaService.review.update.mockResolvedValue(updatedReview);

      const result = await service.update(1, 1, updateReviewDto);

      expect(result.rating).toBe(4);
      expect(result.comment).toBe('Güncellenen yorum');
    });

    it('should throw NotFoundException when review not found', async () => {
      mockPrismaService.review.findUnique.mockResolvedValue(null);

      await expect(service.update(1, 1, updateReviewDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ForbiddenException when user is not owner', async () => {
      mockPrismaService.review.findUnique.mockResolvedValue(mockReview);

      await expect(service.update(1, 2, updateReviewDto)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should throw BadRequestException when review is approved', async () => {
      const approvedReview = { ...mockReview, status: ReviewStatus.APPROVED };
      mockPrismaService.review.findUnique.mockResolvedValue(approvedReview);

      await expect(service.update(1, 1, updateReviewDto)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('remove', () => {
    it('should delete a review successfully', async () => {
      mockPrismaService.review.findUnique.mockResolvedValue(mockReview);
      mockPrismaService.review.delete.mockResolvedValue(mockReview);

      await service.remove(1, 1);

      expect(mockPrismaService.review.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });

    it('should throw NotFoundException when review not found', async () => {
      mockPrismaService.review.findUnique.mockResolvedValue(null);

      await expect(service.remove(1, 1)).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when user is not owner', async () => {
      mockPrismaService.review.findUnique.mockResolvedValue(mockReview);

      await expect(service.remove(1, 2)).rejects.toThrow(ForbiddenException);
    });
  });

  describe('moderate', () => {
    const moderateDto = {
      status: ReviewStatus.APPROVED,
      reason: 'Onaylandı',
    };

    it('should moderate a review successfully', async () => {
      const moderatedReview = { ...mockReview, status: ReviewStatus.APPROVED };
      mockPrismaService.review.findUnique.mockResolvedValue(mockReview);
      mockPrismaService.review.update.mockResolvedValue(moderatedReview);

      const result = await service.moderate(1, moderateDto);

      expect(result.status).toBe(ReviewStatus.APPROVED);
    });

    it('should throw NotFoundException when review not found', async () => {
      mockPrismaService.review.findUnique.mockResolvedValue(null);

      await expect(service.moderate(1, moderateDto)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('getStatistics', () => {
    it('should return review statistics', async () => {
      mockPrismaService.review.count
        .mockResolvedValueOnce(100) // totalReviews
        .mockResolvedValueOnce(5) // rating 1
        .mockResolvedValueOnce(10) // rating 2
        .mockResolvedValueOnce(15) // rating 3
        .mockResolvedValueOnce(30) // rating 4
        .mockResolvedValueOnce(40) // rating 5
        .mockResolvedValueOnce(5); // pendingModeration

      mockPrismaService.review.aggregate.mockResolvedValue({
        _avg: { rating: 4.2 },
      });

      const result = await service.getStatistics();

      expect(result).toEqual({
        totalReviews: 100,
        averageRating: 4.2,
        ratingDistribution: {
          1: 5,
          2: 10,
          3: 15,
          4: 30,
          5: 40,
        },
        pendingModeration: 5,
      });
    });
  });

  describe('maskUserName', () => {
    it('should mask user name correctly', () => {
      // Private method'u test etmek için service'i any olarak cast ediyoruz
      const maskedName = (service as any).maskUserName('John', 'Doe');
      expect(maskedName).toBe('J*** D**');
    });

    it('should handle single character names', () => {
      const maskedName = (service as any).maskUserName('A', 'B');
      expect(maskedName).toBe('A B');
    });

    it('should handle empty names', () => {
      const maskedName = (service as any).maskUserName('', '');
      expect(maskedName).toBe(' ');
    });
  });
});
