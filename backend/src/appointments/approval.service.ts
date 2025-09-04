import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Inject,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AppointmentStatus, UserRole, Prisma } from '@prisma/client';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import {
  NotificationsService,
  NotificationType,
} from '../notifications/notifications.service';
import { AvailabilityService } from './availability.service';

/**
 * Onay geçmişi interface'i - genişletilmiş bilgilerle
 */
export interface ApprovalHistoryWithDetails {
  id: number;
  appointmentId: number;
  previousStatus: AppointmentStatus;
  newStatus: AppointmentStatus;
  approverId: number;
  approverName: string;
  reason?: string | null;
  conflictOverridden: boolean;
  createdAt: Date;
  appointment?: {
    trackingNumber: string;
    appointmentDate: Date;
    service: { name: string };
    user?: { firstName: string; lastName: string };
  };
}

/**
 * Toplu onay parametreleri
 */
export interface BatchApprovalDto {
  appointmentIds: number[];
  action: 'approve' | 'reject';
  reason?: string;
  overrideConflicts?: boolean;
}

/**
 * Onay sonucu
 */
export interface ApprovalResult {
  appointmentId: number;
  success: boolean;
  message: string;
  conflictOverridden?: boolean;
}

/**
 * Randevu onay servisi
 * Randevu onay/red işlemleri, toplu onay ve onay geçmişi yönetimi
 * Context7 MCP server'dan öğrenilen modern NestJS ve Prisma best practice'leri kullanır
 */
