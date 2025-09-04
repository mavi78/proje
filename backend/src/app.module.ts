import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { PrismaService } from './prisma/prisma.service';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { CacheModule } from './cache/cache.module';
import { StaffModule } from './staff/staff.module';
import { WorkingHoursModule } from './working-hours/working-hours.module';
import { ServicesModule } from './services/services.module';
import { AppointmentsModule } from './appointments/appointments.module';
// import { DiscountsModule } from './discounts/discounts.module';
// import { PaymentsModule } from './payments/payments.module';
import { CustomerNotesModule } from './customer-notes/customer-notes.module';
import { DiscountsModule } from './discounts/discounts.module';
import { PaymentsModule } from './payments/payments.module';
import { GalleryModule } from './gallery/gallery.module';
import { ReviewsModule } from './reviews/reviews.module';
import { NotificationsModule } from './notifications/notifications.module';
import { MonitoringModule } from './monitoring/monitoring.module';
import { StaticFilesMiddleware } from './gallery/middleware/static-files.middleware';
import { CsrfMiddleware } from './common/middleware/csrf.middleware';

@Module({
  imports: [
    // Environment variables configuration
    ConfigModule.forRoot({
      isGlobal: true, // ConfigService'i tüm modüllerde kullanılabilir yap
      envFilePath: '.env',
    }),
    // Event emitter configuration
    EventEmitterModule.forRoot({
      wildcard: false,
      delimiter: '.',
      newListener: false,
      removeListener: false,
      maxListeners: 10,
      verboseMemoryLeak: false,
      ignoreErrors: false,
    }),
    // Rate limiting configuration
    ThrottlerModule.forRoot([
      {
        name: 'short',
        ttl: 1000, // 1 saniye
        limit: 3, // 1 saniyede maksimum 3 istek
      },
      {
        name: 'medium',
        ttl: 10000, // 10 saniye
        limit: 20, // 10 saniyede maksimum 20 istek
      },
      {
        name: 'long',
        ttl: 60000, // 1 dakika
        limit: 100, // 1 dakikada maksimum 100 istek
      },
    ]),
    AuthModule,
    UsersModule,
    CacheModule,
    StaffModule,
    WorkingHoursModule,
    ServicesModule,
    AppointmentsModule,
    // DiscountsModule,
    // PaymentsModule,
    CustomerNotesModule,
    DiscountsModule,
    PaymentsModule,
    GalleryModule,
    ReviewsModule,
    NotificationsModule,
    MonitoringModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    PrismaService,
    // Global JWT guard - tüm endpoint'ler için varsayılan olarak aktif
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    // Global rate limiting guard
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Static files middleware
    consumer.apply(StaticFilesMiddleware).forRoutes('/uploads/gallery/*');

    // CSRF protection middleware - tüm route'lar için aktif
    consumer.apply(CsrfMiddleware).forRoutes('*');
  }
}
