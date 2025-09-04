import { Injectable } from '@nestjs/common';

/**
 * App Service - Ana uygulama servisi
 * Temel sistem işlemleri ve health check'ler
 */
@Injectable()
export class AppService {
  /**
   * Basit merhaba mesajı döner
   */
  getHello(): string {
    return 'Beauty Salon Management System API is running!';
  }

  /**
   * API durum bilgilerini döner
   */
  getStatus() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'Beauty Salon Management API',
      version: '1.0.0',
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development',
    };
  }
}
