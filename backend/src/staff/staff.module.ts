import { Module } from '@nestjs/common';
import { CacheModule } from '@nestjs/cache-manager';
import { StaffController } from './staff.controller';
import { StaffService } from './staff.service';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Staff Module - Çalışan yönetimi modülü
 * Çalışan CRUD operasyonları ve çalışan özel işlemleri
 * Cache Manager entegrasyonu ile performans optimizasyonu
 */
@Module({
  imports: [CacheModule.register()],
  controllers: [StaffController],
  providers: [StaffService, PrismaService],
  exports: [StaffService],
})
export class StaffModule {}
