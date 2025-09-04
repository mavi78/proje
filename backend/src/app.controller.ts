import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { AppService } from './app.service';
import { Public } from './auth/decorators/public.decorator';
import { ApiVersion } from './common/decorators/api-version.decorator';

/**
 * App Controller - Ana uygulama controller'ı
 * Temel health check ve sistem bilgileri endpoint'leri
 */
@ApiTags('App')
@Controller({ path: '', version: '1' })
@ApiVersion('1')
export class AppController {
  constructor(private readonly appService: AppService) {}

  /**
   * Ana API endpoint'i
   * GET /api/v1
   */
  @Get()
  @Public()
  @ApiOperation({
    summary: 'Ana API durumu',
    description: "API'nin çalışır durumda olduğunu kontrol eder",
  })
  @ApiResponse({
    status: 200,
    description: 'API başarıyla çalışıyor',
    schema: {
      type: 'string',
      example: 'Beauty Salon API v1.0 - Çalışıyor!',
    },
  })
  getHello(): string {
    return this.appService.getHello();
  }

  /**
   * API durum kontrolü
   * GET /api/v1/status
   */
  @Get('status')
  @Public()
  @ApiOperation({
    summary: 'API durum kontrolü',
    description:
      "API'nin temel durum bilgilerini getirir (detaylı sağlık kontrolü için /api/v1/health kullanın)",
  })
  @ApiResponse({
    status: 200,
    description: 'API durum bilgileri',
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', example: 'ok' },
        timestamp: { type: 'string', format: 'date-time' },
        service: { type: 'string', example: 'Beauty Salon Management API' },
        version: { type: 'string', example: '1.0.0' },
      },
    },
  })
  getStatus() {
    return this.appService.getStatus();
  }
}
