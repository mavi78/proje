import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateWorkingHoursDto } from './dto/create-working-hours.dto';
import { UpdateWorkingHoursDto } from './dto/update-working-hours.dto';
import { WorkingHoursQueryDto } from './dto/working-hours-query.dto';
import { WorkingHours, DayOfWeek, Prisma } from '@prisma/client';
import { isAfter, isBefore, parse, startOfDay, endOfDay } from 'date-fns';

/**
 * Çalışma saatleri yönetim servisi
 * Normal ve özel günler için çalışma saatleri CRUD işlemleri
 * Müsaitlik hesaplama ve validasyon işlemleri
 */
@Injectable()
export class WorkingHoursService {
  constructor(private prisma: PrismaService) {}

  /**
   * Yeni çalışma saati kaydı oluşturur
   * @param createWorkingHoursDto - Çalışma saati bilgileri
   * @returns Promise<WorkingHours> - Oluşturulan çalışma saati
   */
  async create(
    createWorkingHoursDto: CreateWorkingHoursDto,
  ): Promise<WorkingHours> {
    // Çalışan kontrolü (eğer staffId varsa) - önce bu kontrol edilmeli
    if (createWorkingHoursDto.staffId) {
      await this.validateStaffExists(createWorkingHoursDto.staffId);
    }

    // Zaman validasyonu
    this.validateWorkingHours(createWorkingHoursDto);

    // Çakışma kontrolü
    await this.checkForConflicts(createWorkingHoursDto);

    return this.prisma.workingHours.create({
      data: {
        ...createWorkingHoursDto,
        specificDate: createWorkingHoursDto.specificDate
          ? new Date(createWorkingHoursDto.specificDate)
          : null,
      },
      include: {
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
  }

  /**
   * Tüm çalışma saatlerini getirir (filtreleme ile)
   * @param query - Filtreleme parametreleri
   * @returns Promise<WorkingHours[]> - Çalışma saatleri listesi
   */
  async findAll(query: WorkingHoursQueryDto): Promise<WorkingHours[]> {
    const where: Prisma.WorkingHoursWhereInput = {};

    // Filtreleme koşulları
    if (query.staffId !== undefined) {
      where.staffId = query.staffId;
    }

    if (query.dayOfWeek) {
      where.dayOfWeek = query.dayOfWeek;
    }

    if (query.specificDate) {
      const date = new Date(query.specificDate);
      where.specificDate = {
        gte: startOfDay(date),
        lte: endOfDay(date),
      };
    }

    if (query.isSpecialDay !== undefined) {
      where.isSpecialDay = query.isSpecialDay;
    }

    // Aktif çalışan filtresi
    if (query.activeStaffOnly && query.staffId === undefined) {
      where.OR = [
        { staffId: null }, // Genel salon saatleri
        {
          staff: {
            isActive: true,
          },
        },
      ];
    }

    return this.prisma.workingHours.findMany({
      where,
      include: {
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
      orderBy: [
        { isSpecialDay: 'asc' },
        { dayOfWeek: 'asc' },
        { startTime: 'asc' },
      ],
    });
  }

  /**
   * ID ile çalışma saati kaydını getirir
   * @param id - Çalışma saati ID'si
   * @returns Promise<WorkingHours> - Çalışma saati bilgileri
   */
  async findOne(id: number): Promise<WorkingHours> {
    const workingHours = await this.prisma.workingHours.findUnique({
      where: { id },
      include: {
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

    if (!workingHours) {
      throw new NotFoundException(
        `ID ${id} ile çalışma saati kaydı bulunamadı`,
      );
    }

    return workingHours;
  }

  /**
   * Çalışma saati kaydını günceller
   * @param id - Çalışma saati ID'si
   * @param updateWorkingHoursDto - Güncellenecek bilgiler
   * @returns Promise<WorkingHours> - Güncellenmiş çalışma saati
   */
  async update(
    id: number,
    updateWorkingHoursDto: UpdateWorkingHoursDto,
  ): Promise<WorkingHours> {
    // Mevcut kayıt kontrolü
    await this.findOne(id);

    // Zaman validasyonu (eğer saat bilgileri güncelleniyor ise)
    if (updateWorkingHoursDto.startTime || updateWorkingHoursDto.endTime) {
      const existingRecord = await this.findOne(id);
      const mergedData = {
        ...existingRecord,
        ...updateWorkingHoursDto,
        staffId: existingRecord.staffId ?? undefined, // null'ı undefined'a çevir
        dayOfWeek: existingRecord.dayOfWeek ?? undefined, // null'ı undefined'a çevir
        specificDate: existingRecord.specificDate
          ? existingRecord.specificDate.toISOString().split('T')[0]
          : undefined, // Date'i string'e çevir
      };
      this.validateWorkingHours(mergedData);
    }

    // Çakışma kontrolü
    await this.checkForConflicts(updateWorkingHoursDto, id);

    return this.prisma.workingHours.update({
      where: { id },
      data: {
        ...updateWorkingHoursDto,
        specificDate: updateWorkingHoursDto.specificDate
          ? new Date(updateWorkingHoursDto.specificDate)
          : undefined,
      },
      include: {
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
  }

  /**
   * Çalışma saati kaydını siler
   * @param id - Çalışma saati ID'si
   * @returns Promise<WorkingHours> - Silinen çalışma saati
   */
  async remove(id: number): Promise<WorkingHours> {
    // Mevcut kayıt kontrolü
    await this.findOne(id);

    return this.prisma.workingHours.delete({
      where: { id },
      include: {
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
  }

  /**
   * Belirli bir tarih için müsaitlik hesaplar
   * @param date - Kontrol edilecek tarih
   * @param staffId - Çalışan ID (opsiyonel)
   * @returns Promise<{isAvailable: boolean, workingHours: WorkingHours[]}> - Müsaitlik bilgisi
   */
  async calculateAvailability(
    date: Date,
    staffId?: number,
  ): Promise<{
    isAvailable: boolean;
    workingHours: WorkingHours[];
    reason?: string;
  }> {
    const dayOfWeek = this.getDayOfWeekFromDate(date);

    // Önce özel gün kontrolü
    const specialDayHours = await this.prisma.workingHours.findMany({
      where: {
        staffId: staffId || null,
        isSpecialDay: true,
        specificDate: {
          gte: startOfDay(date),
          lte: endOfDay(date),
        },
      },
      include: {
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

    if (specialDayHours.length > 0) {
      return {
        isAvailable: true,
        workingHours: specialDayHours,
      };
    }

    // Normal gün kontrolü
    const regularHours = await this.prisma.workingHours.findMany({
      where: {
        staffId: staffId || null,
        dayOfWeek,
        isSpecialDay: false,
      },
      include: {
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

    if (regularHours.length === 0) {
      return {
        isAvailable: false,
        workingHours: [],
        reason: staffId
          ? 'Çalışan bu gün için çalışma saati tanımlanmamış'
          : 'Salon bu gün kapalı',
      };
    }

    return {
      isAvailable: true,
      workingHours: regularHours,
    };
  }

  /**
   * Çalışma saatleri validasyonu
   * @param data - Validasyon yapılacak veri
   */
  private validateWorkingHours(data: Partial<CreateWorkingHoursDto>): void {
    if (!data.startTime || !data.endTime) {
      return;
    }

    // Saat formatı kontrolü (regex ile zaten kontrol ediliyor ama ek güvenlik)
    const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
    if (!timeRegex.test(data.startTime) || !timeRegex.test(data.endTime)) {
      throw new BadRequestException('Saat formatı HH:mm olmalıdır');
    }

    // Başlangıç saati bitiş saatinden önce olmalı
    const startTime = parse(data.startTime, 'HH:mm', new Date());
    const endTime = parse(data.endTime, 'HH:mm', new Date());

    if (!isBefore(startTime, endTime)) {
      throw new BadRequestException(
        'Başlangıç saati bitiş saatinden önce olmalıdır',
      );
    }

    // Minimum çalışma süresi kontrolü (30 dakika)
    const diffInMinutes =
      (endTime.getTime() - startTime.getTime()) / (1000 * 60);
    if (diffInMinutes < 30) {
      throw new BadRequestException(
        'Minimum çalışma süresi 30 dakika olmalıdır',
      );
    }

    // Özel gün kontrolü
    if (data.isSpecialDay && !data.specificDate) {
      throw new BadRequestException('Özel gün için tarih belirtilmelidir');
    }

    if (!data.isSpecialDay && !data.dayOfWeek) {
      throw new BadRequestException(
        'Normal gün için haftanın günü belirtilmelidir',
      );
    }
  }

  /**
   * Çakışma kontrolü yapar
   * @param data - Kontrol edilecek veri
   * @param excludeId - Güncelleme sırasında hariç tutulacak ID
   */
  private async checkForConflicts(
    data: Partial<CreateWorkingHoursDto>,
    excludeId?: number,
  ): Promise<void> {
    const where: Prisma.WorkingHoursWhereInput = {
      staffId: data.staffId || null,
    };

    if (excludeId) {
      where.id = { not: excludeId };
    }

    if (data.isSpecialDay && data.specificDate) {
      // Özel gün çakışma kontrolü
      const date = new Date(data.specificDate);
      where.specificDate = {
        gte: startOfDay(date),
        lte: endOfDay(date),
      };
    } else if (data.dayOfWeek) {
      // Normal gün çakışma kontrolü
      where.dayOfWeek = data.dayOfWeek;
      where.isSpecialDay = false;
    }

    const existingHours = await this.prisma.workingHours.findMany({ where });

    if (existingHours.length > 0 && data.startTime && data.endTime) {
      // Saat çakışması kontrolü
      const newStart = parse(data.startTime, 'HH:mm', new Date());
      const newEnd = parse(data.endTime, 'HH:mm', new Date());

      for (const existing of existingHours) {
        const existingStart = parse(existing.startTime, 'HH:mm', new Date());
        const existingEnd = parse(existing.endTime, 'HH:mm', new Date());

        // Çakışma kontrolü
        if (
          (isBefore(newStart, existingEnd) && isAfter(newEnd, existingStart)) ||
          (isBefore(existingStart, newEnd) && isAfter(existingEnd, newStart))
        ) {
          throw new ConflictException(
            `Bu zaman aralığında zaten bir çalışma saati tanımlanmış: ${existing.startTime}-${existing.endTime}`,
          );
        }
      }
    }
  }

  /**
   * Çalışan varlık kontrolü
   * @param staffId - Çalışan ID'si
   */
  private async validateStaffExists(staffId: number): Promise<void> {
    const staff = await this.prisma.staff.findUnique({
      where: { id: staffId },
    });

    if (!staff) {
      throw new NotFoundException(`ID ${staffId} ile çalışan bulunamadı`);
    }

    if (!staff.isActive) {
      throw new BadRequestException(
        'Pasif çalışan için çalışma saati tanımlanamaz',
      );
    }
  }

  /**
   * Date nesnesinden DayOfWeek enum değeri döndürür
   * @param date - Tarih
   * @returns DayOfWeek - Haftanın günü
   */
  private getDayOfWeekFromDate(date: Date): DayOfWeek {
    const dayMap = {
      0: DayOfWeek.SUNDAY,
      1: DayOfWeek.MONDAY,
      2: DayOfWeek.TUESDAY,
      3: DayOfWeek.WEDNESDAY,
      4: DayOfWeek.THURSDAY,
      5: DayOfWeek.FRIDAY,
      6: DayOfWeek.SATURDAY,
    };

    const dayIndex = date.getDay();
    const dayOfWeek = dayMap[dayIndex as keyof typeof dayMap];

    if (!dayOfWeek) {
      throw new Error(`Invalid day index: ${dayIndex}`);
    }

    return dayOfWeek;
  }
}
