import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Inject,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { CreateGalleryDto } from './dto/create-gallery.dto';
import { UpdateGalleryDto } from './dto/update-gallery.dto';
import { GalleryQueryDto } from './dto/gallery-query.dto';
import { Gallery, MediaType, Prisma } from '@prisma/client';
import * as path from 'path';
import * as fs from 'fs/promises';
import sharp from 'sharp';

/**
 * Galeri yönetim servisi
 * Medya dosyalarının yüklenmesi, işlenmesi ve yönetimi için
 */
@Injectable()
export class GalleryService {
  private readonly uploadPath = path.join(process.cwd(), 'uploads', 'gallery');
  private readonly allowedImageTypes = [
    'image/jpeg',
    'image/png',
    'image/webp',
  ];
  private readonly allowedVideoTypes = ['video/mp4', 'video/webm', 'video/avi'];
  private readonly maxImageSize = 10 * 1024 * 1024; // 10MB
  private readonly maxVideoSize = 100 * 1024 * 1024; // 100MB

  constructor(
    private readonly prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {
    // Upload dizinini oluştur - hata durumunda log'la ama uygulamayı durdurma
    void this.ensureUploadDirectory().catch((error) => {
      console.error('Upload dizini oluşturulamadı:', error);
    });
  }

  /**
   * Upload dizininin var olduğundan emin olur
   */
  private async ensureUploadDirectory(): Promise<void> {
    try {
      await fs.access(this.uploadPath);
    } catch {
      await fs.mkdir(this.uploadPath, { recursive: true });
    }
  }

  /**
   * Dosya türünü ve boyutunu validate eder
   */
  private validateFile(file: Express.Multer.File, mediaType: MediaType): void {
    const isImage = mediaType === MediaType.IMAGE;
    const allowedTypes = isImage
      ? this.allowedImageTypes
      : this.allowedVideoTypes;
    const maxSize = isImage ? this.maxImageSize : this.maxVideoSize;

    if (!allowedTypes.includes(file.mimetype)) {
      throw new BadRequestException(
        `Desteklenmeyen dosya türü. İzin verilen türler: ${allowedTypes.join(', ')}`,
      );
    }

    if (file.size > maxSize) {
      throw new BadRequestException(
        `Dosya boyutu çok büyük. Maksimum boyut: ${maxSize / (1024 * 1024)}MB`,
      );
    }
  }

  /**
   * Resim dosyasını optimize eder
   */
  private async optimizeImage(
    inputPath: string,
    outputPath: string,
  ): Promise<void> {
    await sharp(inputPath)
      .resize(1920, 1080, {
        fit: 'inside',
        withoutEnlargement: true,
      })
      .jpeg({ quality: 85, progressive: true })
      .toFile(outputPath);
  }

  /**
   * Dosyayı disk'e kaydeder ve optimize eder
   */
  private async saveFile(
    file: Express.Multer.File,
    mediaType: MediaType,
  ): Promise<string> {
    const timestamp = Date.now();
    const extension = path.extname(file.originalname);
    const filename = `${timestamp}-${Math.random().toString(36).substring(2)}${extension}`;
    const filePath = path.join(this.uploadPath, filename);

    // Dosyayı geçici olarak kaydet
    await fs.writeFile(filePath, file.buffer);

    // Resim ise optimize et
    if (mediaType === MediaType.IMAGE) {
      const optimizedPath = path.join(
        this.uploadPath,
        `optimized-${filename.replace(extension, '.jpg')}`,
      );
      await this.optimizeImage(filePath, optimizedPath);

      // Orijinal dosyayı sil, optimize edilmiş dosyayı kullan
      await fs.unlink(filePath);
      return `gallery/optimized-${filename.replace(extension, '.jpg')}`;
    }

    return `gallery/${filename}`;
  }

  /**
   * Yeni galeri öğesi oluşturur
   */
  async create(
    createGalleryDto: CreateGalleryDto,
    file: Express.Multer.File,
  ): Promise<Gallery> {
    // Dosya validasyonu
    this.validateFile(file, createGalleryDto.mediaType);

    // Dosyayı kaydet ve optimize et
    const mediaUrl = await this.saveFile(file, createGalleryDto.mediaType);

    // Veritabanına kaydet
    const gallery = await this.prisma.gallery.create({
      data: {
        ...createGalleryDto,
        mediaUrl,
      },
    });

    // Cache'i temizle
    await this.invalidateCache();

    return gallery;
  }

  /**
   * Tüm galeri öğelerini listeler (filtreleme ve sayfalama ile)
   */
  async findAll(query: GalleryQueryDto): Promise<{
    items: Gallery[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const { mediaType, isActive, page = 1, limit = 10, search } = query;

    // Cache key oluştur
    const cacheKey = `gallery:list:${JSON.stringify(query)}`;
    const cached = await this.cacheManager.get(cacheKey);
    if (cached) {
      return cached as any;
    }

    // Where koşullarını oluştur
    const where: Prisma.GalleryWhereInput = {};

    if (mediaType) {
      where.mediaType = mediaType;
    }

    if (isActive !== undefined) {
      where.isActive = isActive;
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    // Toplam sayıyı al
    const total = await this.prisma.gallery.count({ where });

    // Sayfalama hesapla
    const skip = (page - 1) * limit;
    const totalPages = Math.ceil(total / limit);

    // Verileri getir
    const items = await this.prisma.gallery.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
    });

    const result = {
      items,
      total,
      page,
      limit,
      totalPages,
    };

    // Cache'e kaydet (5 dakika)
    await this.cacheManager.set(cacheKey, result, 300);

    return result;
  }

  /**
   * Belirli bir galeri öğesini getirir
   */
  async findOne(id: number): Promise<Gallery> {
    const cacheKey = `gallery:${id}`;
    let gallery = await this.cacheManager.get<Gallery>(cacheKey);

    if (!gallery) {
      const foundGallery = await this.prisma.gallery.findUnique({
        where: { id },
      });

      if (!foundGallery) {
        throw new NotFoundException(`ID ${id} ile galeri öğesi bulunamadı`);
      }

      gallery = foundGallery;
      // Cache'e kaydet (10 dakika)
      await this.cacheManager.set(cacheKey, gallery, 600);
    }

    return gallery;
  }

  /**
   * Galeri öğesini günceller
   */
  async update(
    id: number,
    updateGalleryDto: UpdateGalleryDto,
    file?: Express.Multer.File,
  ): Promise<Gallery> {
    // Mevcut öğeyi kontrol et
    const existingGallery = await this.findOne(id);

    let mediaUrl = existingGallery.mediaUrl;

    // Yeni dosya yüklendiyse
    if (file) {
      // Dosya validasyonu
      const mediaType = updateGalleryDto.mediaType || existingGallery.mediaType;
      this.validateFile(file, mediaType);

      // Eski dosyayı sil
      await this.deleteFile(existingGallery.mediaUrl);

      // Yeni dosyayı kaydet
      mediaUrl = await this.saveFile(file, mediaType);
    }

    // Veritabanını güncelle
    const updatedGallery = await this.prisma.gallery.update({
      where: { id },
      data: {
        ...updateGalleryDto,
        mediaUrl,
      },
    });

    // Cache'i temizle
    await this.invalidateCache();
    await this.cacheManager.del(`gallery:${id}`);

    return updatedGallery;
  }

  /**
   * Galeri öğesini siler
   */
  async remove(id: number): Promise<void> {
    // Mevcut öğeyi kontrol et
    const existingGallery = await this.findOne(id);

    // Dosyayı sil
    await this.deleteFile(existingGallery.mediaUrl);

    // Veritabanından sil
    await this.prisma.gallery.delete({
      where: { id },
    });

    // Cache'i temizle
    await this.invalidateCache();
    await this.cacheManager.del(`gallery:${id}`);
  }

  /**
   * Medya türüne göre galeri öğelerini getirir
   */
  async findByMediaType(mediaType: MediaType): Promise<Gallery[]> {
    const cacheKey = `gallery:type:${mediaType}`;
    let galleries = await this.cacheManager.get<Gallery[]>(cacheKey);

    if (!galleries) {
      galleries = await this.prisma.gallery.findMany({
        where: {
          mediaType,
          isActive: true,
        },
        orderBy: { createdAt: 'desc' },
      });

      // Cache'e kaydet (5 dakika)
      await this.cacheManager.set(cacheKey, galleries, 300);
    }

    return galleries;
  }

  /**
   * Dosyayı disk'ten siler
   */
  private async deleteFile(mediaUrl: string): Promise<void> {
    try {
      const filePath = path.join(process.cwd(), 'uploads', mediaUrl);
      await fs.unlink(filePath);
    } catch (error) {
      // Dosya bulunamazsa hata verme (zaten silinmiş olabilir)
      console.warn(`Dosya silinemedi: ${mediaUrl}`, error);
    }
  }

  /**
   * Cache'i temizler
   */
  private async invalidateCache(): Promise<void> {
    // Galeri listesi cache'lerini temizle
    // Cache store'dan key'leri almaya çalış, hata verirse devam et
    try {
      // Cache manager'ın store property'si olmayabilir, manuel key'leri temizle
      const cacheKeys = [
        'gallery:list:',
        'gallery:type:IMAGE',
        'gallery:type:VIDEO',
      ];

      for (const keyPrefix of cacheKeys) {
        await this.cacheManager.del(keyPrefix);
      }
    } catch (error) {
      // Cache temizleme hatası - log'la ama devam et
      console.warn('Cache invalidation error:', error);
    }

    // Medya türü cache'lerini temizle
    await this.cacheManager.del('gallery:type:IMAGE');
    await this.cacheManager.del('gallery:type:VIDEO');
  }
}
