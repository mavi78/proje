import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  ParseIntPipe,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { ServicesService } from './services.service';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';
import { ServiceQueryDto } from './dto/service-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { ApiVersion } from '../common/decorators/api-version.decorator';
import { UserRole } from '@prisma/client';

/**
 * Hizmetler controller'ı
 * Salon tarafından sunulan hizmetleri yönetir
 */
@ApiTags('services')
@Controller({ path: 'services', version: '1' })
@ApiVersion('1')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class ServicesController {
  constructor(private readonly servicesService: ServicesService) {}

  /**
   * Tüm hizmetleri getirir
   */
  @Get()
  @Public()
  @ApiOperation({
    summary: 'Hizmetleri listele',
    description: 'Filtreleme parametreleri ile hizmetleri getirir',
  })
  @ApiQuery({
    name: 'isActive',
    required: false,
    description: 'Aktif hizmetleri filtreleme',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Hizmet adında arama',
  })
  @ApiQuery({
    name: 'categoryId',
    required: false,
    description: 'Kategori ID ile filtreleme',
  })
  @ApiResponse({
    status: 200,
    description: 'Hizmetler başarıyla getirildi',
  })
  findAll(@Query() query: ServiceQueryDto) {
    return this.servicesService.findAll(query);
  }

  /**
   * Yeni hizmet oluşturur
   */
  @Post()
  @Roles([UserRole.ADMIN])
  @ApiOperation({
    summary: 'Yeni hizmet oluştur',
    description: 'Salon için yeni hizmet tanımlar',
  })
  @ApiResponse({
    status: 201,
    description: 'Hizmet başarıyla oluşturuldu',
  })
  @ApiResponse({
    status: 400,
    description: 'Geçersiz veri formatı',
  })
  @ApiResponse({
    status: 409,
    description: 'Aynı isimde hizmet zaten mevcut',
  })
  create(@Body() createServiceDto: CreateServiceDto) {
    return this.servicesService.create(createServiceDto);
  }

  /**
   * Aktif hizmetleri getirir
   */
  @Get('active')
  @Public()
  @ApiOperation({
    summary: 'Aktif hizmetleri listele',
    description: "Sadece aktif hizmetleri getirir (cache'li)",
  })
  @ApiResponse({
    status: 200,
    description: 'Aktif hizmetler başarıyla getirildi',
  })
  findActive() {
    return this.servicesService.findActive();
  }

  /**
   * Hizmet istatistiklerini getirir
   */
  @Get('statistics')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiOperation({
    summary: 'Hizmet istatistikleri',
    description: 'Hizmetlerle ilgili istatistikleri getirir',
  })
  @ApiResponse({
    status: 200,
    description: 'İstatistikler başarıyla getirildi',
    schema: {
      type: 'object',
      properties: {
        total: { type: 'number', description: 'Toplam hizmet sayısı' },
        active: { type: 'number', description: 'Aktif hizmet sayısı' },
        inactive: { type: 'number', description: 'Pasif hizmet sayısı' },
        averagePrice: { type: 'number', description: 'Ortalama fiyat' },
        averageDuration: {
          type: 'number',
          description: 'Ortalama süre (dakika)',
        },
      },
    },
  })
  getStatistics() {
    return this.servicesService.getStatistics();
  }

  /**
   * ID ile hizmet getirir
   */
  @Get(':id')
  @Public()
  @ApiOperation({
    summary: 'Hizmet detayı',
    description: 'ID ile belirli bir hizmetin detaylarını getirir',
  })
  @ApiParam({
    name: 'id',
    description: 'Hizmet ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Hizmet detayları getirildi',
  })
  @ApiResponse({
    status: 404,
    description: 'Hizmet bulunamadı',
  })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.servicesService.findOne(id);
  }

  /**
   * Hizmeti günceller
   */
  @Patch(':id')
  @Roles([UserRole.ADMIN])
  @ApiOperation({
    summary: 'Hizmet güncelle',
    description: 'Mevcut hizmeti günceller',
  })
  @ApiParam({
    name: 'id',
    description: 'Hizmet ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Hizmet başarıyla güncellendi',
  })
  @ApiResponse({
    status: 404,
    description: 'Hizmet bulunamadı',
  })
  @ApiResponse({
    status: 409,
    description: 'Aynı isimde hizmet zaten mevcut',
  })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateServiceDto: UpdateServiceDto,
  ) {
    return this.servicesService.update(id, updateServiceDto);
  }

  /**
   * Hizmeti aktif/pasif yapar
   */
  @Patch(':id/toggle-active')
  @Roles([UserRole.ADMIN])
  @ApiOperation({
    summary: 'Hizmet durumunu değiştir',
    description: 'Hizmeti aktif veya pasif yapar',
  })
  @ApiParam({
    name: 'id',
    description: 'Hizmet ID',
  })
  @ApiQuery({
    name: 'isActive',
    description: 'Aktif durumu (true/false)',
    example: true,
  })
  @ApiResponse({
    status: 200,
    description: 'Hizmet durumu başarıyla değiştirildi',
  })
  @ApiResponse({
    status: 404,
    description: 'Hizmet bulunamadı',
  })
  toggleActive(
    @Param('id', ParseIntPipe) id: number,
    @Query('isActive') isActive: string,
  ) {
    return this.servicesService.toggleActive(id, isActive === 'true');
  }

  /**
   * Hizmeti siler
   */
  @Delete(':id')
  @Roles([UserRole.ADMIN])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Hizmet sil',
    description: 'Mevcut hizmeti siler (randevusu yoksa)',
  })
  @ApiParam({
    name: 'id',
    description: 'Hizmet ID',
  })
  @ApiResponse({
    status: 204,
    description: 'Hizmet başarıyla silindi',
  })
  @ApiResponse({
    status: 404,
    description: 'Hizmet bulunamadı',
  })
  @ApiResponse({
    status: 409,
    description: 'Hizmetle ilişkili randevular var',
  })
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.servicesService.remove(id);
  }
}
