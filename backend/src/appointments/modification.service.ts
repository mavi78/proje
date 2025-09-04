import { Injectable, NotFoundException, Inject } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AppointmentStatus, Prisma } from '@prisma/client';
import { parseISO, addMinutes, format } from 'date-fns';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import {
  NotificationsService,
  NotificationType,
} from '../notifications/notifications.service';

/**
 * Randevu değişiklik geçmişi interface'i
 */
export interface ModificationHistory {
  id: number;
  appointmentId: number;
  fieldName: string;
  oldValue: string;
  newValue: string;
  modifiedBy: number;
  modifierName: string;
  reason?: string;
  createdAt: Date;
}

/**
 * Randevu yeniden planlama parametreleri
 */
export interface RescheduleDto {
  newDate: string; // ISO string
  newStaffId?: number;
  reason?: string;
  notifyCustomer?: boolean;
}

/**
 * Randevu iptal parametreleri
 */
export interface CancellationDto {
  reason?: string;
  refundAmount?: number;
  notifyCustomer?: boolean;
}

/**
 * Çalışan yeniden atama parametreleri
 */
export interface StaffReassignmentDto {
  newStaffId: number;
  reason?: string;
  notifyCustomer?: boolean;
}

/**
 * Değişiklik sonucu
 */
export interface ModificationResult {
  success: boolean;
  message: string;
  appointmentId: number;
  changes?: Record<string, { from: any; to: any }>;
  notificationSent?: boolean;
}

/**
 * Randevu değişiklik servisi
 * Randevu yeniden planlama, iptal, çalışan değişikliği ve değişiklik geçmişi yönetimi
 */
