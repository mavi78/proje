import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Payment, PaymentStatus, Prisma } from '@prisma/client';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';

/**
 * Ödeme veri erişim katmanı
 * Prisma ile ödeme işlemlerini yönetir
 */
@Injectable()
export class PaymentRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Yeni ödeme kaydı oluşturur
   * @param createPaymentDto - Ödeme oluşturma verileri
   * @returns Promise<Payment> - Oluşturulan ödeme kaydı
   */
  async create(createPaymentDto: CreatePaymentDto): Promise<Payment> {
    const data: Prisma.PaymentCreateInput = {
      amount: new Prisma.Decimal(createPaymentDto.amount),
      paymentMethod: createPaymentDto.paymentMethod,
      status: PaymentStatus.PENDING,
      appointment: {
        connect: { id: createPaymentDto.appointmentId },
      },
    };

    // İndirim tutarı varsa ekle
    if (createPaymentDto.discountAmount) {
      data.discountAmount = new Prisma.Decimal(createPaymentDto.discountAmount);
    }

    // İndirim ID'si varsa bağla
    if (createPaymentDto.discountId) {
      data.discount = {
        connect: { id: createPaymentDto.discountId },
      };
    }

    // İşlem ID'si varsa ekle
    if (createPaymentDto.transactionId) {
      data.transactionId = createPaymentDto.transactionId;
    }

    return this.prisma.payment.create({
      data,
      include: {
        appointment: {
          include: {
            service: true,
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
        discount: true,
      },
    });
  }

  /**
   * ID'ye göre ödeme kaydını getirir
   * @param id - Ödeme ID'si
   * @returns Promise<Payment | null> - Ödeme kaydı veya null
   */
  async findById(id: number): Promise<Payment | null> {
    return this.prisma.payment.findUnique({
      where: { id },
      include: {
        appointment: {
          include: {
            service: true,
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
        discount: true,
      },
    });
  }

  /**
   * Randevu ID'sine göre ödeme kaydını getirir
   * @param appointmentId - Randevu ID'si
   * @returns Promise<Payment | null> - Ödeme kaydı veya null
   */
  async findByAppointmentId(appointmentId: number): Promise<Payment | null> {
    return this.prisma.payment.findUnique({
      where: { appointmentId },
      include: {
        appointment: {
          include: {
            service: true,
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
        discount: true,
      },
    });
  }

  /**
   * Tüm ödemeleri getirir (sayfalama ile)
   * @param skip - Atlanacak kayıt sayısı
   * @param take - Alınacak kayıt sayısı
   * @param where - Filtreleme koşulları
   * @returns Promise<Payment[]> - Ödeme listesi
   */
  async findMany(
    skip?: number,
    take?: number,
    where?: Prisma.PaymentWhereInput,
  ): Promise<Payment[]> {
    return this.prisma.payment.findMany({
      skip,
      take,
      where,
      include: {
        appointment: {
          include: {
            service: true,
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
        discount: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  /**
   * Ödeme kaydını günceller
   * @param id - Ödeme ID'si
   * @param updatePaymentDto - Güncellenecek veriler
   * @returns Promise<Payment> - Güncellenmiş ödeme kaydı
   */
  async update(
    id: number,
    updatePaymentDto: UpdatePaymentDto,
  ): Promise<Payment> {
    const data: Prisma.PaymentUpdateInput = {};

    // Güncelleme verilerini hazırla
    if (updatePaymentDto.amount) {
      data.amount = new Prisma.Decimal(updatePaymentDto.amount);
    }

    if (updatePaymentDto.discountAmount !== undefined) {
      data.discountAmount = updatePaymentDto.discountAmount
        ? new Prisma.Decimal(updatePaymentDto.discountAmount)
        : null;
    }

    if (updatePaymentDto.paymentMethod) {
      data.paymentMethod = updatePaymentDto.paymentMethod;
    }

    if (updatePaymentDto.status) {
      data.status = updatePaymentDto.status;
    }

    if (updatePaymentDto.transactionId !== undefined) {
      data.transactionId = updatePaymentDto.transactionId;
    }

    if (updatePaymentDto.discountId !== undefined) {
      if (updatePaymentDto.discountId) {
        data.discount = { connect: { id: updatePaymentDto.discountId } };
      } else {
        data.discount = { disconnect: true };
      }
    }

    return this.prisma.payment.update({
      where: { id },
      data,
      include: {
        appointment: {
          include: {
            service: true,
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
        discount: true,
      },
    });
  }

  /**
   * Ödeme kaydını siler
   * @param id - Ödeme ID'si
   * @returns Promise<Payment> - Silinen ödeme kaydı
   */
  async delete(id: number): Promise<Payment> {
    return this.prisma.payment.delete({
      where: { id },
    });
  }

  /**
   * Ödeme sayısını getirir
   * @param where - Filtreleme koşulları
   * @returns Promise<number> - Ödeme sayısı
   */
  async count(where?: Prisma.PaymentWhereInput): Promise<number> {
    return this.prisma.payment.count({ where });
  }

  /**
   * Belirli bir tarih aralığındaki ödemeleri getirir
   * @param startDate - Başlangıç tarihi
   * @param endDate - Bitiş tarihi
   * @param status - Ödeme durumu (opsiyonel)
   * @returns Promise<Payment[]> - Ödeme listesi
   */
  async findByDateRange(
    startDate: Date,
    endDate: Date,
    status?: PaymentStatus,
  ): Promise<Payment[]> {
    const where: Prisma.PaymentWhereInput = {
      createdAt: {
        gte: startDate,
        lte: endDate,
      },
    };

    if (status) {
      where.status = status;
    }

    return this.findMany(undefined, undefined, where);
  }

  /**
   * Kullanıcının ödeme geçmişini getirir
   * @param userId - Kullanıcı ID'si
   * @param skip - Atlanacak kayıt sayısı
   * @param take - Alınacak kayıt sayısı
   * @returns Promise<Payment[]> - Kullanıcının ödeme listesi
   */
  async findByUserId(
    userId: number,
    skip?: number,
    take?: number,
  ): Promise<Payment[]> {
    return this.findMany(skip, take, {
      appointment: {
        userId,
      },
    });
  }

  /**
   * Ödeme istatistiklerini getirir
   * @param startDate - Başlangıç tarihi (opsiyonel)
   * @param endDate - Bitiş tarihi (opsiyonel)
   * @returns Promise<object> - Ödeme istatistikleri
   */
  async getPaymentStats(startDate?: Date, endDate?: Date) {
    const where: Prisma.PaymentWhereInput = {};

    if (startDate && endDate) {
      where.createdAt = {
        gte: startDate,
        lte: endDate,
      };
    }

    const [
      totalPayments,
      completedPayments,
      pendingPayments,
      failedPayments,
      totalRevenue,
    ] = await Promise.all([
      this.count(where),
      this.count({ ...where, status: PaymentStatus.COMPLETED }),
      this.count({ ...where, status: PaymentStatus.PENDING }),
      this.count({ ...where, status: PaymentStatus.FAILED }),
      this.prisma.payment.aggregate({
        where: { ...where, status: PaymentStatus.COMPLETED },
        _sum: {
          amount: true,
        },
      }),
    ]);

    return {
      totalPayments,
      completedPayments,
      pendingPayments,
      failedPayments,
      totalRevenue: totalRevenue._sum.amount || new Prisma.Decimal(0),
    };
  }
}
