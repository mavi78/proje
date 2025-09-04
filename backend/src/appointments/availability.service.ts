import { Injectable, Inject, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import {
  TimeSlot,
  DayAvailability,
  StaffCapacity,
  ConflictInfo,
} from './interfaces/availability.interface';
import {
  startOfDay,
  endOfDay,
  format,
  parseISO,
  addMinutes,
  isAfter,
  isBefore,
  isEqual,
  differenceInMinutes,
  setHours,
  setMinutes,
} from 'date-fns';
import { AppointmentStatus } from '@prisma/client';

/**
 * Randevu müsaitlik servisi
 * Randevu müsaitlik hesaplamaları ve kapasite yönetimi için kullanılır
 */
@Injectable()
export class AvailabilityService {
  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  /**
   * Belirli bir tarih için müsait zaman dilimlerini hesaplar
   * @param date - Sorgulanacak tarih
   * @param serviceId - Hizmet ID'si
   * @param staffId - Çalışan ID'si (opsiyonel)
   * @returns Promise<TimeSlot[]> - Müsait zaman dilimleri
   */
  async getAvailableTimeSlots(
    date: string,
    serviceId: number,
    staffId?: number,
  ): Promise<TimeSlot[]> {
    // Cache key oluştur
    const cacheKey = `availability:${date}:${serviceId}:${staffId || 'all'}`;

    // Cache'den kontrol et
    const cached = await this.cacheManager.get<TimeSlot[]>(cacheKey);
    if (cached) {
      return cached;
    }

    // Hizmet bilgisini al
    const service = await this.prisma.service.findUnique({
      where: { id: serviceId },
    });

    if (!service || !service.isActive) {
      throw new BadRequestException('Hizmet bulunamadı veya aktif değil');
    }

    const queryDate = parseISO(date);
    const timeSlots: TimeSlot[] = [];

    // Çalışanları belirle
    const staffMembers = await this.getAvailableStaff(queryDate, staffId);

    // Her çalışan için müsait saatleri hesapla
    for (const staff of staffMembers) {
      const staffTimeSlots = await this.calculateStaffTimeSlots(
        queryDate,
        service.duration,
        staff,
      );
      timeSlots.push(...staffTimeSlots);
    }

    // Zaman dilimlerini sırala
    const sortedSlots = timeSlots.sort((a, b) =>
      a.startTime.localeCompare(b.startTime),
    );

    // Cache'e kaydet (5 dakika)
    await this.cacheManager.set(cacheKey, sortedSlots, 300);

    return sortedSlots;
  }

  /**
   * Günlük müsaitlik bilgisini getirir
   * @param date - Sorgulanacak tarih
   * @param serviceId - Hizmet ID'si
   * @param staffId - Çalışan ID'si (opsiyonel)
   * @returns Promise<DayAvailability> - Günlük müsaitlik bilgisi
   */
  async getDayAvailability(
    date: string,
    serviceId: number,
    staffId?: number,
  ): Promise<DayAvailability> {
    const queryDate = parseISO(date);
    const timeSlots = await this.getAvailableTimeSlots(
      date,
      serviceId,
      staffId,
    );

    // Çalışma günü kontrolü
    const isWorkingDay = await this.isWorkingDay(queryDate, staffId);

    return {
      date,
      timeSlots,
      isWorkingDay,
      nonWorkingReason: isWorkingDay ? undefined : 'Çalışma günü değil',
    };
  }

  /**
   * Çalışan kapasitelerini hesaplar
   * @param date - Sorgulanacak tarih
   * @param staffId - Çalışan ID'si (opsiyonel)
   * @returns Promise<StaffCapacity[]> - Çalışan kapasiteleri
   */
  async getStaffCapacities(
    date: string,
    staffId?: number,
  ): Promise<StaffCapacity[]> {
    const cacheKey = `capacity:${date}:${staffId || 'all'}`;

    // Cache'den kontrol et
    const cached = await this.cacheManager.get<StaffCapacity[]>(cacheKey);
    if (cached) {
      return cached;
    }

    const queryDate = parseISO(date);
    const capacities: StaffCapacity[] = [];

    // Çalışanları al
    const staffMembers = await this.getAvailableStaff(queryDate, staffId);

    for (const staff of staffMembers) {
      const capacity = await this.calculateStaffCapacity(queryDate, staff.id);
      capacities.push(capacity);
    }

    // Cache'e kaydet (10 dakika)
    await this.cacheManager.set(cacheKey, capacities, 600);

    return capacities;
  }

  /**
   * Randevu çakışmalarını tespit eder
   * @param appointmentDate - Randevu tarihi
   * @param duration - Hizmet süresi (dakika)
   * @param staffId - Çalışan ID'si
   * @param excludeAppointmentId - Hariç tutulacak randevu ID'si
   * @returns Promise<ConflictInfo[]> - Çakışma bilgileri
   */
  async detectConflicts(
    appointmentDate: Date,
    duration: number,
    staffId?: number,
    excludeAppointmentId?: number,
  ): Promise<ConflictInfo[]> {
    const conflicts: ConflictInfo[] = [];
    const appointmentEnd = addMinutes(appointmentDate, duration);

    if (!staffId) {
      return conflicts; // Çalışan belirtilmemişse çakışma yok
    }

    // Çalışan randevularını al
    const existingAppointments = await this.prisma.appointment.findMany({
      where: {
        staffId,
        id: excludeAppointmentId ? { not: excludeAppointmentId } : undefined,
        status: {
          in: [AppointmentStatus.CONFIRMED, AppointmentStatus.PENDING],
        },
        appointmentDate: {
          gte: startOfDay(appointmentDate),
          lte: endOfDay(appointmentDate),
        },
      },
      include: {
        service: true,
      },
    });

    // Her randevu için çakışma kontrolü
    for (const existing of existingAppointments) {
      const existingEnd = addMinutes(
        existing.appointmentDate,
        existing.service.duration,
      );

      // Çakışma var mı kontrol et
      const hasConflict = this.checkTimeOverlap(
        appointmentDate,
        appointmentEnd,
        existing.appointmentDate,
        existingEnd,
      );

      if (hasConflict) {
        conflicts.push({
          appointmentId: existing.id,
          conflictStart: format(
            existing.appointmentDate > appointmentDate
              ? existing.appointmentDate
              : appointmentDate,
            'HH:mm',
          ),
          conflictEnd: format(
            existingEnd < appointmentEnd ? existingEnd : appointmentEnd,
            'HH:mm',
          ),
          conflictType: 'TIME_OVERLAP',
          description: `${format(existing.appointmentDate, 'HH:mm')} - ${format(existingEnd, 'HH:mm')} saatleri arasında çakışma`,
        });
      }
    }

    return conflicts;
  }

  /**
   * Müsaitlik cache'ini temizler
   * @param date - Tarih (opsiyonel)
   * @param staffId - Çalışan ID'si (opsiyonel)
   */
  async clearAvailabilityCache(date?: string, staffId?: number): Promise<void> {
    const patterns: string[] = [];

    if (date && staffId) {
      patterns.push(`availability:${date}:*:${staffId}`);
      patterns.push(`capacity:${date}:${staffId}`);
    } else if (date) {
      patterns.push(`availability:${date}:*`);
      patterns.push(`capacity:${date}:*`);
    } else if (staffId) {
      patterns.push(`availability:*:*:${staffId}`);
      patterns.push(`capacity:*:${staffId}`);
    } else {
      patterns.push('availability:*');
      patterns.push('capacity:*');
    }

    // Cache temizleme (Redis pattern matching kullanılabilir)
    for (const pattern of patterns) {
      await this.cacheManager.del(pattern);
    }
  }

  /**
   * Müsait çalışanları getirir
   * @param date - Tarih
   * @param staffId - Belirli çalışan ID'si (opsiyonel)
   * @returns Promise<Staff[]> - Müsait çalışanlar
   */
  private async getAvailableStaff(date: Date, staffId?: number) {
    const where: any = {
      isActive: true,
    };

    if (staffId) {
      where.id = staffId;
    }

    return this.prisma.staff.findMany({
      where,
      include: {
        user: true,
      },
    });
  }

  /**
   * Çalışan için zaman dilimlerini hesaplar
   * @param date - Tarih
   * @param serviceDuration - Hizmet süresi
   * @param staff - Çalışan bilgisi
   * @returns Promise<TimeSlot[]> - Zaman dilimleri
   */
  private async calculateStaffTimeSlots(
    date: Date,
    serviceDuration: number,
    staff: any,
  ): Promise<TimeSlot[]> {
    const timeSlots: TimeSlot[] = [];

    // Çalışma saatlerini al
    const workingHours = await this.getWorkingHours(date, staff.id);

    if (!workingHours) {
      return timeSlots; // Çalışma saati yok
    }

    // Mevcut randevuları al
    const existingAppointments = await this.prisma.appointment.findMany({
      where: {
        staffId: staff.id,
        status: {
          in: [AppointmentStatus.CONFIRMED, AppointmentStatus.PENDING],
        },
        appointmentDate: {
          gte: startOfDay(date),
          lte: endOfDay(date),
        },
      },
      include: {
        service: true,
      },
      orderBy: {
        appointmentDate: 'asc',
      },
    });

    // Çalışma saatleri içinde slot'ları oluştur
    const workStart = this.parseTimeToDate(date, workingHours.startTime);
    const workEnd = this.parseTimeToDate(date, workingHours.endTime);

    let currentTime = workStart;

    while (isBefore(currentTime, workEnd)) {
      const slotEnd = addMinutes(currentTime, serviceDuration);

      // Slot çalışma saatleri içinde mi?
      if (isAfter(slotEnd, workEnd)) {
        break;
      }

      // Bu slot'ta çakışma var mı?
      const hasConflict = existingAppointments.some((appointment) => {
        const appointmentEnd = addMinutes(
          appointment.appointmentDate,
          appointment.service.duration,
        );
        return this.checkTimeOverlap(
          currentTime,
          slotEnd,
          appointment.appointmentDate,
          appointmentEnd,
        );
      });

      timeSlots.push({
        startTime: format(currentTime, 'HH:mm'),
        endTime: format(slotEnd, 'HH:mm'),
        staffId: staff.id,
        staff: {
          id: staff.id,
          user: {
            firstName: staff.user.firstName,
            lastName: staff.user.lastName,
          },
          specialization: staff.specialization,
        },
        isAvailable: !hasConflict,
        unavailableReason: hasConflict ? 'Çalışan müsait değil' : undefined,
      });

      // 15 dakika aralıklarla ilerle
      currentTime = addMinutes(currentTime, 15);
    }

    return timeSlots;
  }

  /**
   * Çalışan kapasitesini hesaplar
   * @param date - Tarih
   * @param staffId - Çalışan ID'si
   * @returns Promise<StaffCapacity> - Çalışan kapasitesi
   */
  private async calculateStaffCapacity(
    date: Date,
    staffId: number,
  ): Promise<StaffCapacity> {
    // Çalışan bilgisini al
    const staff = await this.prisma.staff.findUnique({
      where: { id: staffId },
      include: {
        user: true,
      },
    });

    if (!staff) {
      throw new BadRequestException('Çalışan bulunamadı');
    }

    // Çalışma saatlerini al
    const workingHours = await this.getWorkingHours(date, staffId);

    let totalCapacity = 0;
    if (workingHours) {
      const workStart = this.parseTimeToDate(date, workingHours.startTime);
      const workEnd = this.parseTimeToDate(date, workingHours.endTime);
      totalCapacity = differenceInMinutes(workEnd, workStart);
    }

    // Kullanılan kapasiteyi hesapla
    const appointments = await this.prisma.appointment.findMany({
      where: {
        staffId,
        status: {
          in: [AppointmentStatus.CONFIRMED, AppointmentStatus.PENDING],
        },
        appointmentDate: {
          gte: startOfDay(date),
          lte: endOfDay(date),
        },
      },
      include: {
        service: true,
      },
    });

    const usedCapacity = appointments.reduce(
      (total, appointment) => total + appointment.service.duration,
      0,
    );

    const remainingCapacity = Math.max(0, totalCapacity - usedCapacity);
    const utilizationRate =
      totalCapacity > 0 ? usedCapacity / totalCapacity : 0;

    return {
      staffId,
      staff: {
        id: staff.id,
        user: {
          firstName: staff.user.firstName,
          lastName: staff.user.lastName,
        },
        specialization: staff.specialization,
        isActive: staff.isActive,
      },
      totalCapacity,
      usedCapacity,
      remainingCapacity,
      utilizationRate,
    };
  }

  /**
   * Çalışma saatlerini getirir
   * @param date - Tarih
   * @param staffId - Çalışan ID'si
   * @returns Promise<WorkingHours | null> - Çalışma saatleri
   */
  private async getWorkingHours(date: Date, staffId: number) {
    // Önce özel gün kontrolü
    const specialDay = await this.prisma.workingHours.findFirst({
      where: {
        staffId,
        isSpecialDay: true,
        specificDate: {
          gte: startOfDay(date),
          lte: endOfDay(date),
        },
      },
    });

    if (specialDay) {
      return specialDay;
    }

    // Normal gün kontrolü
    const dayOfWeek = date.getDay();
    const dayNames = [
      'SUNDAY',
      'MONDAY',
      'TUESDAY',
      'WEDNESDAY',
      'THURSDAY',
      'FRIDAY',
      'SATURDAY',
    ];

    return this.prisma.workingHours.findFirst({
      where: {
        staffId,
        dayOfWeek: dayNames[dayOfWeek] as any,
        isSpecialDay: false,
      },
    });
  }

  /**
   * Çalışma günü kontrolü yapar
   * @param date - Tarih
   * @param staffId - Çalışan ID'si (opsiyonel)
   * @returns Promise<boolean> - Çalışma günü mü?
   */
  private async isWorkingDay(date: Date, staffId?: number): Promise<boolean> {
    if (staffId) {
      const workingHours = await this.getWorkingHours(date, staffId);
      return !!workingHours;
    }

    // Herhangi bir çalışanın çalışma günü var mı?
    const staffMembers = await this.getAvailableStaff(date);

    for (const staff of staffMembers) {
      const workingHours = await this.getWorkingHours(date, staff.id);
      if (workingHours) {
        return true;
      }
    }

    return false;
  }

  /**
   * Zaman string'ini Date objesine çevirir
   * @param date - Temel tarih
   * @param timeString - Saat string'i (HH:mm)
   * @returns Date - Tarih objesi
   */
  private parseTimeToDate(date: Date, timeString: string): Date {
    const [hours, minutes] = timeString.split(':').map(Number);
    return setMinutes(setHours(date, hours), minutes);
  }

  /**
   * İki zaman aralığının çakışıp çakışmadığını kontrol eder
   * @param start1 - İlk aralık başlangıcı
   * @param end1 - İlk aralık bitişi
   * @param start2 - İkinci aralık başlangıcı
   * @param end2 - İkinci aralık bitişi
   * @returns boolean - Çakışma var mı?
   */
  private checkTimeOverlap(
    start1: Date,
    end1: Date,
    start2: Date,
    end2: Date,
  ): boolean {
    return (
      ((isAfter(start1, start2) || isEqual(start1, start2)) &&
        isBefore(start1, end2)) ||
      (isAfter(end1, start2) &&
        (isBefore(end1, end2) || isEqual(end1, end2))) ||
      ((isBefore(start1, start2) || isEqual(start1, start2)) &&
        (isAfter(end1, end2) || isEqual(end1, end2)))
    );
  }
}
