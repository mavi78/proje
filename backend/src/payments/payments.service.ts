import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Decimal } from '@prisma/client/runtime/library';
import { PaymentRepository } from './payment.repository';
import {
  NotificationsService,
  NotificationType,
} from '../notifications/notifications.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { PaymentCalculationDto } from './dto/payment-calculation.dto';
import {
  PaymentResponseDto,
  PaymentCalculationResponseDto,
} from './dto/payment-response.dto';
import {
  PaymentStatus,
  PaymentMethod,
  Prisma,
  AppointmentStatus,
} from '@prisma/client';

/**
 * Ödeme işleme servisi
 * Ödeme hesaplamaları, işlemleri ve geçmişi yönetir
 */
@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly paymentRepository: PaymentRepository,
    private readonly notificationService: NotificationsService,
  ) {}

  /**
   * Ödeme tutarını hesaplar
   * @param calculationDto - Hesaplama için gerekli veriler
   * @returns Promise<PaymentCalculationResponseDto> - Hesaplama sonucu
   */
  async calculatePayment(
    calculationDto: PaymentCalculationDto,
  ): Promise<PaymentCalculationResponseDto> {
    // Hizmetleri getir ve fiyatları hesapla
    const serviceIds = calculationDto.services.map((s) => s.serviceId);
    const services = await this.prisma.service.findMany({
      where: {
        id: { in: serviceIds },
        isActive: true,
      },
    });

    if (services.length !== serviceIds.length) {
      throw new BadRequestException(
        'Bazı hizmetler bulunamadı veya aktif değil',
      );
    }

    // Hizmet detaylarını ve alt toplamları hesapla
    const serviceDetails = calculationDto.services.map((serviceInfo) => {
      const service = services.find((s) => s.id === serviceInfo.serviceId);
      if (!service) {
        throw new BadRequestException(
          `Hizmet bulunamadı: ${serviceInfo.serviceId}`,
        );
      }

      const quantity = serviceInfo.quantity || 1;
      const subtotal = service.price.mul(quantity);

      return {
        id: service.id,
        name: service.name,
        price: service.price,
        quantity,
        subtotal,
      };
    });

    // Toplam tutarı hesapla
    const subtotal = serviceDetails.reduce(
      (sum, service) => sum.add(service.subtotal),
      new Prisma.Decimal(0),
    );

    // İndirim hesapla
    let appliedDiscount:
      | {
          id: number;
          name: string;
          code?: string;
          percentage?: number;
          fixedAmount?: Decimal;
          discountAmount: Decimal;
        }
      | undefined;
    let discountAmount = new Prisma.Decimal(0);

    if (calculationDto.discountCode || calculationDto.discountId) {
      const discount = await this.findValidDiscount(
        calculationDto.discountCode,
        calculationDto.discountId,
      );

      if (discount) {
        discountAmount = this.calculateDiscountAmount(subtotal, discount);
        appliedDiscount = {
          id: discount.id,
          name: discount.name,
          code: discount.code ?? undefined,
          percentage: discount.percentage
            ? Number(discount.percentage.toString())
            : undefined,
          fixedAmount: discount.fixedAmount ?? undefined,
          discountAmount,
        };
      }
    }

    // Net tutarı hesapla
    const total = subtotal.sub(discountAmount);

    return {
      subtotal,
      discountAmount,
      total: total.greaterThan(0) ? total : new Prisma.Decimal(0),
      services: serviceDetails,
      appliedDiscount,
    };
  }

  /**
   * Yeni ödeme kaydı oluşturur
   * @param createPaymentDto - Ödeme oluşturma verileri
   * @returns Promise<PaymentResponseDto> - Oluşturulan ödeme
   */
  async createPayment(
    createPaymentDto: CreatePaymentDto,
  ): Promise<PaymentResponseDto> {
    // Randevunun var olduğunu ve ödeme yapılabilir durumda olduğunu kontrol et
    const appointment = await this.prisma.appointment.findUnique({
      where: { id: createPaymentDto.appointmentId },
      include: {
        service: true,
        payment: true,
      },
    });

    if (!appointment) {
      throw new NotFoundException('Randevu bulunamadı');
    }

    if (appointment.payment) {
      throw new ConflictException('Bu randevu için zaten ödeme kaydı mevcut');
    }

    if (appointment.status !== AppointmentStatus.COMPLETED) {
      throw new BadRequestException(
        'Sadece tamamlanmış randevular için ödeme yapılabilir',
      );
    }

    // İndirim kontrolü
    if (createPaymentDto.discountId) {
      const discount = await this.findValidDiscount(
        undefined,
        createPaymentDto.discountId,
      );
      if (!discount) {
        throw new BadRequestException('Geçersiz indirim');
      }
    }

    // Transaction içinde ödeme oluştur
    return this.prisma.$transaction(
      async (
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        tx,
      ) => {
        // Ödeme kaydını oluştur
        const payment = await this.paymentRepository.create(createPaymentDto);

        // Bildirim gönder
        try {
          // Appointment bilgisini al
          const appointment = await this.prisma.appointment.findUnique({
            where: { id: payment.appointmentId },
            select: { userId: true },
          });

          await this.notificationService.sendAppointmentNotification(
            payment.appointmentId,
            NotificationType.PAYMENT_RECEIVED,
            appointment?.userId?.toString(),
          );
        } catch (error) {
          console.error('Ödeme bildirimi gönderilemedi:', error);
          // Bildirim hatası ödeme işlemini durdurmaz
        }

        return this.mapToResponseDto(payment);
      },
    );
  }

  /**
   * ID'ye göre ödeme kaydını getirir
   * @param id - Ödeme ID'si
   * @returns Promise<PaymentResponseDto> - Ödeme bilgileri
   */
  async findPaymentById(id: number): Promise<PaymentResponseDto> {
    const payment = await this.paymentRepository.findById(id);

    if (!payment) {
      throw new NotFoundException('Ödeme kaydı bulunamadı');
    }

    return this.mapToResponseDto(payment);
  }

  /**
   * Randevu ID'sine göre ödeme kaydını getirir
   * @param appointmentId - Randevu ID'si
   * @returns Promise<PaymentResponseDto> - Ödeme bilgileri
   */
  async findPaymentByAppointmentId(
    appointmentId: number,
  ): Promise<PaymentResponseDto> {
    const payment =
      await this.paymentRepository.findByAppointmentId(appointmentId);

    if (!payment) {
      throw new NotFoundException('Bu randevu için ödeme kaydı bulunamadı');
    }

    return this.mapToResponseDto(payment);
  }

  /**
   * Tüm ödemeleri getirir (sayfalama ile)
   * @param page - Sayfa numarası
   * @param limit - Sayfa başına kayıt sayısı
   * @param status - Ödeme durumu filtresi
   * @returns Promise<{ payments: PaymentResponseDto[], total: number }> - Ödeme listesi ve toplam sayı
   */
  async findAllPayments(
    page: number = 1,
    limit: number = 10,
    status?: PaymentStatus,
  ): Promise<{ payments: PaymentResponseDto[]; total: number }> {
    const skip = (page - 1) * limit;
    const where = status ? { status } : undefined;

    const [payments, total] = await Promise.all([
      this.paymentRepository.findMany(skip, limit, where),
      this.paymentRepository.count(where),
    ]);

    return {
      payments: payments.map((payment) => this.mapToResponseDto(payment)),
      total,
    };
  }

  /**
   * Ödeme kaydını günceller
   * @param id - Ödeme ID'si
   * @param updatePaymentDto - Güncellenecek veriler
   * @returns Promise<PaymentResponseDto> - Güncellenmiş ödeme
   */
  async updatePayment(
    id: number,
    updatePaymentDto: UpdatePaymentDto,
  ): Promise<PaymentResponseDto> {
    const existingPayment = await this.paymentRepository.findById(id);

    if (!existingPayment) {
      throw new NotFoundException('Ödeme kaydı bulunamadı');
    }

    // Tamamlanmış ödemelerde sadece durum güncellenebilir
    if (
      existingPayment.status === PaymentStatus.COMPLETED &&
      updatePaymentDto.amount !== undefined
    ) {
      throw new BadRequestException(
        'Tamamlanmış ödemelerde tutar değiştirilemez',
      );
    }

    // İndirim kontrolü
    if (updatePaymentDto.discountId) {
      const discount = await this.findValidDiscount(
        undefined,
        updatePaymentDto.discountId,
      );
      if (!discount) {
        throw new BadRequestException('Geçersiz indirim');
      }
    }

    const updatedPayment = await this.paymentRepository.update(
      id,
      updatePaymentDto,
    );

    // Durum değişikliği bildirimi
    if (
      updatePaymentDto.status &&
      updatePaymentDto.status !== existingPayment.status
    ) {
      try {
        // Appointment bilgisini al
        const appointment = await this.prisma.appointment.findUnique({
          where: { id: updatedPayment.appointmentId },
          select: { userId: true },
        });

        await this.notificationService.sendAppointmentNotification(
          updatedPayment.appointmentId,
          NotificationType.PAYMENT_RECEIVED,
          appointment?.userId?.toString(),
        );
      } catch (error) {
        console.error('Ödeme durum bildirimi gönderilemedi:', error);
      }
    }

    return this.mapToResponseDto(updatedPayment);
  }

  /**
   * Kullanıcının ödeme geçmişini getirir
   * @param userId - Kullanıcı ID'si
   * @param page - Sayfa numarası
   * @param limit - Sayfa başına kayıt sayısı
   * @returns Promise<{ payments: PaymentResponseDto[], total: number }> - Ödeme geçmişi
   */
  async getUserPaymentHistory(
    userId: number,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ payments: PaymentResponseDto[]; total: number }> {
    const skip = (page - 1) * limit;

    const [payments, total] = await Promise.all([
      this.paymentRepository.findByUserId(userId, skip, limit),
      this.paymentRepository.count({
        appointment: { userId },
      }),
    ]);

    return {
      payments: payments.map((payment) => this.mapToResponseDto(payment)),
      total,
    };
  }

  /**
   * Ödeme istatistiklerini getirir
   * @param startDate - Başlangıç tarihi (opsiyonel)
   * @param endDate - Bitiş tarihi (opsiyonel)
   * @returns Promise<object> - Ödeme istatistikleri
   */
  async getPaymentStatistics(startDate?: Date, endDate?: Date) {
    return this.paymentRepository.getPaymentStats(startDate, endDate);
  }

  /**
   * Geçerli indirim bulur
   * @param code - İndirim kodu
   * @param id - İndirim ID'si
   * @returns Promise<Discount | null> - Geçerli indirim veya null
   */
  private async findValidDiscount(code?: string, id?: number) {
    if (!code && !id) return null;

    const where: any = {
      isActive: true,
      validFrom: { lte: new Date() },
      validTo: { gte: new Date() },
    };

    if (code) where.code = code;
    if (id) where.id = id;

    return this.prisma.discount.findFirst({ where });
  }

  /**
   * İndirim tutarını hesaplar
   * @param subtotal - Alt toplam
   * @param discount - İndirim bilgileri
   * @returns Decimal - İndirim tutarı
   */
  private calculateDiscountAmount(
    subtotal: Prisma.Decimal,
    discount: {
      percentage?: Prisma.Decimal | null;
      fixedAmount?: Prisma.Decimal | null;
    },
  ): Prisma.Decimal {
    if (discount.percentage) {
      return subtotal.mul(discount.percentage).div(100);
    }

    if (discount.fixedAmount) {
      return discount.fixedAmount.lessThan(subtotal)
        ? discount.fixedAmount
        : subtotal;
    }

    return new Prisma.Decimal(0);
  }

  /**
   * Payment entity'sini ResponseDto'ya dönüştürür
   * @param payment - Payment entity
   * @returns PaymentResponseDto - Dönüştürülmüş DTO
   */
  private mapToResponseDto(payment: {
    id: number;
    appointmentId: number;
    amount: Prisma.Decimal;
    discountAmount?: Prisma.Decimal | null;
    paymentMethod: PaymentMethod;
    status: PaymentStatus;
    transactionId: string | null;
    createdAt: Date;
    updatedAt: Date;
    appointment?: {
      id: number;
      trackingNumber: string;
      appointmentDate: Date;
      service: {
        id: number;
        name: string;
        price: Prisma.Decimal;
      };
      user?: {
        id: number;
        firstName: string;
        lastName: string;
        email: string;
      };
    };
    discount?: {
      id: number;
      name: string;
      code: string;
      percentage?: number;
      fixedAmount?: Prisma.Decimal;
    };
  }): PaymentResponseDto {
    const netAmount = payment.discountAmount
      ? payment.amount.sub(payment.discountAmount)
      : payment.amount;

    return {
      id: payment.id,
      appointmentId: payment.appointmentId,
      amount: payment.amount,
      discountAmount: payment.discountAmount ?? undefined,
      netAmount,
      paymentMethod: payment.paymentMethod as PaymentMethod,
      status: payment.status as PaymentStatus,
      transactionId: payment.transactionId ?? undefined,
      createdAt: payment.createdAt,
      updatedAt: payment.updatedAt,
      appointment: payment.appointment
        ? {
            id: payment.appointment.id,
            trackingNumber: payment.appointment.trackingNumber,
            appointmentDate: payment.appointment.appointmentDate,
            service: {
              id: payment.appointment.service.id,
              name: payment.appointment.service.name,
              price: payment.appointment.service.price,
            },
            user: payment.appointment.user
              ? {
                  id: payment.appointment.user.id,
                  firstName: payment.appointment.user.firstName,
                  lastName: payment.appointment.user.lastName,
                  email: payment.appointment.user.email,
                }
              : undefined,
          }
        : undefined,
      discount: payment.discount
        ? {
            id: payment.discount.id,
            name: payment.discount.name,
            code: payment.discount.code ?? undefined,
            percentage: payment.discount.percentage
              ? Number(payment.discount.percentage.toString())
              : undefined,
            fixedAmount: payment.discount.fixedAmount,
          }
        : undefined,
    };
  }
}
