# Cache Infrastructure

Bu modül, beauty salon management sistemi için gelişmiş multi-level caching infrastructure sağlar. Context7 MCP server dokümantasyonuna göre modern NestJS cache-manager kullanarak hem memory hem de Redis tabanlı performans optimizasyonu sunar.

## 🚀 Özellikler

- **Multi-level Caching**: Memory (Level 1) + Redis (Level 2)
- **Otomatik Cache Interceptors**: GET istekleri için otomatik caching
- **Custom Decorators**: @CacheKey, @CacheTTL, @CacheInvalidate
- **Cache Invalidation**: Pattern-based cache temizleme
- **Error Handling**: Graceful fallback ve error recovery
- **Type Safety**: TypeScript ile tam tip güvenliği
- **Performance Monitoring**: Cache hit/miss logging

## 📦 Kurulum

Gerekli paketler zaten `package.json`'da mevcut:

```bash
npm install @nestjs/cache-manager cache-manager @keyv/redis keyv cacheable
```

## ⚙️ Konfigürasyon

### Environment Variables

```bash
# .env dosyasına ekleyin
REDIS_URL=redis://localhost:6379
CACHE_TTL=300000  # 5 dakika (milliseconds)
CACHE_MEMORY_LRU_SIZE=5000  # Memory cache item limit
```

### Module Import

```typescript
import { CacheModule } from './cache/cache.module';

@Module({
  imports: [CacheModule], // Global olarak import edilmiş
})
export class AppModule {}
```

## 🎯 Kullanım Örnekleri

### 1. Otomatik Cache Interceptor

```typescript
@Controller('users')
@UseInterceptors(CacheInterceptor)
export class UsersController {
  // GET istekleri otomatik cache'lenir (5 dakika default)
  @Get()
  async getAllUsers() {
    return await this.userService.findAll();
  }
}
```

### 2. Custom Cache Key ve TTL

```typescript
@Controller('services')
export class ServicesController {
  @Get('active')
  @CacheKey(CACHE_KEYS.SERVICE.ALL_ACTIVE)
  @CacheTTL(CACHE_TTL.LONG) // 30 dakika
  async getActiveServices() {
    return await this.serviceService.findActive();
  }
}
```

### 3. Cache Invalidation

```typescript
@Controller('appointments')
export class AppointmentsController {
  @Post()
  @UseInterceptors(CacheInvalidationInterceptor)
  @CacheInvalidate([
    CACHE_KEYS.APPOINTMENT.TODAY,
    CACHE_KEYS.APPOINTMENT.PENDING,
    'slots:*', // Pattern-based
  ])
  async createAppointment(@Body() data: CreateAppointmentDto) {
    return await this.appointmentService.create(data);
  }
}
```

### 4. Manual Cache Operations

```typescript
@Injectable()
export class AppointmentService {
  constructor(private cacheService: CacheService) {}

  async getAvailableSlots(serviceId: number, date: string) {
    const cacheKey = CACHE_KEYS.APPOINTMENT.AVAILABLE_SLOTS(serviceId, date);

    return await this.cacheService.getOrSet(
      cacheKey,
      async () => {
        // Expensive database operation
        return await this.calculateAvailableSlots(serviceId, date);
      },
      CACHE_TTL.SHORT, // 1 dakika
    );
  }
}
```

### 5. Composite Decorator

```typescript
@Controller('dashboard')
export class DashboardController {
  @Get('stats')
  @Cache(CACHE_KEYS.DASHBOARD.ADMIN_STATS, CACHE_TTL.MEDIUM)
  async getAdminStats() {
    return await this.dashboardService.calculateStats();
  }
}
```

## 🔧 API Referansı

### CacheService

```typescript
// Temel operations
await cacheService.get<T>(key: string): Promise<T | null>
await cacheService.set<T>(key: string, value: T, ttl?: number): Promise<void>
await cacheService.del(key: string): Promise<void>
await cacheService.clear(): Promise<void>
await cacheService.has(key: string): Promise<boolean>

// Advanced operations
await cacheService.getOrSet<T>(key: string, callback: () => Promise<T>, ttl?: number): Promise<T>
```

### Decorators