@Injectable()
export class ModificationService {
  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private notificationService: NotificationsService,
  ) {}

  /**
   * Randevu yeniden planlar
   * @param appointmentId - Randevu ID'si
   * @param rescheduleDto - Yeniden planlama verileri
   * @param modifierId - Değiştiren kişinin ID'si
   * @returns Promise<ModificationResult> - Değişiklik sonucu
   */
  async rescheduleAppointment(
    appointmentId: number,
    rescheduleDto: RescheduleDto,
    modifierId: number,
  ): Promise<ModificationResult> {
    // Randevuyu kontrol et
    const appointment = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: {
        service: true,
        staff: { include: { user: true } },
        user: true,
      },
    });

    if (!appointment) {
      throw new NotFoundException('Randevu bulunamadı');
    }

    // İptal edilmiş randevular yeniden planlanamaz
    if (appointment.status === AppointmentStatus.CANCELLED) {
      return {
        success: false,
        message: 'İptal edilmiş randevu yeniden planlanamaz',
        appointmentId,
      };
    }

    // Tamamlanmış randevular yeniden planlanamaz
    if (appointment.status === AppointmentStatus.COMPLETED) {
      return {
        success: false,
        message: 'Tamamlanmış randevu yeniden planlanamaz',
        appointmentId,
      };
    }

    const newDate = parseISO(rescheduleDto.newDate);
    const changes: Record<string, { from: any; to: any }> = {};

    // Tarih değişikliği kontrolü
    if (newDate.getTime() !== appointment.appointmentDate.getTime()) {
      // Çakışma kontrolü
      const conflicts = await this.checkRescheduleConflicts(
        appointmentId,
        newDate,
        rescheduleDto.newStaffId ?? appointment.staffId!,
        appointment.service.duration,
      );

      if (conflicts.length > 0) {
        return {
          success: false,
          message: `Çakışma tespit edildi: ${conflicts.join(', ')}`,
          appointmentId,
        };
      }

      // Çalışma saatleri kontrolü
      const isValidTime = await this.validateWorkingHours(
        newDate,
        rescheduleDto.newStaffId ?? appointment.staffId!,
      );

      if (!isValidTime) {
        return {
          success: false,
          message: 'Seçilen saat çalışma saatleri dışında',
          appointmentId,
        };
      }

      changes.appointmentDate = {
        from: appointment.appointmentDate,
        to: newDate,
      };
    }

    // Çalışan değişikliği kontrolü
    if (
      rescheduleDto.newStaffId &&
      rescheduleDto.newStaffId !== appointment.staffId
    ) {
      const newStaff = await this.prisma.staff.findUnique({
        where: { id: rescheduleDto.newStaffId },
        include: { user: true },
      });

      if (!newStaff || !newStaff.isActive) {
        return {
          success: false,
          message: 'Seçilen çalışan bulunamadı veya aktif değil',
          appointmentId,
        };
      }

      changes.staffId = {
        from: appointment.staffId,
        to: rescheduleDto.newStaffId,
      };
    }

    // Transaction ile güncelleme ve geçmiş kaydetme
    await this.prisma.$transaction(async (tx) => {
      // Randevuyu güncelle
      const updatedAppointment = await tx.appointment.update({
        where: { id: appointmentId },
        data: {
          appointmentDate: newDate,
          staffId: rescheduleDto.newStaffId || appointment.staffId,
          updatedAt: new Date(),
        },
        include: {
          service: true,
          staff: { include: { user: true } },
          user: true,
        },
      });

      // Değişiklik geçmişini kaydet
      for (const [fieldName, change] of Object.entries(changes)) {
        await this.createModificationHistory(
          tx,
          appointmentId,
          fieldName,
          change.from,
          change.to,
          modifierId,
          rescheduleDto.reason,
        );
      }

      return updatedAppointment;
    });

    // Bildirim gönderimi (simüle edilmiş)
    let notificationSent = false;
    if (rescheduleDto.notifyCustomer && appointment.user) {
      notificationSent = await this.sendRescheduleNotification(
        appointment,
        newDate,
      );
    }

    return {
      success: true,
      message: 'Randevu başarıyla yeniden planlandı',
      appointmentId,
      changes,
      notificationSent,
    };
  }

  /**
   * Randevu iptal eder
   * @param appointmentId - Randevu ID'si
   * @param cancellationDto - İptal verileri
   * @param modifierId - İptal eden kişinin ID'si
   * @returns Promise<ModificationResult> - İptal sonucu
   */
  async cancelAppointment(
    appointmentId: number,
    cancellationDto: CancellationDto,
    modifierId: number,
  ): Promise<ModificationResult> {
    // Randevuyu kontrol et
    const appointment = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: {
        service: true,
        staff: { include: { user: true } },
        user: true,
      },
    });

    if (!appointment) {
      throw new NotFoundException('Randevu bulunamadı');
    }

    // Zaten iptal edilmiş randevu
    if (appointment.status === AppointmentStatus.CANCELLED) {
      return {
        success: false,
        message: 'Randevu zaten iptal edilmiş',
        appointmentId,
      };
    }

    // Tamamlanmış randevu iptal edilemez
    if (appointment.status === AppointmentStatus.COMPLETED) {
      return {
        success: false,
        message: 'Tamamlanmış randevu iptal edilemez',
        appointmentId,
      };
    }

    const changes = {
      status: {
        from: appointment.status,
        to: AppointmentStatus.CANCELLED,
      },
    };

    // Transaction ile iptal ve geçmiş kaydetme
    await this.prisma.$transaction(async (tx) => {
      // Randevu durumunu güncelle
      await tx.appointment.update({
        where: { id: appointmentId },
        data: {
          status: AppointmentStatus.CANCELLED,
          updatedAt: new Date(),
        },
      });

      // Değişiklik geçmişini kaydet
      await this.createModificationHistory(
        tx,
        appointmentId,
        'status',
        appointment.status,
        AppointmentStatus.CANCELLED,
        modifierId,
        cancellationDto.reason,
      );

      // İade işlemi (eğer belirtilmişse)
      if (cancellationDto.refundAmount && cancellationDto.refundAmount > 0) {
        // Gerçek implementasyonda iade işlemi burada yapılacak
        console.log(
          `Refund processed: ${cancellationDto.refundAmount} for appointment ${appointmentId}`,
        );
      }
    });

    // Bildirim gönderimi (simüle edilmiş)
    let notificationSent = false;
    if (cancellationDto.notifyCustomer && appointment.user) {
      notificationSent = await this.sendCancellationNotification(appointment);
    }

    return {
      success: true,
      message: 'Randevu başarıyla iptal edildi',
      appointmentId,
      changes,
      notificationSent,
    };
  }

  /**
   * Çalışan yeniden atar
   * @param appointmentId - Randevu ID'si
   * @param reassignmentDto - Yeniden atama verileri
   * @param modifierId - Atayan kişinin ID'si
   * @returns Promise<ModificationResult> - Atama sonucu
   */
  async reassignStaff(
    appointmentId: number,
    reassignmentDto: StaffReassignmentDto,
    modifierId: number,
  ): Promise<ModificationResult> {
    // Randevuyu kontrol et
    const appointment = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: {
        service: true,
        staff: { include: { user: true } },
        user: true,
      },
    });

    if (!appointment) {
      throw new NotFoundException('Randevu bulunamadı');
    }

    // İptal edilmiş veya tamamlanmış randevularda çalışan değiştirilemez
    if (
      appointment.status === AppointmentStatus.CANCELLED ||
      appointment.status === AppointmentStatus.COMPLETED
    ) {
      return {
        success: false,
        message: 'Bu durumda olan randevularda çalışan değiştirilemez',
        appointmentId,
      };
    }

    // Aynı çalışan kontrolü
    if (appointment.staffId === reassignmentDto.newStaffId) {
      return {
        success: false,
        message: 'Randevu zaten bu çalışana atanmış',
        appointmentId,
      };
    }

    // Yeni çalışanı kontrol et
    const newStaff = await this.prisma.staff.findUnique({
      where: { id: reassignmentDto.newStaffId },
      include: { user: true },
    });

    if (!newStaff || !newStaff.isActive) {
      return {
        success: false,
        message: 'Seçilen çalışan bulunamadı veya aktif değil',
        appointmentId,
      };
    }

    // Çakışma kontrolü
    const hasConflict = await this.checkRescheduleConflicts(
      appointmentId,
      appointment.appointmentDate,
      reassignmentDto.newStaffId,
      appointment.service.duration,
    );

    if (hasConflict.length > 0) {
      return {
        success: false,
        message: `Çalışan çakışması: ${hasConflict.join(', ')}`,
        appointmentId,
      };
    }

    const changes = {
      staffId: {
        from: appointment.staffId,
        to: reassignmentDto.newStaffId,
      },
    };

    // Transaction ile güncelleme ve geçmiş kaydetme
    await this.prisma.$transaction(async (tx) => {
      // Çalışanı güncelle
      await tx.appointment.update({
        where: { id: appointmentId },
        data: {
          staffId: reassignmentDto.newStaffId,
          updatedAt: new Date(),
        },
      });

      // Değişiklik geçmişini kaydet
      await this.createModificationHistory(
        tx,
        appointmentId,
        'staffId',
        appointment.staffId,
        reassignmentDto.newStaffId,
        modifierId,
        reassignmentDto.reason,
      );
    });

    // Bildirim gönderimi (simüle edilmiş)
    let notificationSent = false;
    if (reassignmentDto.notifyCustomer && appointment.user) {
      notificationSent = await this.sendStaffChangeNotification(
        appointment,
        newStaff,
      );
    }

    return {
      success: true,
      message: 'Çalışan başarıyla değiştirildi',
      appointmentId,
      changes,
      notificationSent,
    };
  }

  /**
   * Değişiklik geçmişini getirir
   * @param appointmentId - Randevu ID'si (opsiyonel)
   * @param modifierId - Değiştiren kişinin ID'si (opsiyonel)
   * @param limit - Kayıt limiti
   * @returns Promise<ModificationHistory[]> - Değişiklik geçmişi
   */
  async getModificationHistory(
    appointmentId?: number,
    modifierId?: number,
    limit: number = 50,
  ): Promise<ModificationHistory[]> {
    const cacheKey = `modification-history:${appointmentId || 'all'}:${modifierId || 'all'}:${limit}`;

    // Cache'den kontrol et
    const cached = await this.cacheManager.get<ModificationHistory[]>(cacheKey);
    if (cached) {
      return cached;
    }

    const where: Prisma.ModificationHistoryWhereInput = {};

    if (appointmentId) {
      where.appointmentId = appointmentId;
    }

    if (modifierId) {
      where.modifierId = modifierId;
    }

    const history = await this.prisma.modificationHistory.findMany({
      where,
      take: limit,
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        appointment: {
          include: {
            service: true,
            user: true,
            staff: {
              include: {
                user: true,
              },
            },
          },
        },
        modifier: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            role: true,
          },
        },
      },
    });

    // Veriyi dönüştür
    const result: ModificationHistory[] = history.map((item) => ({
      id: item.id,
      appointmentId: item.appointmentId,
      fieldName: item.fieldName,
      oldValue: item.oldValue || '',
      newValue: item.newValue || '',
      modifiedBy: item.modifierId,
      modifierName: `${item.modifier.firstName} ${item.modifier.lastName}`,
      reason: item.reason || undefined,
      createdAt: item.createdAt,
    }));

    // Cache'e kaydet (5 dakika)
    await this.cacheManager.set(cacheKey, result, 300);

    return result;
  }

  /**
   * Yeniden planlama çakışmalarını kontrol eder
   * @param appointmentId - Randevu ID'si
   * @param newDate - Yeni tarih
   * @param staffId - Çalışan ID'si
   * @param duration - Süre (dakika)
   * @returns Promise<string[]> - Çakışma mesajları
   */
  private async checkRescheduleConflicts(
    appointmentId: number,
    newDate: Date,
    staffId: number,
    duration: number,
  ): Promise<string[]> {
    const conflicts: string[] = [];
    const appointmentEnd = addMinutes(newDate, duration);

    // Çalışan çakışma kontrolü
    const conflictingAppointments = await this.prisma.appointment.findMany({
      where: {
        staffId,
        id: { not: appointmentId }, // Mevcut randevuyu hariç tut
        status: {
          in: [AppointmentStatus.CONFIRMED, AppointmentStatus.PENDING],
        },
      },
      include: {
        service: true,
      },
    });

    // Detaylı çakışma kontrolü
    for (const conflict of conflictingAppointments) {
      const conflictEnd = addMinutes(
        conflict.appointmentDate,
        conflict.service.duration,
      );

      // Çakışma var mı kontrol et
      if (
        (newDate >= conflict.appointmentDate && newDate < conflictEnd) ||
        (appointmentEnd > conflict.appointmentDate &&
          appointmentEnd <= conflictEnd) ||
        (newDate <= conflict.appointmentDate && appointmentEnd >= conflictEnd)
      ) {
        conflicts.push(
          `Çalışan ${conflict.appointmentDate.toLocaleTimeString()} saatinde müsait değil`,
        );
      }
    }

    return conflicts;
  }

  /**
   * Değişiklik geçmişi kaydı oluşturur
   * @param tx - Transaction
   * @param appointmentId - Randevu ID'si
   * @param fieldName - Alan adı
   * @param oldValue - Eski değer
   * @param newValue - Yeni değer
   * @param modifierId - Değiştiren kişinin ID'si
   * @param reason - Neden
   */
  private async createModificationHistory(
    tx: Prisma.TransactionClient,
    appointmentId: number,
    fieldName: string,
    oldValue: any,
    newValue: any,
    modifierId: number,
    reason?: string,
  ) {
    // Değerleri string'e çevir (JSON formatında)
    const oldValueStr =
      oldValue !== null && oldValue !== undefined
        ? typeof oldValue === 'object'
          ? JSON.stringify(oldValue)
          : String(oldValue)
        : null;

    const newValueStr =
      newValue !== null && newValue !== undefined
        ? typeof newValue === 'object'
          ? JSON.stringify(newValue)
          : String(newValue)
        : null;

    await tx.modificationHistory.create({
      data: {
        appointmentId,
        fieldName,
        oldValue: oldValueStr,
        newValue: newValueStr,
        modifierId,
        reason,
      },
    });

    // Cache'i temizle
    await this.clearModificationCache(appointmentId, modifierId);
  }

  /**
   * Çalışma saatleri kontrolü yapar
   * @param appointmentDate - Randevu tarihi
   * @param staffId - Çalışan ID'si
   * @returns Promise<boolean> - Geçerli saat mi?
   */
  private async validateWorkingHours(
    appointmentDate: Date,
    staffId: number,
  ): Promise<boolean> {
    const dayOfWeek = appointmentDate.getDay();
    const appointmentTime = format(appointmentDate, 'HH:mm');

    // Önce özel gün kontrolü yap
    const specialDay = await this.prisma.workingHours.findFirst({
      where: {
        staffId: staffId,
        isSpecialDay: true,
        specificDate: {
          gte: new Date(
            appointmentDate.getFullYear(),
            appointmentDate.getMonth(),
            appointmentDate.getDate(),
          ),
          lte: new Date(
            appointmentDate.getFullYear(),
            appointmentDate.getMonth(),
            appointmentDate.getDate(),
            23,
            59,
            59,
          ),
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
        staffId: staffId,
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
   * Modification cache'lerini temizler
   * @param appointmentId - Randevu ID'si
   * @param modifierId - Değiştiren kişinin ID'si
   */
  private async clearModificationCache(
    appointmentId?: number,
    modifierId?: number,
  ): Promise<void> {
    const keysToDelete: string[] = [];

    if (appointmentId) {
      keysToDelete.push(`modification-history:${appointmentId}:*`);
    }

    if (modifierId) {
      keysToDelete.push(`modification-history:*:${modifierId}:*`);
    }

    // Genel cache'leri de temizle
    keysToDelete.push('modification-history:all:*');

    for (const key of keysToDelete) {
      await this.cacheManager.del(key);
    }
  }

  /**
   * Yeniden planlama bildirimi gönderir
   * @param appointment - Randevu bilgileri
   * @param newDate - Yeni tarih
   * @returns Promise<boolean> - Bildirim gönderildi mi?
   */
  private async sendRescheduleNotification(
    appointment: any,
    newDate: Date,
  ): Promise<boolean> {
    try {
      await this.notificationService.sendAppointmentNotification(
        appointment.id,
        NotificationType.APPOINTMENT_RESCHEDULED,
        appointment.userId?.toString(),
      );
      return true;
    } catch (error) {
      console.error('Reschedule notification error:', error);
      return false;
    }
  }

  /**
   * İptal bildirimi gönderir
   * @param appointment - Randevu bilgileri
   * @returns Promise<boolean> - Bildirim gönderildi mi?
   */
  private async sendCancellationNotification(
    appointment: any,
  ): Promise<boolean> {
    try {
      await this.notificationService.sendAppointmentNotification(
        appointment.id,
        NotificationType.APPOINTMENT_CANCELLED,
        appointment.userId?.toString(),
      );
      return true;
    } catch (error) {
      console.error('Cancellation notification error:', error);
      return false;
    }
  }

  /**
   * Çalışan değişikliği bildirimi gönderir
   * @param appointment - Randevu bilgileri
   * @param newStaff - Yeni çalışan bilgileri
   * @returns Promise<boolean> - Bildirim gönderildi mi?
   */
  private async sendStaffChangeNotification(
    appointment: any,
    newStaff: any,
  ): Promise<boolean> {
    try {
      await this.notificationService.sendAppointmentNotification(
        appointment.id,
        NotificationType.APPOINTMENT_RESCHEDULED, // Staff değişikliği için en yakın tür
        appointment.userId?.toString(),
      );
      return true;
    } catch (error) {
      console.error('Staff change notification error:', error);
      return false;
    }
  }
}
