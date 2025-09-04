import { Module } from '@nestjs/common';
import { CustomerNotesService } from './customer-notes.service';
import { CustomerNotesController } from './customer-notes.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { CacheModule } from '../cache/cache.module';

/**
 * Müşteri notları modülü
 * Müşteri notları ile ilgili tüm bileşenleri organize eder
 */
@Module({
  imports: [PrismaModule, CacheModule],
  controllers: [CustomerNotesController],
  providers: [CustomerNotesService],
  exports: [CustomerNotesService],
})
export class CustomerNotesModule {}
