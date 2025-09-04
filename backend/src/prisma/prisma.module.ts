import { Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

/**
 * Prisma Module - Veritabanı bağlantısı ve ORM işlemleri
 * PrismaService'i diğer modüller tarafından kullanılabilir hale getirir
 * Cache desteği global CacheModule tarafından sağlanır
 */
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
