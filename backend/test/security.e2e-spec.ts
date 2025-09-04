import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { AppModule } from '../src/app.module';
const request = require('supertest');

/**
 * Güvenlik testleri
 * API'nin güvenlik özelliklerini test eder
 */
describe('Security Tests (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  describe('Security Headers', () => {
    it('should include security headers in response', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/health')
        .expect(200);

      // Helmet tarafından eklenen güvenlik header'larını kontrol et
      expect(response.headers['x-content-type-options']).toBe('nosniff');
      expect(response.headers['x-frame-options']).toBe('DENY');
      expect(response.headers['x-download-options']).toBe('noopen');
      expect(response.headers['strict-transport-security']).toContain(
        'max-age=31536000',
      );
      expect(response.headers['referrer-policy']).toBe('same-origin');
    });

    it('should include Content Security Policy header', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/health')
        .expect(200);

      expect(response.headers['content-security-policy']).toBeDefined();
      expect(response.headers['content-security-policy']).toContain(
        "default-src 'self'",
      );
    });
  });

  describe('CORS Protection', () => {
    it('should reject requests from unauthorized origins', async () => {
      await request(app.getHttpServer())
        .get('/api/health')
        .set('Origin', 'https://malicious-site.com')
        .expect(500); // CORS error
    });

    it('should allow requests from authorized origins', async () => {
      await request(app.getHttpServer())
        .get('/api/health')
        .set('Origin', 'http://localhost:3000')
        .expect(200);
    });

    it('should include CORS headers in preflight response', async () => {
      const response = await request(app.getHttpServer())
        .options('/api/auth/login')
        .set('Origin', 'http://localhost:3000')
        .set('Access-Control-Request-Method', 'POST')
        .set('Access-Control-Request-Headers', 'Content-Type')
        .expect(204);

      expect(response.headers['access-control-allow-origin']).toBe(
        'http://localhost:3000',
      );
      expect(response.headers['access-control-allow-methods']).toContain(
        'POST',
      );
      expect(response.headers['access-control-allow-headers']).toContain(
        'Content-Type',
      );
    });
  });

  describe('CSRF Protection', () => {
    it('should provide CSRF token on GET requests', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/health')
        .expect(200);

      expect(response.headers['x-csrf-token']).toBeDefined();
      expect(response.headers['set-cookie']).toBeDefined();

      const csrfCookie = response.headers['set-cookie'].find((cookie: string) =>
        cookie.startsWith('csrf-token='),
      );
      expect(csrfCookie).toBeDefined();
    });

    it('should reject POST requests without CSRF token', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'test@example.com', password: 'password' })
        .expect(403);
    });

    it('should reject POST requests with invalid CSRF token', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .set('x-csrf-token', 'invalid-token')
        .set('Cookie', 'csrf-token=different-token')
        .send({ email: 'test@example.com', password: 'password' })
        .expect(403);
    });

    it('should accept POST requests with valid CSRF token', async () => {
      // İlk olarak CSRF token al
      const getResponse = await request(app.getHttpServer())
        .get('/api/health')
        .expect(200);

      const csrfToken = getResponse.headers['x-csrf-token'];
      const csrfCookie = getResponse.headers['set-cookie']
        .find((cookie: string) => cookie.startsWith('csrf-token='))
        .split(';')[0];

      // CSRF token ile POST request gönder
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .set('x-csrf-token', csrfToken)
        .set('Cookie', csrfCookie)
        .send({ email: 'test@example.com', password: 'password' })
        .expect(401); // Unauthorized (geçerli kullanıcı değil ama CSRF geçti)
    });
  });

  describe('Rate Limiting', () => {
    it('should apply rate limiting to requests', async () => {
      const requests = [];

      // Hızlı ardışık istekler gönder
      for (let i = 0; i < 5; i++) {
        requests.push(request(app.getHttpServer()).get('/api/health'));
      }

      const responses = await Promise.all(requests);

      // İlk birkaç istek başarılı olmalı
      expect(responses[0].status).toBe(200);
      expect(responses[1].status).toBe(200);

      // Rate limit aşıldığında 429 dönmeli
      const rateLimitedResponse = responses.find((r) => r.status === 429);
      if (rateLimitedResponse) {
        expect(rateLimitedResponse.headers['retry-after']).toBeDefined();
      }
    });

    it('should include rate limit headers', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/health')
        .expect(200);

      // Rate limiting header'ları kontrol et
      expect(response.headers['x-ratelimit-limit']).toBeDefined();
      expect(response.headers['x-ratelimit-remaining']).toBeDefined();
      expect(response.headers['x-ratelimit-reset']).toBeDefined();
    });
  });

  describe('Input Validation', () => {
    it('should validate request body and reject invalid data', async () => {
      // CSRF token al
      const getResponse = await request(app.getHttpServer())
        .get('/api/health')
        .expect(200);

      const csrfToken = getResponse.headers['x-csrf-token'];
      const csrfCookie = getResponse.headers['set-cookie']
        .find((cookie: string) => cookie.startsWith('csrf-token='))
        .split(';')[0];

      // Geçersiz veri ile istek gönder
      const response = await request(app.getHttpServer())
        .post('/api/auth/login')
        .set('x-csrf-token', csrfToken)
        .set('Cookie', csrfCookie)
        .send({
          email: 'invalid-email', // Geçersiz email formatı
          password: '123', // Çok kısa şifre
          extraField: 'should-be-filtered', // DTO'da tanımlanmayan alan
        })
        .expect(400);

      expect(response.body.message).toContain('email');
      expect(response.body.message).toContain('password');
    });

    it('should sanitize and transform input data', async () => {
      // CSRF token al
      const getResponse = await request(app.getHttpServer())
        .get('/api/health')
        .expect(200);

      const csrfToken = getResponse.headers['x-csrf-token'];
      const csrfCookie = getResponse.headers['set-cookie']
        .find((cookie: string) => cookie.startsWith('csrf-token='))
        .split(';')[0];

      // Whitespace'li veri gönder
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .set('x-csrf-token', csrfToken)
        .set('Cookie', csrfCookie)
        .send({
          email: '  test@example.com  ', // Başında ve sonunda boşluk
          password: 'validpassword123',
        })
        .expect(401); // Unauthorized (kullanıcı yok ama validation geçti)
    });
  });

  describe('Authentication Security', () => {
    it('should reject requests without authentication token', async () => {
      await request(app.getHttpServer()).get('/api/users/profile').expect(401);
    });

    it('should reject requests with invalid authentication token', async () => {
      await request(app.getHttpServer())
        .get('/api/users/profile')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);
    });

    it('should reject requests with expired authentication token', async () => {
      // Expired token (bu test için mock token kullanılabilir)
      const expiredToken =
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxIiwiZW1haWwiOiJ0ZXN0QGV4YW1wbGUuY29tIiwiaWF0IjoxNjAwMDAwMDAwLCJleHAiOjE2MDAwMDAwMDB9.invalid';

      await request(app.getHttpServer())
        .get('/api/users/profile')
        .set('Authorization', `Bearer ${expiredToken}`)
        .expect(401);
    });
  });

  describe('API Documentation Security', () => {
    it('should serve API documentation at /api/docs', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/docs')
        .expect(200);

      expect(response.text).toContain('Beauty Salon Management API');
      expect(response.text).toContain('swagger');
    });

    it('should include security definitions in API docs', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/docs-json')
        .expect(200);

      expect(response.body.components.securitySchemes).toBeDefined();
      expect(
        response.body.components.securitySchemes['JWT-auth'],
      ).toBeDefined();
    });
  });

  describe('Error Handling Security', () => {
    it('should not expose sensitive information in error messages', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/nonexistent-endpoint')
        .expect(404);

      // Error response'da hassas bilgi olmamalı
      expect(response.body.message).not.toContain('database');
      expect(response.body.message).not.toContain('password');
      expect(response.body.message).not.toContain('secret');
      expect(response.body.message).not.toContain('token');
    });

    it('should return consistent error format', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/nonexistent-endpoint')
        .expect(404);

      expect(response.body).toHaveProperty('statusCode');
      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('path');
    });
  });
});
