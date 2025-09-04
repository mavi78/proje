import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { GalleryService } from './gallery.service';
import { GalleryController } from './gallery.controller';
import { PrismaService } from '../prisma/prisma.service';
import { CacheModule } from '@nestjs/cache-manager';
import * as multer from 'multer';

/**
 * Galeri modülü
 * Medya dosyalarının yönetimi için gerekli servis ve controller'ları içerir
 */
@Module({
  imports: [
    CacheModule.register(),
    MulterModule.register({
      // Multer konfigürasyonu - memory storage kullanıyoruz
      // çünkü dosyaları optimize ettikten sonra disk'e kaydedeceğiz
      storage: multer.memoryStorage(),
      limits: {
        fileSize: 100 * 1024 * 1024, // 100MB maksimum dosya boyutu
      },
    }),
  ],
  controllers: [GalleryController],
  providers: [GalleryService, PrismaService],
  exports: [GalleryService],
})
export class GalleryModule {}
