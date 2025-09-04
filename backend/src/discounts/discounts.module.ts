import { Module } from '@nestjs/common';
import { DiscountsService } from './discounts.service';
import { DiscountsController } from './discounts.controller';
import { PrismaModule } from '../prisma/prisma.module';

/**
 * İndirim yönetimi modülü
 * İndirim CRUD işlemleri, doğrulama ve uygulama işlevlerini sağlar
 */
@Module({
  imports: [PrismaModule],
  controllers: [DiscountsController],
  providers: [DiscountsService],
  exports: [DiscountsService], // Diğer modüllerin kullanabilmesi için export
})
export class DiscountsModule {}
