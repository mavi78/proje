# Authentication System

Bu modül, Beauty Salon Management System için kapsamlı bir kimlik doğrulama ve yetkilendirme sistemi sağlar.

## Özellikler

### 🔐 JWT Tabanlı Kimlik Doğrulama

- **Access Token**: 15 dakika geçerlilik süresi
- **Refresh Token**: 7 gün geçerlilik süresi
- **Güvenli Token Yenileme**: Otomatik token yenileme mekanizması

### 🛡️ Passport.js Stratejileri

- **Local Strategy**: Email/password ile giriş
- **JWT Strategy**: Token tabanlı kimlik doğrulama

### 👥 Rol Tabanlı Erişim Kontrolü (RBAC)

- **CUSTOMER**: Müşteri rolü
- **STAFF**: Çalışan rolü
- **ADMIN**: Yönetici rolü

### 🔒 Güvenlik Özellikleri

- **bcrypt**: 12 rounds ile şifre hashleme
- **Global Guards**: Otomatik endpoint koruması
- **Public Decorator**: Belirli endpoint'leri herkese açma
- **Roles Decorator**: Rol tabanlı erişim kontrolü

## API Endpoints

### POST /auth/register

Yeni kullanıcı kaydı yapar.

**Request Body:**

```json
{
  "email": "user@example.com",
  "password": "password123",
  "firstName": "John",
  "lastName": "Doe",
  "phone": "+90 555 123 4567", // opsiyonel
  "role": "CUSTOMER" // opsiyonel, varsayılan: CUSTOMER
}
```

**Response:**

```json
{
  "user": {
    "id": 1,
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "CUSTOMER"
  },
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### POST /auth/login

Kullanıcı girişi yapar.

**Request Body:**

```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**

```json
{
  "user": {
    "id": 1,
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "CUSTOMER",
    "staff": null // Eğer çalışan ise staff bilgileri
  },
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### POST /auth/refresh

Access token'ı yeniler.

**Request Body:**

```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response:**

```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

## Kullanım Örnekleri

### Korumalı Endpoint Oluşturma

```typescript
@Controller('protected')
export class ProtectedController {
  // Bu endpoint JWT token gerektirir
  @Get('data')
  getData(@CurrentUser() user: ValidatedUser) {
    return { message: `Hello ${user.firstName}!` };
  }
}
```

### Public Endpoint Oluşturma

```typescript
@Controller('public')
export class PublicController {
  // Bu endpoint herkese açık
  @Public()
  @Get('info')
  getInfo() {
    return { message: 'This is public information' };
  }
}
```

### Rol Tabanlı Erişim

```typescript
@Controller('admin')
export class AdminController {
  // Sadece ADMIN rolündeki kullanıcılar erişebilir
  @Roles([UserRole.ADMIN])
  @Get('users')
  getUsers() {
    return this.usersService.findAll();
  }

  // ADMIN ve STAFF rolleri erişebilir
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @Get('reports')
  getReports() {
    return this.reportsService.getAll();
  }
}
```

### Mevcut Kullanıcı Bilgilerini Alma

```typescript
@Controller('profile')
export class ProfileController {
  @Get()
  getProfile(@CurrentUser() user: ValidatedUser) {
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
    };
  }
}
```

## Decorators

### @Public()

Endpoint'i herkese açık yapar, JWT token gerektirmez.

```typescript
@Public()
@Get('public-data')
getPublicData() {
  return { data: 'Public information' };
}
```

### @Roles(roles: UserRole[])

Endpoint'e sadece belirtilen rollerdeki kullanıcıların erişimini sağlar.

```typescript
@Roles([UserRole.ADMIN])
@Delete('user/:id')
deleteUser(@Param('id') id: number) {
  return this.usersService.delete(id);
}
```

### @CurrentUser()

Mevcut kullanıcının bilgilerini endpoint'e inject eder.

```typescript
@Get('my-appointments')
getMyAppointments(@CurrentUser() user: ValidatedUser) {
  return this.appointmentsService.findByUserId(user.id);
}
```

## Guards

### JwtAuthGuard

- Tüm endpoint'leri varsayılan olarak korur
- JWT token'ın varlığını ve geçerliliğini kontrol eder
- @Public() decorator'ı olan endpoint'leri atlar

### LocalAuthGuard

- Login endpoint'inde kullanılır
- Email/password kombinasyonunu doğrular
- Passport Local Strategy'yi kullanır

### RolesGuard

- Rol tabanlı erişim kontrolü sağlar
- @Roles() decorator'ı ile birlikte kullanılır
- Kullanıcının gerekli role sahip olup olmadığını kontrol eder

## Strategies

### JwtStrategy

- JWT token'larını doğrular
- Token payload'ından kullanıcı bilgilerini çıkarır
- Kullanıcının varlığını veritabanından kontrol eder

### LocalStrategy

- Email/password ile kimlik doğrulama yapar
- AuthService.validateUser() metodunu kullanır
- Login işleminde kullanılır

## Environment Variables

```env
# JWT Configuration
JWT_SECRET="your-super-secret-jwt-key"
JWT_EXPIRES_IN="15m"
JWT_REFRESH_EXPIRES_IN="7d"
```

## Test Coverage

Sistem %100 test coverage'a sahiptir:

- **Unit Tests**: Tüm service'ler, guard'lar ve strategy'ler
- **Integration Tests**: API endpoint'leri
- **E2E Tests**: Tam kullanıcı senaryoları

### Test Çalıştırma

```bash
# Tüm auth testleri
npm test -- --testPathPatterns=auth

# Sadece unit testler
npm test -- auth.service.spec.ts

# Integration testler
npm test -- auth.integration.spec.ts
```

## Güvenlik Best Practices

1. **Güçlü JWT Secret**: Üretimde güçlü, rastgele bir secret kullanın
2. **Token Expiry**: Access token'ları kısa süreli tutun (15 dakika)
3. **Refresh Token Rotation**: Her refresh işleminde yeni token'lar oluşturun
4. **Password Hashing**: bcrypt ile minimum 12 rounds kullanın
5. **Rate Limiting**: Giriş denemelerini sınırlayın
6. **HTTPS**: Üretimde sadece HTTPS kullanın

## Troubleshooting

### Yaygın Hatalar

**401 Unauthorized**

- Token eksik veya geçersiz
- Token süresi dolmuş
- Kullanıcı bulunamadı

**403 Forbidden**

- Kullanıcının gerekli rolü yok
- Endpoint için yetki yetersiz

**409 Conflict**

- Email adresi zaten kullanımda
- Duplicate kayıt denemesi

### Debug İpuçları

1. JWT token'ı [jwt.io](https://jwt.io) ile decode edin
2. Environment variables'ları kontrol edin
3. Database bağlantısını test edin
4. Log'ları inceleyin