```typescript
@CacheKey('custom-key')           // Custom cache key
@CacheTTL(60000)                 // Custom TTL (1 dakika)
@CacheInvalidate(['pattern:*'])   // Cache invalidation patterns
@Cache('key', 60000)             // Composite decorator
@NoCache()                       // Cache'leme
```

### Constants

```typescript
// Cache keys
CACHE_KEYS.USER.BY_ID(123);
CACHE_KEYS.SERVICE.ALL_ACTIVE;
CACHE_KEYS.APPOINTMENT.TODAY;

// TTL values
CACHE_TTL.SHORT; // 1 dakika
CACHE_TTL.MEDIUM; // 5 dakika
CACHE_TTL.LONG; // 30 dakika
CACHE_TTL.VERY_LONG; // 1 saat

// Invalidation patterns
CACHE_INVALIDATION_PATTERNS.USER_UPDATED(userId);
CACHE_INVALIDATION_PATTERNS.APPOINTMENT_CREATED(userId, staffId);
```

## 🏗️ Architecture

### Multi-Level Caching

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Application   │───▶│  Memory Cache   │───▶│   Redis Cache   │
│                 │    │   (Level 1)     │    │   (Level 2)     │
│                 │    │   - Fast        │    │   - Persistent  │
│                 │    │   - LRU: 5000   │    │   - Distributed │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### Cache Flow

```
1. Request gelir
2. Memory cache kontrol edilir
3. Hit ise return, miss ise Redis kontrol edilir
4. Hit ise memory'e kopyalanır ve return
5. Miss ise database'den alınır
6. Sonuç hem memory hem Redis'e kaydedilir
```

## 🧪 Testing

```bash
# Cache testlerini çalıştır
npm test -- --testPathPatterns="cache"

# Specific test file
npm test src/cache/cache.service.spec.ts
```

## 📊 Performance Monitoring

Cache performance'ı monitor etmek için:

```typescript
// Cache stats
const stats = await cacheService.getStats();
console.log('Cache statistics:', stats);

// Cache hit/miss logları console'da görünür
// ✅ Cache hit for key: user:123
// ⚠️  Cache miss for key: user:456
// 💾 Cached response for key: services:active with TTL: 300000ms
```

## 🔍 Troubleshooting

### Redis Bağlantı Sorunları

```bash
# Redis durumunu kontrol et
redis-cli ping

# Redis loglarını kontrol et
docker logs redis-container
```

### Cache Miss Sorunları

1. Cache key'lerinin doğru oluşturulduğunu kontrol edin
2. TTL değerlerinin uygun olduğunu kontrol edin
3. Cache invalidation pattern'lerini gözden geçirin

### Memory Leaks

1. `CACHE_MEMORY_LRU_SIZE` değerini ayarlayın
2. TTL değerlerini optimize edin
3. Gereksiz cache key'lerini temizleyin

## 🚀 Production Deployment

### Redis Configuration

```yaml
# docker-compose.yml
redis:
  image: redis:7-alpine
  command: redis-server --maxmemory 256mb --maxmemory-policy allkeys-lru
  ports:
    - '6379:6379'
```

### Environment Variables

```bash
# Production .env
REDIS_URL=redis://redis-host:6379
CACHE_TTL=600000  # 10 dakika
CACHE_MEMORY_LRU_SIZE=10000
NODE_ENV=production
```

## 📈 Best Practices

1. **Cache Key Naming**: Consistent ve descriptive key'ler kullanın
2. **TTL Strategy**: Data freshness gereksinimlerine göre TTL ayarlayın
3. **Invalidation**: Write operations'dan sonra ilgili cache'leri temizleyin
4. **Monitoring**: Cache hit rates'i monitor edin
5. **Error Handling**: Cache failures'da graceful fallback sağlayın

## 🔗 İlgili Dosyalar

- `cache.module.ts` - Ana cache modülü
- `cache.service.ts` - Cache service implementation
- `interceptors/cache.interceptor.ts` - Otomatik cache interceptor
- `decorators/cache.decorators.ts` - Cache decorators
- `cache-keys.constants.ts` - Cache key constants
- `examples/cache-usage.example.ts` - Kullanım örnekleri
