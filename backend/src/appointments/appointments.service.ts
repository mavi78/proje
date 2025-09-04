import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
  Inject,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';
import { AppointmentQueryDto } from './dto/appointment-query.dto';
import { Appointment, AppointmentStatus, Prisma } from '@prisma/client';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { startOfDay, endOfDay, format, parseISO } from 'date-fns';
import {
  NotificationsService,
  NotificationType,
} from '../notifications/notifications.service';
import { AvailabilityService } from './availability.service';

/**
 * Randevu servisi
 * Randevu yönetimi için tüm iş mantığını içerir
 */
@Injectable()
export class AppointmentsService {
  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private notificationService: NotificationsService,
    private availabilityService: AvailabilityService,
  ) {}

  /**
   * Yeni randevu oluşturur
   * Çakışma kontrolü yapar ve takip numarası üretir
   * @param createAppointmentDto - Randevu oluşturma verileri
   * @returns Promise<Appointment> - Oluşturulan randevu
   */
  async create(
    createAppointmentDto: CreateAppointmentDto,
  ): Promise<Appointment> {
    // Kayıtsız müşteri kontrolü
    if (!createAppointmentDto.userId) {
      if (
        !createAppointmentDto.customerFirstName ||
        !createAppointmentDto.customerLastName ||
        !createAppointmentDto.customerPhone
      ) {
        throw new BadRequestException(
          'Kayıtsız müşteri için ad, soyad ve telefon bilgileri zorunludur',
        );
      }
    }

    // Hizmet kontrolü
    const service = await this.prisma.service.findUnique({
      where: { id: createAppointmentDto.serviceId },
    });

    if (!service || !service.isActive) {
      throw new NotFoundException('Hizmet bulunamadı veya aktif değil');
    }

    // Çalışan kontrolü (eğer belirtilmişse)
    if (createAppointmentDto.staffId) {
      const staff = await this.prisma.staff.findUnique({
        where: { id: createAppointmentDto.staffId },
      });

      if (!staff || !staff.isActive) {
        throw new NotFoundException('Çalışan bulunamadı veya aktif değil');
      }
    }

    // Çakışma kontrolü - Availability service kullan
    const appointmentDate = parseISO(createAppointmentDto.appointmentDate);
    const conflicts = await this.availabilityService.detectConflicts(
      appointmentDate,
      service.duration,
      createAppointmentDto.staffId,
    );

    if (conflicts.length > 0) {
      throw new ConflictException(
        `Randevu çakışması: ${conflicts.map((c) => c.description).join(', ')}`,
      );
    }

    // Çalışma saatleri kontrolü
    const isValidTime = await this.validateWorkingHours(
      appointmentDate,
      createAppointmentDto.staffId,
    );

    if (!isValidTime) {
      throw new BadRequestException('Seçilen saat çalışma saatleri dışında');
    }

    // Takip numarası üretimi
    const trackingNumber = await this.generateTrackingNumber();

    // Randevu oluşturma
    const appointment = await this.prisma.appointment.create({
      data: {
        userId: createAppointmentDto.userId,
        serviceId: createAppointmentDto.serviceId,
        staffId: createAppointmentDto.staffId,
        appointmentDate,
        status: createAppointmentDto.status || AppointmentStatus.PENDING,
        trackingNumber,
        notes: createAppointmentDto.notes,
      },
      include: {
        user: true,
        service: true,
        staff: {
          include: {
            user: true,
          },
        },
      },
    });

    // Cache'i temizle
    await this.clearAppointmentCaches(
      appointment.userId ?? undefined,
      appointment.staffId ?? undefined,
    );

    // Availability cache'ini de temizle
    await this.availabilityService.clearAvailabilityCache(
      format(appointmentDate, 'yyyy-MM-dd'),
      appointment.staffId ?? undefined,
    );

    // Bildirim gönder
    try {
      await this.notificationService.sendAppointmentNotification(
        appointment.id,
        NotificationType.APPOINTMENT_CREATED,
        appointment.userId?.toString(),
      );
    } catch (error) {
      // Bildirim hatası randevu oluşturmayı engellemez, sadece log'la
      console.error('Notification error:', error);
    }

    return appointment;
  }

  /**
   * Tüm randevuları listeler (filtreleme ve pagination ile)
   * @param query - Sorgu parametreleri
   * @returns Promise<{ appointments: Appointment[], total: number }> - Randevu listesi ve toplam sayı
   */
  async findAll(query: AppointmentQueryDto) {
    const { page = 1, limit = 10, ...filters } = query;
    const skip = (page - 1) * limit;

    // Where koşullarını oluştur
    const where: Prisma.AppointmentWhereInput = {};

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.staffId) {
      where.staffId = filters.staffId;
    }

    if (filters.userId) {
      where.userId = filters.userId;
    }

    if (filters.trackingNumber) {
      where.trackingNumber = {
        contains: filters.trackingNumber,
        mode: 'insensitive',
      };
    }

    if (filters.startDate || filters.endDate) {
      where.appointmentDate = {};

      if (filters.startDate) {
        where.appointmentDate.gte = startOfDay(parseISO(filters.startDate));
      }

      if (filters.endDate) {
        where.appointmentDate.lte = endOfDay(parseISO(filters.endDate));
      }
    }

    // Cache key oluştur
    const cacheKey = `appointments:${JSON.stringify({ where, skip, limit })}`;

    // Cache'den kontrol et
    const cached = await this.cacheManager.get(cacheKey);
    if (cached) {
      return cached;
    }

    // Veritabanından çek
    const [appointments, total] = await Promise.all([
      this.prisma.appointment.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          appointmentDate: 'desc',
        },
        include: {
          user: true,
          service: true,
          staff: {
            include: {
              user: true,
            },
          },
        },
      }),
      this.prisma.appointment.count({ where }),
    ]);

    const result = { appointments, total };

    // Cache'e kaydet (5 dakika)
    await this.cacheManager.set(cacheKey, result, 300);

    return result;
  }

  /**
   * ID ile randevu bulur
   * @param id - Randevu ID'si
   * @returns Promise<Appointment> - Bulunan randevu
   */
  async findOne(id: number): Promise<Appointment> {
    const cacheKey = `appointment:${id}`;

    // Cache'den kontrol et
    const cached = await this.cacheManager.get<Appointment>(cacheKey);
    if (cached) {
      return cached;
    }

    const appointment = await this.prisma.appointment.findUnique({
      where: { id },
      include: {
        user: true,
        service: true,
        staff: {
          include: {
            user: true,
          },
        },
      },
    });

    if (!appointment) {
      throw new NotFoundException('Randevu bulunamadı');
    }

    // Cache'e kaydet (10 dakika)
    await this.cacheManager.set(cacheKey, appointment, 600);

    return appointment;
  }

  /**
   * Takip numarası ile randevu bulur
   * @param trackingNumber - Takip numarası
   * @returns Promise<Appointment> - Bulunan randevu
   */
  async findByTrackingNumber(trackingNumber: string): Promise<Appointment> {
    const cacheKey = `appointment:tracking:${trackingNumber}`;

    // Cache'den kontrol et
    const cached = await this.cacheManager.get<Appointment>(cacheKey);
    if (cached) {
      return cached;
    }

    const appointment = await this.prisma.appointment.findUnique({
      where: { trackingNumber },
      include: {
        user: true,
        service: true,
        staff: {
          include: {
            user: true,
          },
        },
      },
    });

    if (!appointment) {
      throw new NotFoundException('Randevu bulunamadı');
    }

    // Cache'e kaydet (10 dakika)
    await this.cacheManager.set(cacheKey, appointment, 600);

    return appointment;
  }

  /**
   * Randevu günceller
   * @param id - Randevu ID'si
   * @param updateAppointmentDto - Güncelleme verileri
   * @returns Promise<Appointment> - Güncellenmiş randevu
   */
  async update(
    id: number,
    updateAppointmentDto: UpdateAppointmentDto,
  ): Promise<Appointment> {
    const existingAppointment = await this.findOne(id);

    // Eğer tarih değişiyorsa çakışma kontrolü yap
    if (updateAppointmentDto.appointmentDate) {
      const newDate = parseISO(updateAppointmentDto.appointmentDate);
      // Service bilgisini ayrıca çek
      const service = await this.prisma.service.findUnique({
        where: { id: existingAppointment.serviceId },
      });

      if (!service) {
        throw new NotFoundException('Hizmet bulunamadı');
      }

      const conflicts = await this.availabilityService.detectConflicts(
        newDate,
        service.duration,
        updateAppointmentDto.staffId ??
          existingAppointment.staffId ??
          undefined,
        id, // Mevcut randevuyu hariç tut
      );

      if (conflicts.length > 0) {
        throw new ConflictException(
          `Randevu çakışması: ${conflicts.map((c) => c.description).join(', ')}`,
        );
      }

      // Çalışma saatleri kontrolü
      const isValidTime = await this.validateWorkingHours(
        newDate,
        updateAppointmentDto.staffId ??
          existingAppointment.staffId ??
          undefined,
      );

      if (!isValidTime) {
        throw new BadRequestException('Seçilen saat çalışma saatleri dışında');
      }
    }

    const updatedAppointment = await this.prisma.appointment.update({
      where: { id },
      data: {
        ...updateAppointmentDto,
        appointmentDate: updateAppointmentDto.appointmentDate
          ? parseISO(updateAppointmentDto.appointmentDate)
          : undefined,
        updatedAt: new Date(),
      },
      include: {
        user: true,
        service: true,
        staff: {
          include: {
            user: true,
          },
        },
      },
    });

    // Cache'i temizle
    await this.clearAppointmentCaches(
      updatedAppointment.userId ?? undefined,
      updatedAppointment.staffId ?? undefined,
      id,
    );

    // Availability cache'ini de temizle
    if (updateAppointmentDto.appointmentDate) {
      await this.availabilityService.clearAvailabilityCache(
        format(parseISO(updateAppointmentDto.appointmentDate), 'yyyy-MM-dd'),
        updatedAppointment.staffId ?? undefined,
      );
    }

    return updatedAppointment;
  }

  /**
   * Randevu siler
   * @param id - Randevu ID'si
   * @returns Promise<void>
   */
  async remove(id: number): Promise<void> {
    const appointment = await this.findOne(id);

    await this.prisma.appointment.delete({
      where: { id },
    });

    // Cache'i temizle
    await this.clearAppointmentCaches(
      appointment.userId ?? undefined,
      appointment.staffId ?? undefined,
      id,
    );

    // Availability cache'ini de temizle
    await this.availabilityService.clearAvailabilityCache(
      format(appointment.appointmentDate, 'yyyy-MM-dd'),
      appointment.staffId ?? undefined,
    );
  }

  /**
   * Randevu durumunu günceller
   * @param id - Randevu ID'si
   * @param status - Yeni durum
   * @returns Promise<Appointment> - Güncellenmiş randevu
   */
  async updateStatus(
    id: number,
    status: AppointmentStatus,
  ): Promise<Appointment> {
    const oldAppointment = await this.findOne(id);
    const updatedAppointment = await this.prisma.appointment.update({
      where: { id },
      data: { status, updatedAt: new Date() },
      include: {
        user: true,
        service: true,
        staff: {
          include: {
            user: true,
          },
        },
      },
    });

    // Durum değişikliği bildirimlerini gönder
    try {
      if (oldAppointment.status !== status) {
        switch (status) {
          case AppointmentStatus.CONFIRMED:
            await this.notificationService.sendAppointmentNotification(
              updatedAppointment.id,
              NotificationType.APPOINTMENT_CONFIRMED,
              updatedAppointment.userId?.toString(),
            );
            break;
          case AppointmentStatus.CANCELLED:
            await this.notificationService.sendAppointmentNotification(
              updatedAppointment.id,
              NotificationType.APPOINTMENT_CANCELLED,
              updatedAppointment.userId?.toString(),
            );
            break;
        }
      }
    } catch (error) {
      console.error('Notification error:', error);
    }

    return updatedAppointment;
  }

  /**
   * Çalışma saatleri kontrolü yapar
   * @param appointmentDate - Randevu tarihi
   * @param staffId - Çalışan ID'si (opsiyonel)
   * @returns Promise<boolean> - Geçerli saat mi?
   */
  private async validateWorkingHours(
    appointmentDate: Date,
    staffId?: number,
  ): Promise<boolean> {
    const dayOfWeek = appointmentDate.getDay();
    const appointmentTime = format(appointmentDate, 'HH:mm');

    // Önce özel gün kontrolü yap
    const specialDay = await this.prisma.workingHours.findFirst({
      where: {
        staffId: staffId || null,
        isSpecialDay: true,
        specificDate: {
          gte: startOfDay(appointmentDate),
          lte: endOfDay(appointmentDate),
        },
      },
    });

    if (specialDay) {
      return (
        appointmentTime >= specialDay.startTime &&
        appointmentTime <= specialDay.endTime
      );
    }

    // Normal gün kontrolü
    const dayNames = [
      'SUNDAY',
      'MONDAY',
      'TUESDAY',
      'WEDNESDAY',
      'THURSDAY',
      'FRIDAY',
      'SATURDAY',
    ];
    const workingHours = await this.prisma.workingHours.findFirst({
      where: {
        staffId: staffId || null,
        dayOfWeek: dayNames[dayOfWeek] as any,
        isSpecialDay: false,
      },
    });

    if (!workingHours) {
      return false; // Çalışma saati tanımlanmamış
    }

    return (
      appointmentTime >= workingHours.startTime &&
      appointmentTime <= workingHours.endTime
    );
  }

  /**
   * Benzersiz takip numarası üretir
   * @returns Promise<string> - Takip numarası
   */
  private async generateTrackingNumber(): Promise<string> {
    let trackingNumber!: string;
    let exists = true;

    // Benzersiz numara bulana kadar dene
    while (exists) {
      // Format: BS + YYYYMMDD + 4 haneli random sayı
      const date = format(new Date(), 'yyyyMMdd');
      const random = Math.floor(1000 + Math.random() * 9000);
      trackingNumber = `BS${date}${random}`;

      // Veritabanında var mı kontrol et
      const existing = await this.prisma.appointment.findUnique({
        where: { trackingNumber },
      });

      exists = !!existing;
    }

    return trackingNumber;
  }

  /**
   * Randevu cache'lerini temizler
   * @param userId - Kullanıcı ID'si
   * @param staffId - Çalışan ID'si
   * @param appointmentId - Randevu ID'si
   */
  private async clearAppointmentCaches(
    userId?: number,
    staffId?: number,
    appointmentId?: number,
  ): Promise<void> {
    const keysToDelete: string[] = [];

    if (appointmentId) {
      keysToDelete.push(`appointment:${appointmentId}`);
    }

    if (userId) {
      keysToDelete.push(`user:appointments:${userId}`);
    }

    if (staffId) {
      keysToDelete.push(`staff:appointments:${staffId}`);
    }

    // Genel appointment listesi cache'lerini de temizle
    keysToDelete.push('appointments:*');

    for (const key of keysToDelete) {
      await this.cacheManager.del(key);
    }
  }
}
