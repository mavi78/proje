import {
  Injectable,
  NotFoundException,
  ConflictException,
  Inject,
  BadRequestException,
} from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { PrismaService } from '../prisma/prisma.service';
import { Staff, UserRole, DayOfWeek } from '@prisma/client';
import { CreateStaffDto } from './dto/create-staff.dto';
import { UpdateStaffDto } from './dto/update-staff.dto';

/**
 * Staff Service - Çalışan işlemlerini yönetir
 * Çalışan CRUD operasyonları ve çalışan özel işlemleri
 * Cache Manager ile performans optimizasyonu
 */
@Injectable()
export class StaffService {
  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  /**
   * Yeni çalışan oluşturur
   * @param createStaffDto - Çalışan oluşturma verileri
   * @returns Promise<Staff> - Oluşturulan çalışan bilgileri
   */
  async create(createStaffDto: CreateStaffDto): Promise<Staff> {
    // Kullanıcının var olup olmadığını kontrol et
    const user = await this.prisma.user.findUnique({
      where: { id: createStaffDto.userId },
    });

    if (!user) {
      throw new NotFoundException('Kullanıcı bulunamadı');
    }

    // Kullanıcının zaten çalışan olup olmadığını kontrol et
    const existingStaff = await this.prisma.staff.findUnique({
      where: { userId: createStaffDto.userId },
    });

    if (existingStaff) {
      throw new ConflictException('Bu kullanıcı zaten çalışan olarak kayıtlı');
    }

    // Kullanıcının rolünü STAFF olarak güncelle
    await this.prisma.user.update({
      where: { id: createStaffDto.userId },
      data: { role: UserRole.STAFF },
    });

    // Çalışan kaydını oluştur
    const staff = await this.prisma.staff.create({
      data: {
        userId: createStaffDto.userId,
        specialization: createStaffDto.specialization,
        isActive: createStaffDto.isActive ?? true,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
            role: true,
          },
        },
      },
    });

    // Cache'i temizle
    await this.invalidateCache(staff.id);

    return staff;
  }

  /**
   * Tüm çalışanları listeler
   * @param isActive - Aktiflik durumu filtresi (opsiyonel)
   * @returns Promise<Staff[]> - Çalışan listesi
   */
  async findAll(isActive?: boolean): Promise<Staff[]> {
    // Cache key oluştur
    const cacheKey = `staff:all:${isActive ?? 'all'}`;

    // Cache'den kontrol et
    let staffList = await this.cacheManager.get<Staff[]>(cacheKey);

    if (!staffList) {
      // Cache'de yoksa veritabanından getir
      staffList = await this.prisma.staff.findMany({
        where: isActive !== undefined ? { isActive } : undefined,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              phone: true,
              role: true,
            },
          },
          _count: {
            select: {
              appointments: true,
              workingHours: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      // Cache'e kaydet (5 dakika)
      await this.cacheManager.set(cacheKey, staffList, 300);
    }

    return staffList;
  }

  /**
   * ID'ye göre çalışan bulur
   * @param id - Çalışan ID'si
   * @returns Promise<Staff | null> - Bulunan çalışan veya null
   */
  async findOne(id: number): Promise<Staff | null> {
    return this.prisma.staff.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
            role: true,
          },
        },
        workingHours: true,
        _count: {
          select: {
            appointments: true,
          },
        },
      },
    });
  }

  /**
   * User ID'ye göre çalışan bulur
   * @param userId - Kullanıcı ID'si
   * @returns Promise<Staff | null> - Bulunan çalışan veya null
   */
  async findByUserId(userId: number): Promise<Staff | null> {
    return this.prisma.staff.findUnique({
      where: { userId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
            role: true,
          },
        },
        workingHours: true,
      },
    });
  }

  /**
   * Çalışan bilgilerini günceller
   * @param id - Çalışan ID'si
   * @param updateStaffDto - Güncellenecek veriler
   * @returns Promise<Staff> - Güncellenmiş çalışan
   */
  async update(id: number, updateStaffDto: UpdateStaffDto): Promise<Staff> {
    // Çalışanın var olup olmadığını kontrol et
    const existingStaff = await this.findOne(id);
    if (!existingStaff) {
      throw new NotFoundException('Çalışan bulunamadı');
    }

    const updatedStaff = await this.prisma.staff.update({
      where: { id },
      data: updateStaffDto,
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
            role: true,
          },
        },
      },
    });

    // Cache'i temizle
    await this.invalidateCache(id);

    return updatedStaff;
  }

  /**
   * Çalışanı siler
   * @param id - Çalışan ID'si
   * @returns Promise<Staff> - Silinen çalışan
   */
  async remove(id: number): Promise<Staff> {
    // Çalışanın var olup olmadığını kontrol et
    const existingStaff = await this.findOne(id);
    if (!existingStaff) {
      throw new NotFoundException('Çalışan bulunamadı');
    }

    // Çalışanın aktif randevuları var mı kontrol et
    const activeAppointments = await this.prisma.appointment.count({
      where: {
        staffId: id,
        status: {
          in: ['PENDING', 'CONFIRMED'],
        },
      },
    });

    if (activeAppointments > 0) {
      throw new ConflictException(
        'Aktif randevuları olan çalışan silinemez. Önce randevuları iptal edin.',
      );
    }

    // Kullanıcının rolünü CUSTOMER'a çevir
    await this.prisma.user.update({
      where: { id: existingStaff.userId },
      data: { role: UserRole.CUSTOMER },
    });

    // Çalışan kaydını sil
    const deletedStaff = await this.prisma.staff.delete({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
            role: true,
          },
        },
      },
    });

    // Cache'i temizle
    await this.invalidateCache(id);

    return deletedStaff;
  }

  /**
   * Çalışanın dashboard verilerini getirir
   * @param staffId - Çalışan ID'si
   * @returns Promise<any> - Dashboard verileri
   */
  async getDashboardData(staffId: number) {
    const staff = await this.findOne(staffId);
    if (!staff) {
      throw new NotFoundException('Çalışan bulunamadı');
    }

    const today = new Date();
    const startOfDay = new Date(today.setHours(0, 0, 0, 0));
    const endOfDay = new Date(today.setHours(23, 59, 59, 999));

    // Bugünkü randevuları getir
    const todayAppointments = await this.prisma.appointment.findMany({
      where: {
        staffId,
        appointmentDate: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
      include: {
        service: true,
        user: {
          select: {
            firstName: true,
            lastName: true,
            phone: true,
          },
        },
      },
      orderBy: {
        appointmentDate: 'asc',
      },
    });

    // İstatistikleri hesapla
    const stats = {
      todayTotal: todayAppointments.length,
      todayPending: todayAppointments.filter((apt) => apt.status === 'PENDING')
        .length,
      todayConfirmed: todayAppointments.filter(
        (apt) => apt.status === 'CONFIRMED',
      ).length,
      todayCompleted: todayAppointments.filter(
        (apt) => apt.status === 'COMPLETED',
      ).length,
    };

    return {
      staff,
      todayAppointments,
      stats,
    };
  }

  /**
   * Çalışanın müsaitlik durumunu bloke eder
   * @param staffId - Çalışan ID'si
   * @param startDate - Başlangıç tarihi
   * @param endDate - Bitiş tarihi
   * @param reason - Bloke etme sebebi
   * @returns Promise<any> - Bloke kaydı
   */
  async blockAvailability(
    staffId: number,
    startDate: Date,
    endDate: Date,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    reason?: string,
  ) {
    const staff = await this.findOne(staffId);
    if (!staff) {
      throw new NotFoundException('Çalışan bulunamadı');
    }

    // Çakışan randevuları kontrol et
    const conflictingAppointments = await this.prisma.appointment.findMany({
      where: {
        staffId,
        appointmentDate: {
          gte: startDate,
          lte: endDate,
        },
        status: {
          in: ['PENDING', 'CONFIRMED'],
        },
      },
    });

    if (conflictingAppointments.length > 0) {
      throw new ConflictException(
        `Bu tarih aralığında ${conflictingAppointments.length} adet randevu bulunmaktadır. Önce randevuları iptal edin.`,
      );
    }

    // Bloke kaydını oluştur (WorkingHours tablosunda özel gün olarak)
    return this.prisma.workingHours.create({
      data: {
        staffId,
        specificDate: startDate,
        startTime: '00:00',
        endTime: '00:00', // 00:00-00:00 = bloke edilmiş
        isSpecialDay: true,
      },
    });
  }

  /**
   * Çalışanın çalışma saatlerini yönetir
   * @param staffId - Çalışan ID'si
   * @param dayOfWeek - Haftanın günü
   * @param startTime - Başlangıç saati (HH:mm)
   * @param endTime - Bitiş saati (HH:mm)
   * @returns Promise<any> - Çalışma saati kaydı
   */
  async setWorkingHours(
    staffId: number,
    dayOfWeek: DayOfWeek,
    startTime: string,
    endTime: string,
  ) {
    const staff = await this.findOne(staffId);
    if (!staff) {
      throw new NotFoundException('Çalışan bulunamadı');
    }

    // Saat formatını kontrol et
    const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
    if (!timeRegex.test(startTime) || !timeRegex.test(endTime)) {
      throw new BadRequestException(
        'Geçersiz saat formatı. HH:mm formatında olmalıdır.',
      );
    }

    // Başlangıç saatinin bitiş saatinden önce olduğunu kontrol et
    const [startHour, startMinute] = startTime.split(':').map(Number);
    const [endHour, endMinute] = endTime.split(':').map(Number);
    const startMinutes = startHour * 60 + startMinute;
    const endMinutes = endHour * 60 + endMinute;

    if (startMinutes >= endMinutes) {
      throw new BadRequestException(
        'Başlangıç saati bitiş saatinden önce olmalıdır',
      );
    }

    // Mevcut kaydı kontrol et
    const existingWorkingHour = await this.prisma.workingHours.findFirst({
      where: {
        staffId,
        dayOfWeek,
        isSpecialDay: false,
      },
    });

    if (existingWorkingHour) {
      // Güncelle
      return this.prisma.workingHours.update({
        where: { id: existingWorkingHour.id },
        data: {
          startTime,
          endTime,
        },
      });
    } else {
      // Yeni kayıt oluştur
      return this.prisma.workingHours.create({
        data: {
          staffId,
          dayOfWeek,
          startTime,
          endTime,
          isSpecialDay: false,
        },
      });
    }
  }

  /**
   * Çalışanın çalışma saatlerini getirir
   * @param staffId - Çalışan ID'si
   * @returns Promise<any[]> - Çalışma saatleri listesi
   */
  async getWorkingHours(staffId: number) {
    const staff = await this.findOne(staffId);
    if (!staff) {
      throw new NotFoundException('Çalışan bulunamadı');
    }

    return this.prisma.workingHours.findMany({
      where: {
        staffId,
        isSpecialDay: false,
      },
      orderBy: {
        dayOfWeek: 'asc',
      },
    });
  }

  /**
   * Cache'i temizler
   * @param staffId - Çalışan ID'si (opsiyonel)
   */
  private async invalidateCache(staffId?: number) {
    // Tüm staff listesi cache'lerini temizle
    await this.cacheManager.del('staff:all:all');
    await this.cacheManager.del('staff:all:true');
    await this.cacheManager.del('staff:all:false');

    // Belirli çalışan cache'ini temizle
    if (staffId) {
      await this.cacheManager.del(`staff:${staffId}`);
      await this.cacheManager.del(`staff:dashboard:${staffId}`);
    }
  }
}
