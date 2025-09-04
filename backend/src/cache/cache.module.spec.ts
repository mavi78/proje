import { Test, TestingModule } from '@nestjs/testing';
import { ConfigModule } from '@nestjs/config';
import { CacheModule } from './cache.module';
import { CacheService } from './cache.service';
import { CacheInvalidationService } from './cache-invalidation.service';
import { CacheInterceptor } from './interceptors/cache.interceptor';

/**
 * Cache Module Test Suite
 * Cache module'ünün doğru yapılandırıldığını test eder
 */
describe('CacheModule', () => {
  let module: TestingModule;
  let cacheService: CacheService;
  let cacheInvalidationService: CacheInvalidationService;
  let cacheInterceptor: CacheInterceptor;

  beforeEach(async () => {
    module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          envFilePath: '.env.test',
        }),
        CacheModule,
      ],
    }).compile();

    cacheService = module.get<CacheService>(CacheService);
    cacheInvalidationService = module.get<CacheInvalidationService>(
      CacheInvalidationService,
    );
    cacheInterceptor = module.get<CacheInterceptor>(CacheInterceptor);
  });

  afterEach(async () => {
    await module.close();
  });

  /**
   * Module'ün doğru tanımlandığını test eder
   */
  it('should be defined', () => {
    expect(module).toBeDefined();
  });

  /**
   * Cache service'inin doğru inject edildiğini test eder
   */
  it('should provide CacheService', () => {
    expect(cacheService).toBeDefined();
    expect(cacheService).toBeInstanceOf(CacheService);
  });

  /**
   * Cache invalidation service'inin doğru inject edildiğini test eder
   */
  it('should provide CacheInvalidationService', () => {
    expect(cacheInvalidationService).toBeDefined();
    expect(cacheInvalidationService).toBeInstanceOf(CacheInvalidationService);
  });

  /**
   * Cache interceptor'ının doğru inject edildiğini test eder
   */
  it('should provide CacheInterceptor', () => {
    expect(cacheInterceptor).toBeDefined();
    expect(cacheInterceptor).toBeInstanceOf(CacheInterceptor);
  });

  /**
   * Cache service'inin temel işlevlerini test eder
   */
  describe('CacheService functionality', () => {
    it('should generate cache keys correctly', () => {
      const userKey = cacheService.generateUserKey(1, 'profile');
      expect(userKey).toBe('user:1:profile');

      const appointmentKey = cacheService.generateAppointmentKey(123);
      expect(appointmentKey).toBe('appointment:123');

      const serviceKey = cacheService.generateServiceKey('haircut');
      expect(serviceKey).toBe('service:haircut');

      const slotsKey = cacheService.generateSlotsKey('2024-01-15', 1, 2);
      expect(slotsKey).toBe('slots:2024-01-15:1:2');
    });

    it('should generate slots key without staff ID', () => {
      const slotsKey = cacheService.generateSlotsKey('2024-01-15', 1);
      expect(slotsKey).toBe('slots:2024-01-15:1');
    });
  });
});
