import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { ModerateReviewDto } from './dto/moderate-review.dto';
import { ReviewQueryDto } from './dto/review-query.dto';
import { ReviewEntity } from './entities/review.entity';
import { ReviewStatus, AppointmentStatus } from '@prisma/client';

/**
 * Review servisi - müşteri değerlendirme işlemlerini yönetir
 * Bu servis review CRUD işlemleri, moderasyon ve istatistikleri sağlar
 */
@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Yeni review oluşturur
   * @param userId - Review'ı oluşturan kullanıcı ID'si
   * @param createReviewDto - Review oluşturma verileri
   * @returns Oluşturulan review
   */
  async create(
    userId: number,
    createReviewDto: CreateReviewDto,
  ): Promise<ReviewEntity> {
    // Randevunun varlığını ve kullanıcıya ait olduğunu kontrol et
    const appointment = await this.prisma.appointment.findUnique({
      where: { id: createReviewDto.appointmentId },
      include: {
        service: true,
        user: true,
      },
    });

    if (!appointment) {
      throw new NotFoundException('Randevu bulunamadı');
    }

    // Randevunun kullanıcıya ait olduğunu kontrol et
    if (appointment.userId !== userId) {
      throw new ForbiddenException('Bu randevu size ait değil');
    }

    // Randevunun tamamlanmış olduğunu kontrol et
    if (appointment.status !== AppointmentStatus.COMPLETED) {
      throw new BadRequestException(
        'Sadece tamamlanmış randevular için değerlendirme yapabilirsiniz',
      );
    }

    // Daha önce review yapılmış mı kontrol et
    const existingReview = await this.prisma.review.findFirst({
      where: {
        userId,
        appointmentId: createReviewDto.appointmentId,
      },
    });

    if (existingReview) {
      throw new ConflictException(
        'Bu randevu için zaten değerlendirme yapmışsınız',
      );
    }

    // Review'ı oluştur
    const review = await this.prisma.review.create({
      data: {
        userId,
        appointmentId: createReviewDto.appointmentId,
        rating: createReviewDto.rating,
        comment: createReviewDto.comment,
        status: ReviewStatus.PENDING, // Moderasyon için beklemede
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

    return this.transformToEntity(review);
  }

  /**
   * Tüm review'ları listeler (filtreleme ve sayfalama ile)
   * @param query - Sorgu parametreleri
   * @returns Review listesi ve toplam sayı
   */
  async findAll(query: ReviewQueryDto) {
    const {
      page = 1,
      limit = 10,
      status,
      minRating,
      maxRating,
      userId,
    } = query;
    const skip = (page - 1) * limit;

    // Filtre koşullarını oluştur
    const where: any = {};

    if (status) {
      where.status = status;
    }

    if (minRating || maxRating) {
      where.rating = {};
      if (minRating) where.rating.gte = minRating;
      if (maxRating) where.rating.lte = maxRating;
    }

    if (userId) {
      where.userId = userId;
    }

    // Toplam sayıyı al
    const total = await this.prisma.review.count({ where });

    // Review'ları al
    const reviews = await this.prisma.review.findMany({
      where,
      skip,
      take: limit,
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

    return {
      data: reviews.map((review) => this.transformToEntity(review)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Onaylanmış review'ları getirir (public endpoint için)
   * @param query - Sorgu parametreleri
   * @returns Onaylanmış review listesi
   */
  async findApproved(query: ReviewQueryDto) {
    return this.findAll({
      ...query,
      status: ReviewStatus.APPROVED,
    });
  }

  /**
   * Belirli bir review'ı getirir
   * @param id - Review ID'si
   * @returns Review detayları
   */
  async findOne(id: number): Promise<ReviewEntity> {
    const review = await this.prisma.review.findUnique({
      where: { id },
      include: {
        user: true,
        appointment: {
          include: {
            service: true,
          },
        },
      },
    });

    if (!review) {
      throw new NotFoundException('Değerlendirme bulunamadı');
    }

    return this.transformToEntity(review);
  }

  /**
   * Review'ı günceller (sadece kendi review'ını güncelleyebilir)
   * @param id - Review ID'si
   * @param userId - Güncelleyen kullanıcı ID'si
   * @param updateReviewDto - Güncelleme verileri
   * @returns Güncellenmiş review
   */
  async update(
    id: number,
    userId: number,
    updateReviewDto: UpdateReviewDto,
  ): Promise<ReviewEntity> {
    const review = await this.prisma.review.findUnique({
      where: { id },
    });

    if (!review) {
      throw new NotFoundException('Değerlendirme bulunamadı');
    }

    // Sadece kendi review'ını güncelleyebilir
    if (review.userId !== userId) {
      throw new ForbiddenException(
        'Bu değerlendirmeyi güncelleme yetkiniz yok',
      );
    }

    // Onaylanmış review'lar güncellenemez
    if (review.status === ReviewStatus.APPROVED) {
      throw new BadRequestException(
        'Onaylanmış değerlendirmeler güncellenemez',
      );
    }

    const updatedReview = await this.prisma.review.update({
      where: { id },
      data: {
        ...updateReviewDto,
        status: ReviewStatus.PENDING, // Güncelleme sonrası tekrar moderasyona gider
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

    return this.transformToEntity(updatedReview);
  }

  /**
   * Review'ı siler (sadece kendi review'ını silebilir)
   * @param id - Review ID'si
   * @param userId - Silen kullanıcı ID'si
   */
  async remove(id: number, userId: number): Promise<void> {
    const review = await this.prisma.review.findUnique({
      where: { id },
    });

    if (!review) {
      throw new NotFoundException('Değerlendirme bulunamadı');
    }

    // Sadece kendi review'ını silebilir
    if (review.userId !== userId) {
      throw new ForbiddenException('Bu değerlendirmeyi silme yetkiniz yok');
    }

    await this.prisma.review.delete({
      where: { id },
    });
  }

  /**
   * Review moderasyonu (Admin/Staff için)
   * @param id - Review ID'si
   * @param moderateReviewDto - Moderasyon verileri
   * @returns Modere edilmiş review
   */
  async moderate(
    id: number,
    moderateReviewDto: ModerateReviewDto,
  ): Promise<ReviewEntity> {
    const review = await this.prisma.review.findUnique({
      where: { id },
    });

    if (!review) {
      throw new NotFoundException('Değerlendirme bulunamadı');
    }

    const updatedReview = await this.prisma.review.update({
      where: { id },
      data: {
        status: moderateReviewDto.status,
        // Moderasyon nedenini comment'e ekleyebiliriz veya ayrı bir alan oluşturabiliriz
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

    return this.transformToEntity(updatedReview);
  }

  /**
   * Review istatistiklerini getirir
   * @returns Review istatistikleri
   */
  async getStatistics() {
    // Toplam review sayısı
    const totalReviews = await this.prisma.review.count({
      where: { status: ReviewStatus.APPROVED },
    });

    // Ortalama puan
    const avgRating = await this.prisma.review.aggregate({
      where: { status: ReviewStatus.APPROVED },
      _avg: { rating: true },
    });

    // Puan dağılımı
    const ratingDistribution = await Promise.all([
      this.prisma.review.count({
        where: { status: ReviewStatus.APPROVED, rating: 1 },
      }),
      this.prisma.review.count({
        where: { status: ReviewStatus.APPROVED, rating: 2 },
      }),
      this.prisma.review.count({
        where: { status: ReviewStatus.APPROVED, rating: 3 },
      }),
      this.prisma.review.count({
        where: { status: ReviewStatus.APPROVED, rating: 4 },
      }),
      this.prisma.review.count({
        where: { status: ReviewStatus.APPROVED, rating: 5 },
      }),
    ]);

    // Bekleyen moderasyon sayısı
    const pendingModeration = await this.prisma.review.count({
      where: { status: ReviewStatus.PENDING },
    });

    return {
      totalReviews,
      averageRating: avgRating._avg.rating
        ? Number(avgRating._avg.rating.toFixed(2))
        : 0,
      ratingDistribution: {
        1: ratingDistribution[0],
        2: ratingDistribution[1],
        3: ratingDistribution[2],
        4: ratingDistribution[3],
        5: ratingDistribution[4],
      },
      pendingModeration,
    };
  }

  /**
   * Kullanıcının review'larını getirir
   * @param userId - Kullanıcı ID'si
   * @param query - Sorgu parametreleri
   * @returns Kullanıcının review'ları
   */
  async findByUser(userId: number, query: ReviewQueryDto) {
    return this.findAll({
      ...query,
      userId,
    });
  }

  /**
   * Review'ı entity'ye dönüştürür ve kullanıcı adını maskeler
   * @param review - Prisma review objesi
   * @returns ReviewEntity
   */
  private transformToEntity(review: any): ReviewEntity {
    const entity = new ReviewEntity({
      id: review.id,
      userId: review.userId,
      appointmentId: review.appointmentId,
      rating: review.rating,
      comment: review.comment,
      status: review.status,
      createdAt: review.createdAt,
      updatedAt: review.updatedAt,
    });

    // Kullanıcı adını maskele (gizlilik için)
    if (review.user) {
      entity.maskedUserName = this.maskUserName(
        review.user.firstName,
        review.user.lastName,
      );
    }

    // Hizmet bilgisini ekle
    if (review.appointment?.service) {
      entity.service = {
        id: review.appointment.service.id,
        name: review.appointment.service.name,
      };
    }

    return entity;
  }

  /**
   * Kullanıcı adını maskeler (gizlilik için)
   * @param firstName - Ad
   * @param lastName - Soyad
   * @returns Maskelenmiş ad
   */
  private maskUserName(firstName: string, lastName: string): string {
    const maskName = (name: string): string => {
      if (!name || name.length === 0) return '';
      if (name.length === 1) return name;
      return name.charAt(0) + '*'.repeat(name.length - 1);
    };

    return `${maskName(firstName)} ${maskName(lastName)}`;
  }
}
