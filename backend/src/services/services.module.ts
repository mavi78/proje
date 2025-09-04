import { Module } from '@nestjs/common';
import { ServicesController } from './services.controller';
import { ServicesService } from './services.service';
import { ServiceCategoryController } from './service-category.controller';
import { ServiceCategoryService } from './service-category.service';
import { PrismaModule } from '../prisma/prisma.module';
import { CacheModule } from '../cache/cache.module';

/**
 * Services modülü - hizmet ve kategori yönetimi
 * Bu modül salon tarafından sunulan hizmetleri ve kategorilerini yönetir
 */
@Module({
  imports: [PrismaModule, CacheModule],
  controllers: [ServicesController, ServiceCategoryController],
  providers: [ServicesService, ServiceCategoryService],
  exports: [ServicesService, ServiceCategoryService],
})
export class ServicesModule {}
