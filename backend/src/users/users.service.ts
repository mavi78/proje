import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { User, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';

/**
 * Users Service - Kullanıcı işlemlerini yönetir
 * Kullanıcı CRUD operasyonları ve kullanıcı doğrulama işlemleri
 */
@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  /**
   * Email adresine göre kullanıcı bulur
   * @param email - Kullanıcının email adresi
   * @returns Promise<User | null> - Bulunan kullanıcı veya null
   */
  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { email },
      include: {
        staff: true, // Çalışan bilgilerini de getir
      },
    });
  }

  /**
   * ID'ye göre kullanıcı bulur
   * @param id - Kullanıcının ID'si
   * @returns Promise<User | null> - Bulunan kullanıcı veya null
   */
  async findById(id: number): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { id },
      include: {
        staff: true,
      },
    });
  }

  /**
   * Yeni kullanıcı oluşturur
   * @param userData - Kullanıcı verileri
   * @returns Promise<User> - Oluşturulan kullanıcı
   */
  async create(userData: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone?: string;
    role?: UserRole;
  }): Promise<User> {
    // Şifreyi hash'le (12 rounds - güvenlik için optimize edilmiş)
    const hashedPassword = await bcrypt.hash(userData.password, 12);

    return this.prisma.user.create({
      data: {
        ...userData,
        password: hashedPassword,
        role: userData.role || UserRole.CUSTOMER,
      },
    });
  }

  /**
   * Kullanıcı şifresini doğrular
   * @param plainPassword - Düz metin şifre
   * @param hashedPassword - Hash'lenmiş şifre
   * @returns Promise<boolean> - Şifre doğru mu?
   */
  async validatePassword(
    plainPassword: string,
    hashedPassword: string,
  ): Promise<boolean> {
    return bcrypt.compare(plainPassword, hashedPassword);
  }

  /**
   * Kullanıcı bilgilerini günceller
   * @param id - Kullanıcı ID'si
   * @param updateData - Güncellenecek veriler
   * @returns Promise<User> - Güncellenmiş kullanıcı
   */
  async update(id: number, updateData: Partial<User>): Promise<User> {
    // Eğer şifre güncelleniyor ise hash'le (12 rounds - güvenlik için optimize edilmiş)
    if (updateData.password) {
      updateData.password = await bcrypt.hash(updateData.password, 12);
    }

    return this.prisma.user.update({
      where: { id },
      data: updateData,
    });
  }

  /**
   * Tüm kullanıcıları listeler (admin için)
   * @param role - Filtrelemek için rol (opsiyonel)
   * @returns Promise<User[]> - Kullanıcı listesi
   */
  async findAll(role?: UserRole): Promise<User[]> {
    return this.prisma.user.findMany({
      where: role ? { role } : undefined,
      include: {
        staff: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  /**
   * Kullanıcıyı siler
   * @param id - Kullanıcı ID'si
   * @returns Promise<User> - Silinen kullanıcı
   */
  async delete(id: number): Promise<User> {
    return this.prisma.user.delete({
      where: { id },
    });
  }
}
