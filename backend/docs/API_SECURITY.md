# API Güvenlik Dokümantasyonu

Bu dokümant Beauty Salon Management API'sinin güvenlik özelliklerini ve kullanım kılavuzunu içerir.

## Güvenlik Özellikleri

### 1. JWT Authentication (Kimlik Doğrulama)

API, JWT (JSON Web Token) tabanlı kimlik doğrulama kullanır.

#### Kullanım:

```bash
# Giriş yapma
POST /api/v1/auth/login
Content-Type: application/json
X-CSRF-Token: <csrf-token>

{
  "email": "user@example.com",
  "password": "password123"
}

# Response:
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "role": "CUSTOMER"
  }
}

# Korumalı endpoint'lere erişim
GET /api/v1/users/profile
Authorization: Bearer <access-token>
```

### 2. CSRF Protection (Cross-Site Request Forgery Koruması)

API, CSRF saldırılarına karşı double submit cookie pattern kullanır.

#### Kullanım:

```bash
# 1. CSRF token alma (GET request)
GET /api/health
# Response headers'da x-csrf-token ve Set-Cookie: csrf-token

# 2. POST/PUT/DELETE isteklerde token kullanma
POST /api/v1/auth/login
X-CSRF-Token: <token-from-header>
Cookie: csrf-token=<token-from-cookie>
```

### 3. Rate Limiting (İstek Hızı Sınırlaması)

API, farklı zaman aralıklarında istek sınırları uygular:

- **Kısa dönem**: 1 saniyede 3 istek
- **Orta dönem**: 10 saniyede 20 istek
- **Uzun dönem**: 1 dakikada 100 istek

#### Response Headers:

```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1640995200
```

### 4. CORS (Cross-Origin Resource Sharing)

API, sadece belirli origin'lerden gelen istekleri kabul eder:

- `http://localhost:3000` (development)
- `https://beautysalon.com` (production)
- `https://www.beautysalon.com` (production)

### 5. Security Headers (Güvenlik Başlıkları)

Helmet middleware ile aşağıdaki güvenlik başlıkları eklenir:

```
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-Download-Options: noopen
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
Referrer-Policy: same-origin
Content-Security-Policy: default-src 'self'; ...
```

## API Versioning (Versiyon Yönetimi)

API, URI tabanlı versiyonlama kullanır:

### Mevcut Versiyonlar:

- **v1**: `/api/v1/endpoint` (mevcut kararlı versiyon)
- **v2**: `/api/v2/endpoint` (gelecek sürümler için)

### Versiyon Belirtme:

```bash
# Varsayılan versiyon (v1)
GET /api/v1/users

# Belirli versiyon
GET /api/v2/users

# Response'da versiyon bilgisi
{
  "data": [...],
  "_metadata": {
    "version": "v1",
    "timestamp": "2024-01-01T12:00:00.000Z"
  }
}
```

## Swagger/OpenAPI Dokümantasyonu

API dokümantasyonu Swagger UI ile erişilebilir:

- **Development**: http://localhost:3001/api/docs
- **Production**: https://api.beautysalon.com/api/docs

### Özellikler:

- İnteraktif API testi
- JWT authentication desteği
- CSRF token yönetimi
- Otomatik kod örnekleri
- Schema validasyonu

## Güvenlik Best Practices

### 1. Token Yönetimi

```javascript
// Frontend'de token saklama
localStorage.setItem('accessToken', response.accessToken);
localStorage.setItem('refreshToken', response.refreshToken);

// Token yenileme
if (response.status === 401) {
  const newTokens = await refreshTokens();
  // Retry original request
}
```

### 2. CSRF Token Yönetimi

```javascript
// CSRF token alma ve kullanma
const csrfToken = document.cookie
  .split('; ')
  .find((row) => row.startsWith('csrf-token='))
  ?.split('=')[1];

fetch('/api/v1/appointments', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-CSRF-Token': csrfToken,
    Authorization: `Bearer ${accessToken}`,
  },
  body: JSON.stringify(appointmentData),
});
```

### 3. Error Handling

```javascript
// Güvenlik hatalarını yakalama
try {
  const response = await apiCall();
} catch (error) {
  if (error.status === 403) {
    // CSRF token yenile
    await refreshCSRFToken();
  } else if (error.status === 429) {
    // Rate limit - bekle ve tekrar dene
    await delay(error.headers['retry-after'] * 1000);
  }
}
```

## Güvenlik Testleri

### Test Komutları:

```bash
# Tüm güvenlik testleri
npm run test:e2e -- --testNamePattern="Security Tests"

# Belirli güvenlik testi
npm run test:e2e -- --testNamePattern="CSRF Protection"

# Test coverage
npm run test:cov
```

### Test Kategorileri:

- Security Headers
- CORS Protection
- CSRF Protection
- Rate Limiting
- Input Validation
- Authentication Security
- API Documentation Security
- Error Handling Security

## Güvenlik Yapılandırması

### Environment Variables:

```env
# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# CORS Configuration
FRONTEND_URL=http://localhost:3000

# Rate Limiting
RATE_LIMIT_TTL=60000
RATE_LIMIT_MAX=100

# Security
NODE_ENV=production
```

### Production Checklist:

- [ ] JWT_SECRET güçlü ve benzersiz
- [ ] HTTPS zorlaması aktif
- [ ] CORS sadece gerekli origin'ler
- [ ] Rate limiting uygun değerlerde
- [ ] Security headers aktif
- [ ] CSRF protection aktif
- [ ] Input validation aktif
- [ ] Error messages hassas bilgi içermiyor

## Sorun Giderme

### Yaygın Hatalar:

#### 1. CSRF Token Missing (403)

```bash
# Çözüm: GET request ile token al
curl -c cookies.txt http://localhost:3001/api/health
curl -b cookies.txt -H "X-CSRF-Token: $(cat cookies.txt | grep csrf-token | cut -f7)" \
  -X POST http://localhost:3001/api/v1/auth/login
```

#### 2. Rate Limit Exceeded (429)

```bash
# Çözüm: Retry-After header'ını kontrol et
curl -I http://localhost:3001/api/health
# Retry-After: 60 (saniye bekle)
```

#### 3. CORS Error

```bash
# Çözüm: Origin header'ını kontrol et
curl -H "Origin: http://localhost:3000" http://localhost:3001/api/health
```

## İletişim

Güvenlik sorunları için: security@beautysalon.com
API desteği için: api-support@beautysalon.com