@Injectable()
export class ApprovalService {
  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private notificationService: NotificationsService,
    private availabilityService: AvailabilityService,
  ) {}

  /**
   * Randevu onaylar - Context7'den öğrenilen transaction ve error handling best practice'leri ile
   * @param appointmentId - Randevu ID'si
   * @param approverId - Onaylayan kişinin ID'si
   * @param overrideConflicts - Çakışmaları göz ardı et
   * @param reason - Onay nedeni
   * @returns Promise<ApprovalResult> - Onay sonucu
   */
  async approveAppointment(
    appointmentId: number,
    approverId: number,
    overrideConflicts: boolean = false,
    reason?: string,
  ): Promise<ApprovalResult> {
    // Cache key'leri tanımla
    const appointmentCacheKey = `appointment:${appointmentId}`;
    const approverCacheKey = `user:${approverId}`;

    // Randevuyu kontrol et - cache'den önce dene
    let appointment: any = await this.cacheManager.get(appointmentCacheKey);
    if (!appointment) {
      appointment = await this.prisma.appointment.findUnique({
        where: { id: appointmentId },
        include: {
          service: true,
          staff: {
            include: { user: true },
          },
          user: true,
        },
      });

      if (appointment) {
        // Cache'e kaydet (5 dakika)
        await this.cacheManager.set(appointmentCacheKey, appointment, 300);
      }
    }

    if (!appointment) {
      throw new NotFoundException('Randevu bulunamadı');
    }

    if (appointment.status !== AppointmentStatus.PENDING) {
      return {
        appointmentId,
        success: false,
        message: `Randevu zaten ${appointment.status} durumunda`,
      };
    }

    // Çakışma kontrolü (override edilmemişse)
    let conflictOverridden = false;
    let conflicts: any[] = [];

    if (!overrideConflicts) {
      conflicts = await this.availabilityService.detectConflicts(
        appointment.appointmentDate,
        appointment.service.duration,
        appointment.staffId ?? undefined,
        appointmentId, // Mevcut randevuyu hariç tut
      );

      if (conflicts && conflicts.length > 0) {
        return {
          appointmentId,
          success: false,
          message: `Çakışma tespit edildi: ${conflicts.map((c) => c.description).join(', ')}`,
        };
      }
    } else {
      conflictOverridden = true;
    }

    // Onaylayan kişiyi kontrol et - cache'den önce dene
    let approver: any = await this.cacheManager.get(approverCacheKey);
    if (!approver) {
      approver = await this.prisma.user.findUnique({
        where: { id: approverId },
      });

      if (approver) {
        // Cache'e kaydet (10 dakika)
        await this.cacheManager.set(approverCacheKey, approver, 600);
      }
    }

    if (
      !approver ||
      (approver.role !== UserRole.ADMIN && approver.role !== UserRole.STAFF)
    ) {
      throw new BadRequestException('Onay yetkisi yok');
    }

    // Transaction ile randevu güncelle ve geçmiş kaydet - Context7'den öğrenilen pattern
    const result = await this.prisma.$transaction(
      async (tx) => {
        // Randevu durumunu güncelle
        const updatedAppointment = await tx.appointment.update({
          where: { id: appointmentId },
          data: {
            status: AppointmentStatus.CONFIRMED,
            updatedAt: new Date(),
          },
          include: {
            service: true,
            staff: { include: { user: true } },
            user: true,
          },
        });

        // Onay geçmişini kaydet - gerçek ApprovalHistory tablosunu kullan
        await tx.approvalHistory.create({
          data: {
            appointmentId,
            previousStatus: AppointmentStatus.PENDING,
            newStatus: AppointmentStatus.CONFIRMED,
            approverId,
            reason,
            conflictOverridden,
          },
        });

        return updatedAppointment;
      },
      {
        // Transaction timeout ve isolation level ayarları
        timeout: 10000, // 10 saniye
        isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
      },
    );

    // Cache'leri temizle
    await this.clearApprovalCaches(appointmentId, approverId);

    // Bildirim gönder - async olarak hata durumunda işlemi engellemez
    try {
      await this.notificationService.sendAppointmentNotification(
        result.id,
        NotificationType.APPOINTMENT_CONFIRMED,
        result.userId?.toString(),
      );
    } catch (error) {
      console.error('Approval notification error:', error);
    }

    return {
      appointmentId,
      success: true,
      message: 'Randevu başarıyla onaylandı',
      conflictOverridden,
    };
  }

  /**
   * Randevu reddeder - gelişmiş hata yönetimi ve bildirimlerle
   * @param appointmentId - Randevu ID'si
   * @param approverId - Reddeden kişinin ID'si
   * @param reason - Red nedeni
   * @returns Promise<ApprovalResult> - Red sonucu
   */
  async rejectAppointment(
    appointmentId: number,
    approverId: number,
    reason?: string,
  ): Promise<ApprovalResult> {
    // Cache key'leri tanımla
    const appointmentCacheKey = `appointment:${appointmentId}`;
    const approverCacheKey = `user:${approverId}`;

    // Randevuyu kontrol et - cache'den önce dene
    let appointment: any = await this.cacheManager.get(appointmentCacheKey);
    if (!appointment) {
      appointment = await this.prisma.appointment.findUnique({
        where: { id: appointmentId },
        include: {
          service: true,
          staff: { include: { user: true } },
          user: true,
        },
      });

      if (appointment) {
        await this.cacheManager.set(appointmentCacheKey, appointment, 300);
      }
    }

    if (!appointment) {
      throw new NotFoundException('Randevu bulunamadı');
    }

    if (appointment.status !== AppointmentStatus.PENDING) {
      return {
        appointmentId,
        success: false,
        message: `Randevu zaten ${appointment.status} durumunda`,
      };
    }

    // Reddeden kişiyi kontrol et - cache'den önce dene
    let approver: any = await this.cacheManager.get(approverCacheKey);
    if (!approver) {
      approver = await this.prisma.user.findUnique({
        where: { id: approverId },
      });

      if (approver) {
        await this.cacheManager.set(approverCacheKey, approver, 600);
      }
    }

    if (
      !approver ||
      (approver.role !== UserRole.ADMIN && approver.role !== UserRole.STAFF)
    ) {
      throw new BadRequestException('Red yetkisi yok');
    }

    // Transaction ile randevu güncelle ve geçmiş kaydet
    const result = await this.prisma.$transaction(
      async (tx) => {
        // Randevu durumunu güncelle
        const updatedAppointment = await tx.appointment.update({
          where: { id: appointmentId },
          data: {
            status: AppointmentStatus.CANCELLED,
            updatedAt: new Date(),
          },
          include: {
            service: true,
            staff: { include: { user: true } },
            user: true,
          },
        });

        // Onay geçmişini kaydet - gerçek ApprovalHistory tablosunu kullan
        await tx.approvalHistory.create({
          data: {
            appointmentId,
            previousStatus: AppointmentStatus.PENDING,
            newStatus: AppointmentStatus.CANCELLED,
            approverId,
            reason,
            conflictOverridden: false, // Red işleminde çakışma override yok
          },
        });

        return updatedAppointment;
      },
      {
        timeout: 10000,
        isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
      },
    );

    // Cache'leri temizle
    await this.clearApprovalCaches(appointmentId, approverId);

    // Bildirim gönder - async olarak
    try {
      await this.notificationService.sendAppointmentNotification(
        result.id,
        NotificationType.APPOINTMENT_CANCELLED,
        result.userId?.toString(),
      );
    } catch (error) {
      console.error('Rejection notification error:', error);
    }

    return {
      appointmentId,
      success: true,
      message: 'Randevu başarıyla reddedildi',
    };
  }

  /**
   * Toplu onay/red işlemi yapar - paralel işleme ve hata yönetimi ile optimize edilmiş
   * @param batchApproval - Toplu onay parametreleri
   * @param approverId - Onaylayan kişinin ID'si
   * @returns Promise<ApprovalResult[]> - Onay sonuçları
   */
  async batchApproval(
    batchApproval: BatchApprovalDto,
    approverId: number,
  ): Promise<ApprovalResult[]> {
    // Batch boyutu kontrolü - performans için sınırla
    if (batchApproval.appointmentIds.length > 50) {
      throw new BadRequestException(
        'Toplu işlem için maksimum 50 randevu seçilebilir',
      );
    }

    // Onaylayan kişiyi bir kez kontrol et
    const approver = await this.prisma.user.findUnique({
      where: { id: approverId },
    });

    if (
      !approver ||
      (approver.role !== UserRole.ADMIN && approver.role !== UserRole.STAFF)
    ) {
      throw new BadRequestException('Toplu onay yetkisi yok');
    }

    // Paralel işleme için Promise.allSettled kullan - Context7'den öğrenilen pattern
    const promises = batchApproval.appointmentIds.map(async (appointmentId) => {
      try {
        if (batchApproval.action === 'approve') {
          return await this.approveAppointment(
            appointmentId,
            approverId,
            batchApproval.overrideConflicts,
            batchApproval.reason,
          );
        } else {
          return await this.rejectAppointment(
            appointmentId,
            approverId,
            batchApproval.reason,
          );
        }
      } catch (error) {
        return {
          appointmentId,
          success: false,
          message: error.message || 'Bilinmeyen hata',
        };
      }
    });

    // Tüm işlemleri paralel olarak çalıştır
    const settledResults = await Promise.allSettled(promises);

    // Sonuçları düzenle
    const results: ApprovalResult[] = settledResults.map((result, index) => {
      const appointmentId = batchApproval.appointmentIds[index];

      if (result.status === 'fulfilled') {
        return result.value;
      } else {
        return {
          appointmentId,
          success: false,
          message: result.reason?.message || 'İşlem başarısız',
        };
      }
    });

    // Batch işlem istatistiklerini log'la
    const successCount = results.filter((r) => r.success).length;
    const failureCount = results.length - successCount;

    console.log(
      `Batch ${batchApproval.action} completed: ${successCount} success, ${failureCount} failures`,
    );

    return results;
  }

  /**
   * Onay geçmişini getirir - gerçek ApprovalHistory tablosundan
   * @param appointmentId - Randevu ID'si (opsiyonel)
   * @param approverId - Onaylayan ID'si (opsiyonel)
   * @param limit - Kayıt limiti
   * @returns Promise<ApprovalHistoryWithDetails[]> - Onay geçmişi
   */
  async getApprovalHistory(
    appointmentId?: number,
    approverId?: number,
    limit: number = 50,
  ): Promise<ApprovalHistoryWithDetails[]> {
    // Cache key oluştur
    const cacheKey = `approval_history:${appointmentId || 'all'}:${approverId || 'all'}:${limit}`;

    // Cache'den kontrol et
    const cached =
      await this.cacheManager.get<ApprovalHistoryWithDetails[]>(cacheKey);
    if (cached) {
      return cached;
    }

    // Where koşullarını oluştur
    const whereClause: Prisma.ApprovalHistoryWhereInput = {};

    if (appointmentId) {
      whereClause.appointmentId = appointmentId;
    }

    if (approverId) {
      whereClause.approverId = approverId;
    }

    // Veritabanından çek - ilişkili verilerle birlikte
    const approvalHistories = await this.prisma.approvalHistory.findMany({
      where: whereClause,
      take: limit,
      orderBy: {
        createdAt: 'desc', // En yeni kayıtlar önce
      },
      include: {
        approver: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            role: true,
          },
        },
        appointment: {
          select: {
            trackingNumber: true,
            appointmentDate: true,
            service: {
              select: {
                name: true,
              },
            },
            user: {
              select: {
                firstName: true,
                lastName: true,
              },
            },
          },
        },
      },
    });

    // Interface'e uygun formata dönüştür
    const result: ApprovalHistoryWithDetails[] = approvalHistories.map(
      (history) => ({
        id: history.id,
        appointmentId: history.appointmentId,
        previousStatus: history.previousStatus,
        newStatus: history.newStatus,
        approverId: history.approverId,
        approverName: `${history.approver.firstName} ${history.approver.lastName}`,
        reason: history.reason,
        conflictOverridden: history.conflictOverridden,
        createdAt: history.createdAt,
        appointment: history.appointment
          ? {
              trackingNumber: history.appointment.trackingNumber,
              appointmentDate: history.appointment.appointmentDate,
              service: { name: history.appointment.service.name },
              user: history.appointment.user
                ? {
                    firstName: history.appointment.user.firstName,
                    lastName: history.appointment.user.lastName,
                  }
                : undefined,
            }
          : undefined,
      }),
    );

    // Cache'e kaydet (10 dakika)
    await this.cacheManager.set(cacheKey, result, 600);

    return result;
  }

  /**
   * Bekleyen randevuları getirir - cache ile optimize edilmiş
   * @param staffId - Çalışan ID'si (opsiyonel)
   * @param limit - Kayıt limiti
   * @returns Promise<Appointment[]> - Bekleyen randevular
   */
  async getPendingAppointments(staffId?: number, limit: number = 20) {
    // Cache key oluştur
    const cacheKey = `pending_appointments:${staffId || 'all'}:${limit}`;

    // Cache'den kontrol et
    const cached = await this.cacheManager.get(cacheKey);
    if (cached) {
      return cached;
    }

    const whereClause: Prisma.AppointmentWhereInput = {
      status: AppointmentStatus.PENDING,
    };

    if (staffId) {
      whereClause.staffId = staffId;
    }

    const appointments = await this.prisma.appointment.findMany({
      where: whereClause,
      take: limit,
      orderBy: [
        { createdAt: 'asc' }, // En eski bekleyenler önce
        { appointmentDate: 'asc' }, // Sonra randevu tarihine göre
      ],
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            phone: true,
            email: true,
          },
        },
        service: {
          select: {
            id: true,
            name: true,
            duration: true,
            price: true,
          },
        },
        staff: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        },
      },
    });

    // Cache'e kaydet (2 dakika - bekleyen randevular sık değişebilir)
    await this.cacheManager.set(cacheKey, appointments, 120);

    return appointments;
  }

  /**
   * Onay istatistiklerini getirir - cache ve detaylı analiz ile
   * @param startDate - Başlangıç tarihi
   * @param endDate - Bitiş tarihi
   * @returns Promise<object> - İstatistikler
   */
  async getApprovalStats(startDate?: Date, endDate?: Date) {
    // Cache key oluştur
    const cacheKey = `approval_stats:${startDate?.toISOString() || 'all'}:${endDate?.toISOString() || 'all'}`;

    // Cache'den kontrol et
    const cached = await this.cacheManager.get(cacheKey);
    if (cached) {
      return cached;
    }

    const whereClause: Prisma.AppointmentWhereInput = {};
    const historyWhereClause: Prisma.ApprovalHistoryWhereInput = {};

    if (startDate || endDate) {
      whereClause.createdAt = {};
      historyWhereClause.createdAt = {};
      if (startDate) {
        whereClause.createdAt.gte = startDate;
        historyWhereClause.createdAt.gte = startDate;
      }
      if (endDate) {
        whereClause.createdAt.lte = endDate;
        historyWhereClause.createdAt.lte = endDate;
      }
    }

    // Paralel olarak tüm istatistikleri çek - Context7'den öğrenilen pattern
    const [
      totalPending,
      totalApproved,
      totalRejected,
      totalCompleted,
      totalAppointments,
      approvalHistoryStats,
      avgApprovalTime,
    ] = await Promise.all([
      this.prisma.appointment.count({
        where: { ...whereClause, status: AppointmentStatus.PENDING },
      }),
      this.prisma.appointment.count({
        where: { ...whereClause, status: AppointmentStatus.CONFIRMED },
      }),
      this.prisma.appointment.count({
        where: { ...whereClause, status: AppointmentStatus.CANCELLED },
      }),
      this.prisma.appointment.count({
        where: { ...whereClause, status: AppointmentStatus.COMPLETED },
      }),
      this.prisma.appointment.count({ where: whereClause }),
      // Onay geçmişinden ek istatistikler
      this.prisma.approvalHistory.groupBy({
        by: ['newStatus'],
        _count: {
          id: true,
        },
        where: historyWhereClause,
      }),
      // Ortalama onay süresi hesapla
      this.calculateAverageApprovalTime(startDate, endDate),
    ]);

    // Çakışma override istatistikleri
    const conflictOverrides = await this.prisma.approvalHistory.count({
      where: {
        conflictOverridden: true,
        ...historyWhereClause,
      },
    });

    // En aktif onaylayıcıları bul
    const topApprovers = await this.prisma.approvalHistory.groupBy({
      by: ['approverId'],
      _count: {
        id: true,
      },
      where: historyWhereClause,
      orderBy: {
        _count: {
          id: 'desc',
        },
      },
      take: 5,
    });

    // Sonuçları hesapla
    const stats = {
      // Temel sayılar
      totalPending,
      totalApproved,
      totalRejected,
      totalCompleted,
      totalAppointments,

      // Oranlar
      approvalRate:
        totalAppointments > 0
          ? Math.round((totalApproved / totalAppointments) * 100 * 100) / 100
          : 0,
      rejectionRate:
        totalAppointments > 0
          ? Math.round((totalRejected / totalAppointments) * 100 * 100) / 100
          : 0,
      completionRate:
        totalAppointments > 0
          ? Math.round((totalCompleted / totalAppointments) * 100 * 100) / 100
          : 0,

      // Gelişmiş istatistikler
      conflictOverrides,
      avgApprovalTimeMinutes: avgApprovalTime,
      topApprovers: topApprovers.map((approver) => ({
        approverId: approver.approverId,
        approvalCount: (approver._count as any)?.id || 0,
      })),

      // Durum dağılımı
      statusDistribution: approvalHistoryStats.reduce(
        (acc, stat) => {
          acc[stat.newStatus] = (stat._count as any)?.id || 0;
          return acc;
        },
        {} as Record<string, number>,
      ),
    };

    // Cache'e kaydet (15 dakika)
    await this.cacheManager.set(cacheKey, stats, 900);

    return stats;
  }

  /**
   * Ortalama onay süresini hesaplar
   * @param startDate - Başlangıç tarihi
   * @param endDate - Bitiş tarihi
   * @returns Promise<number> - Ortalama onay süresi (dakika)
   */
  private async calculateAverageApprovalTime(
    startDate?: Date,
    endDate?: Date,
  ): Promise<number> {
    // Onay geçmişinden onaylanmış randevuları al
    const approvals = await this.prisma.approvalHistory.findMany({
      where: {
        newStatus: AppointmentStatus.CONFIRMED,
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      include: {
        appointment: {
          select: {
            createdAt: true,
          },
        },
      },
    });

    if (approvals.length === 0) {
      return 0;
    }

    // Her onay için süreyi hesapla
    const totalMinutes = approvals.reduce((sum, approval) => {
      const appointmentCreated = approval.appointment.createdAt;
      const approvalTime = approval.createdAt;
      const diffMinutes =
        (approvalTime.getTime() - appointmentCreated.getTime()) / (1000 * 60);
      return sum + diffMinutes;
    }, 0);

    return Math.round((totalMinutes / approvals.length) * 100) / 100;
  }

  /**
   * Onay cache'lerini temizler
   * @param appointmentId - Randevu ID'si
   * @param approverId - Onaylayan ID'si
   */
  private async clearApprovalCaches(
    appointmentId: number,
    approverId?: number,
  ): Promise<void> {
    const keysToDelete: string[] = [
      `appointment:${appointmentId}`,
      'pending_appointments:*',
      'approval_history:*',
      'approval_stats:*',
    ];

    if (approverId) {
      keysToDelete.push(`user:${approverId}`);
    }

    // Cache temizleme işlemini paralel yap
    await Promise.all(
      keysToDelete.map((key) => {
        if (key.includes('*')) {
          // Wildcard pattern'ler için özel temizleme gerekebilir
          // Şimdilik basit key'leri temizle
          return Promise.resolve();
        }
        return this.cacheManager.del(key);
      }),
    );
  }
}
