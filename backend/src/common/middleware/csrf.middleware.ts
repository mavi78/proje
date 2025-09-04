import { Injectable, NestMiddleware, ForbiddenException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { randomBytes, createHash } from 'crypto';

/**
 * CSRF (Cross-Site Request Forgery) koruması için middleware
 * Double Submit Cookie pattern kullanarak CSRF saldırılarını önler
 */
@Injectable()
export class CsrfMiddleware implements NestMiddleware {
  private readonly CSRF_TOKEN_HEADER = 'x-csrf-token';
  private readonly CSRF_COOKIE_NAME = 'csrf-token';
  private readonly TOKEN_LENGTH = 32;

  /**
   * CSRF middleware'ini uygular
   * @param req - HTTP request objesi
   * @param res - HTTP response objesi
   * @param next - Sonraki middleware fonksiyonu
   */
  use(req: Request, res: Response, next: NextFunction) {
    // GET, HEAD, OPTIONS istekleri için CSRF kontrolü yapma
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      this.setCSRFToken(req, res);
      return next();
    }

    // API dokümantasyonu ve health check endpoint'leri için CSRF kontrolü yapma
    if (
      req.path.startsWith('/api/docs') ||
      req.path.startsWith('/api/health') ||
      req.path.startsWith('/api/metrics')
    ) {
      return next();
    }

    // CSRF token kontrolü yap
    this.validateCSRFToken(req, res);
    next();
  }

  /**
   * Yeni CSRF token oluşturur ve cookie olarak ayarlar
   * @param req - HTTP request objesi
   * @param res - HTTP response objesi
   */
  private setCSRFToken(req: Request, res: Response): void {
    // Mevcut token'ı kontrol et
    let token = req.cookies?.[this.CSRF_COOKIE_NAME];

    // Token yoksa veya geçersizse yeni token oluştur
    if (!token || !this.isValidToken(token)) {
      token = this.generateToken();
    }

    // Token'ı secure cookie olarak ayarla
    res.cookie(this.CSRF_COOKIE_NAME, token, {
      httpOnly: false, // JavaScript'ten erişilebilir olmalı
      secure: process.env.NODE_ENV === 'production', // HTTPS'de secure
      sameSite: 'strict', // CSRF koruması için strict
      maxAge: 24 * 60 * 60 * 1000, // 24 saat
      path: '/',
    });

    // Response header'ına da ekle (ilk yükleme için)
    res.setHeader(this.CSRF_TOKEN_HEADER, token);
  }

  /**
   * CSRF token'ını doğrular
   * @param req - HTTP request objesi
   * @param res - HTTP response objesi
   * @throws ForbiddenException - Token geçersizse
   */
  private validateCSRFToken(req: Request, res: Response): void {
    const cookieToken = req.cookies?.[this.CSRF_COOKIE_NAME];
    const headerToken = req.headers[this.CSRF_TOKEN_HEADER] as string;

    // Token'lar mevcut mu kontrol et
    if (!cookieToken || !headerToken) {
      throw new ForbiddenException('CSRF token missing');
    }

    // Token'lar eşleşiyor mu kontrol et
    if (!this.compareTokens(cookieToken, headerToken)) {
      throw new ForbiddenException('CSRF token mismatch');
    }

    // Token geçerli mi kontrol et
    if (!this.isValidToken(cookieToken)) {
      throw new ForbiddenException('CSRF token invalid');
    }
  }

  /**
   * Güvenli CSRF token oluşturur
   * @returns Yeni CSRF token
   */
  private generateToken(): string {
    const timestamp = Date.now().toString();
    const randomData = randomBytes(this.TOKEN_LENGTH).toString('hex');
    const tokenData = `${timestamp}.${randomData}`;

    // Token'ı hash'le (timing attack'lara karşı koruma)
    const hash = createHash('sha256')
      .update(tokenData + process.env.JWT_SECRET)
      .digest('hex');

    return `${tokenData}.${hash}`;
  }

  /**
   * Token'ın geçerliliğini kontrol eder
   * @param token - Kontrol edilecek token
   * @returns Token geçerli mi
   */
  private isValidToken(token: string): boolean {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return false;

      const [timestamp, randomData, hash] = parts;
      const tokenData = `${timestamp}.${randomData}`;

      // Hash'i doğrula
      const expectedHash = createHash('sha256')
        .update(tokenData + process.env.JWT_SECRET)
        .digest('hex');

      if (hash !== expectedHash) return false;

      // Token yaşını kontrol et (24 saat)
      const tokenAge = Date.now() - parseInt(timestamp);
      const maxAge = 24 * 60 * 60 * 1000; // 24 saat

      return tokenAge <= maxAge;
    } catch (error) {
      return false;
    }
  }

  /**
   * İki token'ı güvenli şekilde karşılaştırır (timing attack'a karşı koruma)
   * @param token1 - İlk token
   * @param token2 - İkinci token
   * @returns Token'lar eşit mi
   */
  private compareTokens(token1: string, token2: string): boolean {
    if (token1.length !== token2.length) {
      return false;
    }

    let result = 0;
    for (let i = 0; i < token1.length; i++) {
      result |= token1.charCodeAt(i) ^ token2.charCodeAt(i);
    }

    return result === 0;
  }
}
