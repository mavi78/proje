import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseInterceptors,
} from '@nestjs/common';
import {
  CacheInterceptor,
  CacheInvalidationInterceptor,
  CacheKey,
  CacheTTL,
  CacheInvalidate,
  Cache,
  CACHE_KEYS,
  CACHE_TTL,
  CACHE_INVALIDATION_PATTERNS,
} from '../index';
import { CacheService } from '../cache.service';

/**
 * Cache kullanım örnekleri
 * Bu dosya cache infrastructure'ın nasıl kullanılacağını gösterir
 */

// Örnek 1: Basit cache interceptor kullanımı
@Controller('users')
@UseInterceptors(CacheInterceptor)
export class UsersController {
  constructor(private cacheService: CacheService) {}

  // Otomatik cache - GET istekleri için default 5 dakika cache
  @Get()
  getAllUsers() {
    // Bu method otomatik olarak cache'lenir
    return [
      { id: 1, name: 'John' },
      { id: 2, name: 'Jane' },
    ];
  }

  // Custom cache key ile
  @Get('active')
  @CacheKey(CACHE_KEYS.USER.ALL)
  @CacheTTL(CACHE_TTL.LONG) // 30 dakika
  getActiveUsers() {
    return [{ id: 1, name: 'John', active: true }];
  }

  // Cache invalidation ile
  @Post()
  @UseInterceptors(CacheInvalidationInterceptor)
  @CacheInvalidate([
    CACHE_KEYS.USER.ALL,
    'users:*', // Pattern-based invalidation
  ])
  createUser(@Body() userData: any) {
    // User oluşturulduktan sonra ilgili cache'ler temizlenir
    return { id: 3, ...userData };
  }
}

// Örnek 2: Composite decorator kullanımı
@Controller('services')
export class ServicesController {
  constructor(private cacheService: CacheService) {}

  @Get()
  @Cache(CACHE_KEYS.SERVICE.ALL_ACTIVE, CACHE_TTL.MEDIUM) // 5 dakika
  getActiveServices() {
    return [{ id: 1, name: 'Haircut', active: true }];
  }

  @Get(':id')
  @UseInterceptors(CacheInterceptor)
  @CacheKey('service-detail') // Dynamic key oluşturulacak
  getServiceById(@Param('id') id: string) {
    return { id: parseInt(id), name: 'Haircut', price: 50 };
  }
}

// Örnek 3: Manual cache operations
@Controller('appointments')
export class AppointmentsController {
  constructor(private cacheService: CacheService) {}

  @Get('available-slots/:serviceId/:date')
  async getAvailableSlots(
    @Param('serviceId') serviceId: string,
    @Param('date') date: string,
  ) {
    const cacheKey = CACHE_KEYS.APPOINTMENT.AVAILABLE_SLOTS(
      parseInt(serviceId),
      date,
    );

    // Manual cache operations
    return await this.cacheService.getOrSet(
      cacheKey,
      async () => {
        // Expensive operation - database query
        console.log('Calculating available slots...');
        return [
          { time: '09:00', available: true },
          { time: '10:00', available: false },
          { time: '11:00', available: true },
        ];
      },
      CACHE_TTL.SHORT, // 1 dakika cache
    );
  }

  @Post()
  async createAppointment(@Body() appointmentData: any) {
    // Appointment oluştur
    const appointment = { id: 1, ...appointmentData };

    // İlgili cache'leri manuel olarak temizle
    const invalidationPatterns =
      CACHE_INVALIDATION_PATTERNS.APPOINTMENT_CREATED(
        appointmentData.userId,
        appointmentData.staffId,
      );

    for (const pattern of invalidationPatterns) {
      await this.cacheService.del(pattern);
    }

    return appointment;
  }

  @Get('stats')
  async getAppointmentStats() {
    const cacheKey = CACHE_KEYS.DASHBOARD.ADMIN_STATS;

    // Cache'den al, yoksa hesapla
    const stats = await this.cacheService.get(cacheKey);
    if (stats) {
      console.log('📊 Stats from cache');
      return stats;
    }

    console.log('📊 Calculating stats...');
    const calculatedStats = {
      total: 150,
      pending: 5,
      confirmed: 120,
      completed: 25,
    };

    // 10 dakika cache'le
    await this.cacheService.set(cacheKey, calculatedStats, CACHE_TTL.MEDIUM);

    return calculatedStats;
  }
}

// Örnek 4: Advanced cache patterns
export class AdvancedCacheExamples {
  constructor(private cacheService: CacheService) {}

  /**
   * Cache-aside pattern örneği
   */
  async getUserProfile(userId: number) {
    const cacheKey = CACHE_KEYS.USER.PROFILE(userId);

    // 1. Cache'den kontrol et
    let profile = await this.cacheService.get(cacheKey);

    if (!profile) {
      // 2. Cache miss - database'den al
      profile = this.fetchUserProfileFromDB(userId);

      // 3. Cache'e kaydet
      await this.cacheService.set(cacheKey, profile, CACHE_TTL.LONG);
    }

    return profile;
  }

  /**
   * Write-through pattern örneği
   */
  async updateUserProfile(userId: number, profileData: any) {
    // 1. Database'i güncelle
    const updatedProfile = await this.updateUserProfileInDB(
      userId,
      profileData,
    );

    // 2. Cache'i de güncelle
    const cacheKey = CACHE_KEYS.USER.PROFILE(userId);
    await this.cacheService.set(cacheKey, updatedProfile, CACHE_TTL.LONG);

    return updatedProfile;
  }

  /**
   * Cache warming örneği
   */
  async warmupCache() {
    console.log('🔥 Warming up cache...');

    // Sık kullanılan verileri önceden cache'le
    const activeServices = this.fetchActiveServicesFromDB();
    await this.cacheService.set(
      CACHE_KEYS.SERVICE.ALL_ACTIVE,
      activeServices,
      CACHE_TTL.LONG,
    );

    const todayAppointments = this.fetchTodayAppointmentsFromDB();
    await this.cacheService.set(
      CACHE_KEYS.APPOINTMENT.TODAY,
      todayAppointments,
      CACHE_TTL.MEDIUM,
    );

    console.log('✅ Cache warmed up successfully');
  }

  /**
   * Batch cache operations örneği
   */
  async batchCacheOperations() {
    const operations = [
      this.cacheService.set('key1', 'value1', CACHE_TTL.SHORT),
      this.cacheService.set('key2', 'value2', CACHE_TTL.SHORT),
      this.cacheService.set('key3', 'value3', CACHE_TTL.SHORT),
    ];

    // Paralel cache operations
    await Promise.all(operations);
    console.log('✅ Batch cache operations completed');
  }

  // Mock database methods
  private fetchUserProfileFromDB(userId: number) {
    return { id: userId, name: 'John Doe', email: 'john@example.com' };
  }

  private updateUserProfileInDB(userId: number, data: any) {
    return { id: userId, ...data, updatedAt: new Date() };
  }

  private fetchActiveServicesFromDB() {
    return [{ id: 1, name: 'Haircut', active: true }];
  }

  private fetchTodayAppointmentsFromDB() {
    return [{ id: 1, date: new Date(), status: 'confirmed' }];
  }
}
