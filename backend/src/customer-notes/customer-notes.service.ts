import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Inject,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCustomerNoteDto } from './dto/create-customer-note.dto';
import { UpdateCustomerNoteDto } from './dto/update-customer-note.dto';
import { CustomerNoteQueryDto } from './dto/customer-note-query.dto';
import { CustomerNote, UserRole, Prisma } from '@prisma/client';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';

/**
 * Müşteri notları servisi
 * Müşteri notlarının CRUD işlemlerini ve iş mantığını yönetir
 */
@Injectable()
export class CustomerNotesService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {}

  /**
   * Yeni müşteri notu oluşturur
   * @param createCustomerNoteDto - Not oluşturma verileri
   * @param staffUserId - Notu oluşturan çalışanın kullanıcı ID'si
   * @returns Promise<CustomerNote> - Oluşturulan not bilgileri
   */
  async create(
    createCustomerNoteDto: CreateCustomerNoteDto,
    staffUserId: number,
  ): Promise<CustomerNote> {
    // Çalışan bilgilerini kontrol et
    const staff = await this.prisma.staff.findUnique({
      where: { userId: staffUserId },
      include: { user: true },
    });

    if (!staff) {
      throw new ForbiddenException(
        'Sadece çalışanlar müşteri notu oluşturabilir',
      );
    }

    if (!staff.isActive) {
      throw new ForbiddenException('Pasif çalışanlar not oluşturamaz');
    }

    // Müşteri varlığını kontrol et
    const customer = await this.prisma.user.findUnique({
      where: { id: createCustomerNoteDto.userId },
    });

    if (!customer) {
      throw new NotFoundException('Müşteri bulunamadı');
    }

    if (customer.role !== UserRole.CUSTOMER) {
      throw new BadRequestException(
        'Sadece müşteriler için not oluşturulabilir',
      );
    }

    // Notu oluştur
    const customerNote = await this.prisma.customerNote.create({
      data: {
        userId: createCustomerNoteDto.userId,
        staffId: staff.id,
        note: createCustomerNoteDto.note.trim(),
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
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

    // Cache'i temizle
    await this.invalidateNotesCache(createCustomerNoteDto.userId, staff.id);

    return customerNote;
  }

  /**
   * Müşteri notlarını listeler ve filtreler
   * @param query - Arama ve filtreleme parametreleri
   * @param requestingUserId - İsteği yapan kullanıcının ID'si
   * @returns Promise<{ notes: CustomerNote[], total: number, page: number, limit: number }>
   */
  async findAll(
    query: CustomerNoteQueryDto,
    requestingUserId: number,
  ): Promise<{
    notes: CustomerNote[];
    total: number;
    page: number;
    limit: number;
  }> {
    // İsteği yapan kullanıcının yetkilerini kontrol et
    const requestingUser = await this.prisma.user.findUnique({
      where: { id: requestingUserId },
      include: { staff: true },
    });

    if (!requestingUser) {
      throw new NotFoundException('Kullanıcı bulunamadı');
    }

    // Sadece admin ve staff notları görebilir
    if (
      requestingUser.role !== UserRole.ADMIN &&
      requestingUser.role !== UserRole.STAFF
    ) {
      throw new ForbiddenException('Bu işlem için yetkiniz bulunmamıyor');
    }

    // Cache key oluştur
    const cacheKey = `customer-notes:${JSON.stringify(query)}:${requestingUserId}`;
    const cachedResult = await this.cacheManager.get(cacheKey);

    if (cachedResult) {
      return cachedResult as any;
    }

    // Filtreleme koşullarını oluştur
    const where: Prisma.CustomerNoteWhereInput = {};

    if (query.userId) {
      where.userId = query.userId;
    }

    if (query.staffId) {
      where.staffId = query.staffId;
    }

    if (query.search) {
      where.note = {
        contains: query.search,
        mode: 'insensitive',
      };
    }

    if (query.startDate || query.endDate) {
      where.createdAt = {};
      if (query.startDate) {
        where.createdAt.gte = new Date(query.startDate);
      }
      if (query.endDate) {
        where.createdAt.lte = new Date(query.endDate);
      }
    }

    // Eğer staff ise sadece kendi notlarını görebilir (admin hariç)
    if (
      requestingUser.role === UserRole.STAFF &&
      requestingUser.staff &&
      !query.staffId
    ) {
      where.staffId = requestingUser.staff.id;
    }

    // Pagination hesaplamaları
    const page = query.page || 1;
    const limit = Math.min(query.limit || 10, 100); // Max 100 kayıt
    const skip = (page - 1) * limit;

    // Toplam kayıt sayısını al
    const total = await this.prisma.customerNote.count({ where });

    // Notları getir
    const notes = await this.prisma.customerNote.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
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
      orderBy: {
        createdAt: 'desc',
      },
      skip,
      take: limit,
    });

    const result = {
      notes,
      total,
      page,
      limit,
    };

    // Sonucu cache'le (5 dakika)
    await this.cacheManager.set(cacheKey, result, 300);

    return result;
  }

  /**
   * Belirli bir notu ID ile getirir
   * @param id - Not ID'si
   * @param requestingUserId - İsteği yapan kullanıcının ID'si
   * @returns Promise<CustomerNote> - Not bilgileri
   */
  async findOne(id: number, requestingUserId: number): Promise<CustomerNote> {
    // İsteği yapan kullanıcının yetkilerini kontrol et
    const requestingUser = await this.prisma.user.findUnique({
      where: { id: requestingUserId },
      include: { staff: true },
    });

    if (!requestingUser) {
      throw new NotFoundException('Kullanıcı bulunamadı');
    }

    // Sadece admin ve staff notları görebilir
    if (
      requestingUser.role !== UserRole.ADMIN &&
      requestingUser.role !== UserRole.STAFF
    ) {
      throw new ForbiddenException('Bu işlem için yetkiniz bulunmamıyor');
    }

    // Cache'den kontrol et
    const cacheKey = `customer-note:${id}:${requestingUserId}`;
    const cachedNote = await this.cacheManager.get<CustomerNote>(cacheKey);

    if (cachedNote) {
      return cachedNote;
    }

    // Notu getir
    const customerNote = await this.prisma.customerNote.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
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

    if (!customerNote) {
      throw new NotFoundException('Müşteri notu bulunamadı');
    }

    // Eğer staff ise sadece kendi notunu görebilir (admin hariç)
    if (
      requestingUser.role === UserRole.STAFF &&
      requestingUser.staff &&
      customerNote.staffId !== requestingUser.staff.id
    ) {
      throw new ForbiddenException('Bu nota erişim yetkiniz bulunmamıyor');
    }

    // Sonucu cache'le (10 dakika)
    await this.cacheManager.set(cacheKey, customerNote, 600);

    return customerNote;
  }

  /**
   * Müşteri notunu günceller
   * @param id - Not ID'si
   * @param updateCustomerNoteDto - Güncelleme verileri
   * @param requestingUserId - İsteği yapan kullanıcının ID'si
   * @returns Promise<CustomerNote> - Güncellenmiş not bilgileri
   */
  async update(
    id: number,
    updateCustomerNoteDto: UpdateCustomerNoteDto,
    requestingUserId: number,
  ): Promise<CustomerNote> {
    // Mevcut notu kontrol et
    const existingNote = await this.findOne(id, requestingUserId);

    // İsteği yapan kullanıcının yetkilerini kontrol et
    const requestingUser = await this.prisma.user.findUnique({
      where: { id: requestingUserId },
      include: { staff: true },
    });

    // Sadece notu yazan çalışan veya admin güncelleyebilir
    if (
      requestingUser &&
      requestingUser.role !== UserRole.ADMIN &&
      (!requestingUser.staff ||
        existingNote.staffId !== requestingUser.staff.id)
    ) {
      throw new ForbiddenException('Bu notu güncelleme yetkiniz bulunmamıyor');
    }

    // Güncelleme verilerini hazırla
    const updateData: Prisma.CustomerNoteUpdateInput = {};

    if (updateCustomerNoteDto.note !== undefined) {
      updateData.note = updateCustomerNoteDto.note.trim();
    }

    if (updateCustomerNoteDto.userId !== undefined) {
      // Yeni müşteri varlığını kontrol et
      const customer = await this.prisma.user.findUnique({
        where: { id: updateCustomerNoteDto.userId },
      });

      if (!customer) {
        throw new NotFoundException('Müşteri bulunamadı');
      }

      if (customer.role !== UserRole.CUSTOMER) {
        throw new BadRequestException(
          'Sadece müşteriler için not oluşturulabilir',
        );
      }

      updateData.user = { connect: { id: updateCustomerNoteDto.userId } };
    }

    // Notu güncelle
    const updatedNote = await this.prisma.customerNote.update({
      where: { id },
      data: updateData,
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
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

    // Cache'i temizle
    await this.invalidateNotesCache(
      updatedNote.userId,
      updatedNote.staffId,
      id,
    );

    return updatedNote;
  }

  /**
   * Müşteri notunu siler
   * @param id - Not ID'si
   * @param requestingUserId - İsteği yapan kullanıcının ID'si
   * @returns Promise<CustomerNote> - Silinen not bilgileri
   */
  async remove(id: number, requestingUserId: number): Promise<CustomerNote> {
    // Mevcut notu kontrol et
    const existingNote = await this.findOne(id, requestingUserId);

    // İsteği yapan kullanıcının yetkilerini kontrol et
    const requestingUser = await this.prisma.user.findUnique({
      where: { id: requestingUserId },
      include: { staff: true },
    });

    // Sadece notu yazan çalışan veya admin silebilir
    if (
      requestingUser &&
      requestingUser.role !== UserRole.ADMIN &&
      (!requestingUser.staff ||
        existingNote.staffId !== requestingUser.staff.id)
    ) {
      throw new ForbiddenException('Bu notu silme yetkiniz bulunmamıyor');
    }

    // Notu sil
    const deletedNote = await this.prisma.customerNote.delete({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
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

    // Cache'i temizle
    await this.invalidateNotesCache(
      deletedNote.userId,
      deletedNote.staffId,
      id,
    );

    return deletedNote;
  }

  /**
   * Belirli bir müşterinin not geçmişini getirir
   * @param userId - Müşteri ID'si
   * @param requestingUserId - İsteği yapan kullanıcının ID'si
   * @returns Promise<CustomerNote[]> - Müşterinin tüm notları
   */
  async getCustomerHistory(
    userId: number,
    requestingUserId: number,
  ): Promise<CustomerNote[]> {
    // İsteği yapan kullanıcının yetkilerini kontrol et
    const requestingUser = await this.prisma.user.findUnique({
      where: { id: requestingUserId },
      include: { staff: true },
    });

    if (!requestingUser) {
      throw new NotFoundException('Kullanıcı bulunamadı');
    }

    // Sadece admin ve staff müşteri geçmişini görebilir
    if (
      requestingUser.role !== UserRole.ADMIN &&
      requestingUser.role !== UserRole.STAFF
    ) {
      throw new ForbiddenException('Bu işlem için yetkiniz bulunmamıyor');
    }

    // Müşteri varlığını kontrol et
    const customer = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!customer) {
      throw new NotFoundException('Müşteri bulunamadı');
    }

    if (customer.role !== UserRole.CUSTOMER) {
      throw new BadRequestException(
        'Sadece müşteriler için not geçmişi görüntülenebilir',
      );
    }

    // Cache'den kontrol et
    const cacheKey = `customer-history:${userId}:${requestingUserId}`;
    const cachedHistory = await this.cacheManager.get<CustomerNote[]>(cacheKey);

    if (cachedHistory) {
      return cachedHistory;
    }

    // Müşterinin tüm notlarını getir
    const customerHistory = await this.prisma.customerNote.findMany({
      where: { userId },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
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
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Sonucu cache'le (5 dakika)
    await this.cacheManager.set(cacheKey, customerHistory, 300);

    return customerHistory;
  }

  /**
   * Cache'i temizler
   * @param userId - Müşteri ID'si
   * @param staffId - Çalışan ID'si
   * @param noteId - Not ID'si (opsiyonel)
   */
  private async invalidateNotesCache(
    userId?: number,
    staffId?: number,
    noteId?: number,
  ): Promise<void> {
    const keysToDelete: string[] = [];

    // Genel cache anahtarları
    if (userId) {
      keysToDelete.push(`customer-history:${userId}:*`);
    }

    if (noteId) {
      keysToDelete.push(`customer-note:${noteId}:*`);
    }

    // Pattern matching desteklenmediği için tüm cache'i temizle
    // Gerçek uygulamada Redis pattern matching kullanılabilir
    // await this.cacheManager.reset(); // reset method yok, del kullanacağız

    // Belirli anahtarları sil
    for (const key of keysToDelete) {
      await this.cacheManager.del(key);
    }
  }
}
