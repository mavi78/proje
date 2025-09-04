import { NestFactory } from '@nestjs/core';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { ApiVersionInterceptor } from './common/interceptors/api-version.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Cookie parser middleware (CSRF için gerekli)
  app.use(cookieParser());

  // Security headers with Helmet
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https:'],
          scriptSrc: ["'self'"],
          imgSrc: ["'self'", 'data:', 'https:'],
          connectSrc: ["'self'"],
          fontSrc: ["'self'", 'https:', 'data:'],
          objectSrc: ["'none'"],
          mediaSrc: ["'self'"],
          frameSrc: ["'none'"],
        },
      },
      crossOriginEmbedderPolicy: false, // Swagger UI için gerekli
      hsts: {
        maxAge: 31536000, // 1 yıl
        includeSubDomains: true,
        preload: true,
      },
      noSniff: true,
      xssFilter: false, // Modern tarayıcılar için önerilmez
      referrerPolicy: { policy: 'same-origin' },
    }),
  );

  // Global validation pipe - DTO validasyonları için
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // DTO'da tanımlanmayan alanları filtrele
      forbidNonWhitelisted: true, // Tanımlanmayan alanlar için hata fırlat
      transform: true, // Otomatik tip dönüşümü
    }),
  );

  // CORS ayarları - güvenli yapılandırma
  const allowedOrigins = [
    process.env.FRONTEND_URL || 'http://localhost:3000',
    'http://localhost:3000',
    'https://beautysalon.com',
    'https://www.beautysalon.com',
  ];

  app.enableCors({
    origin: (origin, callback) => {
      // Development ortamında origin olmayabilir (Postman, mobile apps)
      if (!origin && process.env.NODE_ENV === 'development') {
        return callback(null, true);
      }

      if (allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('CORS policy violation: Origin not allowed'));
      }
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: [
      'Origin',
      'X-Requested-With',
      'Content-Type',
      'Accept',
      'Authorization',
      'X-API-Key',
      'x-csrf-token', // CSRF token header'ını ekle
    ],
    credentials: true,
    maxAge: 86400, // 24 saat preflight cache
  });

  // API prefix
  app.setGlobalPrefix('api');

  // API versioning yapılandırması
  app.enableVersioning({
    type: VersioningType.URI, // URL'de versiyon: /api/v1/users
    defaultVersion: '1', // Varsayılan versiyon
    prefix: 'v', // Versiyon prefix'i
  });

  // Global API version interceptor
  app.useGlobalInterceptors(new ApiVersionInterceptor(app.get('Reflector')));

  // Swagger/OpenAPI dokümantasyon kurulumu
  const config = new DocumentBuilder()
    .setTitle('Beauty Salon Management API')
    .setDescription(
      `Güzellik salonu yönetim sistemi için RESTful API dokümantasyonu
      
## Güvenlik Özellikleri

- **JWT Authentication**: Bearer token ile kimlik doğrulama
- **CSRF Protection**: Cross-site request forgery koruması
- **Rate Limiting**: İstek hızı sınırlaması
- **CORS**: Cross-origin resource sharing koruması
- **Security Headers**: Helmet ile güvenlik başlıkları

## API Versioning

API versiyonlama URI tabanlıdır:
- **v1**: \`/api/v1/endpoint\` (mevcut stabil versiyon)
- **v2**: \`/api/v2/endpoint\` (gelecek sürümler için rezerve)

Varsayılan versiyon v1'dir. Versiyon belirtilmezse otomatik olarak v1 kullanılır.

## Rate Limits

API'de üç seviyeli rate limiting uygulanmaktadır:

- **Kısa dönem**: 1 saniyede maksimum 3 istek
- **Orta dönem**: 10 saniyede maksimum 20 istek  
- **Uzun dönem**: 1 dakikada maksimum 100 istek

Rate limit aşıldığında HTTP 429 (Too Many Requests) hatası döner.

## Error Handling

Tüm endpoint'ler standart HTTP status kodları kullanır:

- **200**: Başarılı işlem
- **201**: Kaynak oluşturuldu
- **400**: Geçersiz istek
- **401**: Kimlik doğrulama gerekli
- **403**: Yetkisiz erişim
- **404**: Kaynak bulunamadı
- **409**: Çakışma (duplicate data)
- **429**: Rate limit aşıldı
- **500**: Sunucu hatası`,
    )
    .setVersion('1.0')
    .addTag('App', "Ana uygulama endpoint'leri")
    .addTag('auth', 'Kimlik doğrulama işlemleri')
    .addTag('users', 'Kullanıcı yönetimi')
    .addTag('staff', 'Personel yönetimi')
    .addTag('appointments', 'Randevu yönetimi')
    .addTag('availability', 'Müsaitlik sorgulama')
    .addTag('services', 'Hizmet yönetimi')
    .addTag('service-categories', 'Hizmet kategori yönetimi')
    .addTag('working-hours', 'Çalışma saatleri yönetimi')
    .addTag('payments', 'Ödeme işlemleri')
    .addTag('discounts', 'İndirim yönetimi')
    .addTag('customer-notes', 'Müşteri notları')
    .addTag('gallery', 'Galeri yönetimi')
    .addTag('reviews', 'Değerlendirme sistemi')
    .addTag('notifications', 'Bildirim sistemi')
    .addTag('health', 'Sistem sağlık kontrolü')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'JWT token ile kimlik doğrulama',
        in: 'header',
      },
      'JWT-auth',
    )
    .addApiKey(
      {
        type: 'apiKey',
        name: 'x-csrf-token',
        in: 'header',
        description: 'CSRF koruması için gerekli token',
      },
      'CSRF-token',
    )
    .addServer('http://localhost:3001', 'Development server')
    .addServer('https://api.beautysalon.com', 'Production server')
    .build();

  const document = SwaggerModule.createDocument(app, config);

  // Swagger UI kurulumu
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true, // JWT token'ı tarayıcıda sakla
      tagsSorter: 'alpha', // Tag'leri alfabetik sırala
      operationsSorter: 'alpha', // İşlemleri alfabetik sırala
      docExpansion: 'list', // Endpoint'leri liste halinde göster
      filter: true, // Arama filtresi ekle
      showRequestHeaders: true, // Request header'larını göster
      tryItOutEnabled: true, // Try it out özelliğini aktif et
    },
    customSiteTitle: 'Beauty Salon Management API Documentation',
    customfavIcon: '/favicon.ico',
    customCss: `
      .swagger-ui .topbar { display: none }
      .swagger-ui .info .title { color: #e91e63; font-size: 2.5em; }
      .swagger-ui .info .description { font-size: 1.1em; line-height: 1.6; }
      .swagger-ui .scheme-container { background: #fafafa; padding: 15px; border-radius: 5px; }
      .swagger-ui .opblock.opblock-get { border-color: #61affe; }
      .swagger-ui .opblock.opblock-post { border-color: #49cc90; }
      .swagger-ui .opblock.opblock-put { border-color: #fca130; }
      .swagger-ui .opblock.opblock-delete { border-color: #f93e3e; }
    `,
  });

  // JSON dokümantasyon endpoint'i
  app.getHttpAdapter().get('/api/docs-json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(document);
  });

  // Shutdown hooks'u etkinleştir (Terminus için gerekli)
  app.enableShutdownHooks();

  const port = process.env.PORT || 3001;
  await app.listen(port);

  console.log(
    `🚀 Beauty Salon API is running on: http://localhost:${port}/api`,
  );
  console.log(
    `📚 API Documentation is available at: http://localhost:${port}/api/docs`,
  );
  console.log(
    `🏥 Health Check is available at: http://localhost:${port}/api/v1/health`,
  );
}

// Bootstrap fonksiyonunu çalıştır ve hataları yakala
void bootstrap().catch((error) => {
  console.error('Uygulama başlatılamadı:', error);
  process.exit(1);
});
