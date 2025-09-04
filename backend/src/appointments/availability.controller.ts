import {
  Controller,
  Get,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { AvailabilityService } from './availability.service';
import { AvailabilityQueryDto } from './dto/availability-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Public } from '../auth/decorators/public.decorator';
import { ApiVersion } from '../common/decorators/api-version.decorator';
import {
  TimeSlot,
  DayAvailability,
  StaffCapacity,
} from './interfaces/availability.interface';

/**
 * Randevu müsaitlik controller'ı
 * Randevu müsaitlik sorgulama endpoint'leri
 */
@ApiTags('availability')
@Controller({ path: 'appointments/availability', version: '1' })
@ApiVersion('1')
export class AvailabilityController {
  constructor(private readonly availabilityService: AvailabilityService) {}

  /**
   * Müsait zaman dilimlerini getirir
   * Belirli bir tarih ve hizmet için müsait saatleri listeler
   */
  @Get('time-slots')
  @Public() // Müşteriler de erişebilsin
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Müsait zaman dilimlerini getirir',
    description:
      'Belirli bir tarih ve hizmet için müsait randevu saatlerini listeler',
  })
  @ApiResponse({
    status: 200,
    description: 'Müsait zaman dilimleri başarıyla getirildi',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          startTime: {
            type: 'string',
            example: '09:00',
            description: 'Başlangıç saati',
          },
          endTime: {
            type: 'string',
            example: '10:30',
            description: 'Bitiş saati',
          },
          staffId: {
            type: 'number',
            example: 1,
            description: "Çalışan ID'si",
          },
          staff: {
            type: 'object',
            properties: {
              id: { type: 'number', example: 1 },
              user: {
                type: 'object',
                properties: {
                  firstName: { type: 'string', example: 'Ayşe' },
                  lastName: { type: 'string', example: 'Yılmaz' },
                },
              },
              specialization: { type: 'string', example: 'Saç Kesimi' },
            },
          },
          isAvailable: {
            type: 'boolean',
            example: true,
            description: 'Müsait olup olmadığı',
          },
          unavailableReason: {
            type: 'string',
            example: 'Çalışan müsait değil',
            description: 'Müsait değilse nedeni',
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Geçersiz parametreler',
  })
  async getTimeSlots(
    @Query() query: AvailabilityQueryDto,
  ): Promise<TimeSlot[]> {
    return this.availabilityService.getAvailableTimeSlots(
      query.date,
      query.serviceId,
      query.staffId,
    );
  }

  /**
   * Günlük müsaitlik bilgisini getirir
   * Bir günün genel müsaitlik durumunu ve zaman dilimlerini içerir
   */
  @Get('day')
  @Public() // Müşteriler de erişebilsin
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Günlük müsaitlik bilgisini getirir',
    description:
      'Belirli bir günün genel müsaitlik durumunu ve tüm zaman dilimlerini getirir',
  })
  @ApiResponse({
    status: 200,
    description: 'Günlük müsaitlik bilgisi başarıyla getirildi',
    schema: {
      type: 'object',
      properties: {
        date: {
          type: 'string',
          example: '2024-01-15',
          description: 'Tarih',
        },
        timeSlots: {
          type: 'array',
          description: 'Müsait zaman dilimleri',
        },
        isWorkingDay: {
          type: 'boolean',
          example: true,
          description: 'Çalışma günü olup olmadığı',
        },
        nonWorkingReason: {
          type: 'string',
          example: 'Çalışma günü değil',
          description: 'Çalışma günü değilse nedeni',
        },
      },
    },
  })
  async getDayAvailability(
    @Query() query: AvailabilityQueryDto,
  ): Promise<DayAvailability> {
    return this.availabilityService.getDayAvailability(
      query.date,
      query.serviceId,
      query.staffId,
    );
  }

  /**
   * Çalışan kapasitelerini getirir
   * Sadece yönetici ve çalışanlar erişebilir
   */
  @Get('staff-capacity')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Çalışan kapasitelerini getirir',
    description:
      'Belirli bir tarih için çalışan kapasitelerini ve kullanım oranlarını getirir',
  })
  @ApiQuery({
    name: 'date',
    description: 'Sorgulanacak tarih (YYYY-MM-DD)',
    example: '2024-01-15',
  })
  @ApiQuery({
    name: 'staffId',
    description: "Çalışan ID'si (opsiyonel)",
    required: false,
    example: 1,
  })
  @ApiResponse({
    status: 200,
    description: 'Çalışan kapasiteleri başarıyla getirildi',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          staffId: {
            type: 'number',
            example: 1,
            description: "Çalışan ID'si",
          },
          staff: {
            type: 'object',
            properties: {
              id: { type: 'number', example: 1 },
              user: {
                type: 'object',
                properties: {
                  firstName: { type: 'string', example: 'Ayşe' },
                  lastName: { type: 'string', example: 'Yılmaz' },
                },
              },
              specialization: { type: 'string', example: 'Saç Kesimi' },
              isActive: { type: 'boolean', example: true },
            },
          },
          totalCapacity: {
            type: 'number',
            example: 480,
            description: 'Toplam kapasite (dakika)',
          },
          usedCapacity: {
            type: 'number',
            example: 240,
            description: 'Kullanılan kapasite (dakika)',
          },
          remainingCapacity: {
            type: 'number',
            example: 240,
            description: 'Kalan kapasite (dakika)',
          },
          utilizationRate: {
            type: 'number',
            example: 0.5,
            description: 'Kapasite kullanım oranı (0-1)',
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Yetkisiz erişim',
  })
  async getStaffCapacities(
    @Query('date') date: string,
    @Query('staffId') staffId?: number,
  ): Promise<StaffCapacity[]> {
    return this.availabilityService.getStaffCapacities(date, staffId);
  }

  /**
   * Müsaitlik cache'ini temizler
   * Sadece yönetici erişebilir
   */
  @Get('clear-cache')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Müsaitlik cache'ini temizler",
    description:
      "Müsaitlik hesaplamalarının cache'ini temizler. Sadece yöneticiler kullanabilir.",
  })
  @ApiQuery({
    name: 'date',
    description: 'Temizlenecek tarih (opsiyonel)',
    required: false,
    example: '2024-01-15',
  })
  @ApiQuery({
    name: 'staffId',
    description: "Çalışan ID'si (opsiyonel)",
    required: false,
    example: 1,
  })
  @ApiResponse({
    status: 200,
    description: 'Cache başarıyla temizlendi',
    schema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          example: 'Cache başarıyla temizlendi',
        },
      },
    },
  })
  async clearCache(
    @Query('date') date?: string,
    @Query('staffId') staffId?: number,
  ): Promise<{ message: string }> {
    await this.availabilityService.clearAvailabilityCache(date, staffId);
    return { message: 'Cache başarıyla temizlendi' };
  }
}
