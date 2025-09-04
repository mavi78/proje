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
import { ServiceCategoryService } from './service-category.service';
import { CreateServiceCategoryDto } from './dto/create-service-category.dto';
import { UpdateServiceCategoryDto } from './dto/update-service-category.dto';
import { ServiceCategoryQueryDto } from './dto/service-category-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { UserRole } from '@prisma/client';
import { ApiVersion } from '../common/decorators/api-version.decorator';

/**
 * Hizmet kategorileri controller'ı
 * Hizmet kategorilerini yönetir
 */
@ApiTags('service-categories')
@Controller({ path: 'service-categories', version: '1' })
@ApiVersion('1')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class ServiceCategoryController {
  constructor(
    private readonly serviceCategoryService: ServiceCategoryService,
  ) {}

  /**
   * Yeni hizmet kategorisi oluşturur
   */
  @Post()
  @Roles([UserRole.ADMIN])
  @ApiOperation({
    summary: 'Yeni hizmet kategorisi oluştur',
    description: 'Salon için yeni hizmet kategorisi tanımlar',
  })
  @ApiResponse({
    status: 201,
    description: 'Kategori başarıyla oluşturuldu',
  })
  @ApiResponse({
    status: 400,
    description: 'Geçersiz veri formatı',
  })
  @ApiResponse({
    status: 409,
    description: 'Aynı isimde kategori zaten mevcut',
  })
  create(@Body() createServiceCategoryDto: CreateServiceCategoryDto) {
    return this.serviceCategoryService.create(createServiceCategoryDto);
  }

  /**
   * Tüm kategorileri getirir
   */
  @Get()
  @Public()
  @ApiOperation({
    summary: 'Kategorileri listele',
    description: 'Filtreleme parametreleri ile kategorileri getirir',
  })
  @ApiQuery({
    name: 'isActive',
    required: false,
    description: 'Aktif kategorileri filtreleme',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Kategori adında arama',
  })
  @ApiResponse({
    status: 200,
    description: 'Kategoriler başarıyla getirildi',
  })
  findAll(@Query() query: ServiceCategoryQueryDto) {
    return this.serviceCategoryService.findAll(query);
  }

  /**
   * Aktif kategorileri getirir
   */
  @Get('active')
  @Public()
  @ApiOperation({
    summary: 'Aktif kategorileri listele',
    description: "Sadece aktif kategorileri getirir (cache'li)",
  })
  @ApiResponse({
    status: 200,
    description: 'Aktif kategoriler başarıyla getirildi',
  })
  findActive() {
    return this.serviceCategoryService.findActive();
  }

  /**
   * Kategori istatistiklerini getirir
   */
  @Get('statistics')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiOperation({
    summary: 'Kategori istatistikleri',
    description: 'Kategorilerle ilgili istatistikleri getirir',
  })
  @ApiResponse({
    status: 200,
    description: 'İstatistikler başarıyla getirildi',
    schema: {
      type: 'object',
      properties: {
        total: { type: 'number', description: 'Toplam kategori sayısı' },
        active: { type: 'number', description: 'Aktif kategori sayısı' },
        inactive: { type: 'number', description: 'Pasif kategori sayısı' },
        withServices: {
          type: 'number',
          description: 'Hizmeti olan kategori sayısı',
        },
        withoutServices: {
          type: 'number',
          description: 'Hizmeti olmayan kategori sayısı',
        },
      },
    },
  })
  getStatistics() {
    return this.serviceCategoryService.getStatistics();
  }

  /**
   * ID ile kategori getirir
   */
  @Get(':id')
  @Public()
  @ApiOperation({
    summary: 'Kategori detayı',
    description: 'ID ile belirli bir kategorinin detaylarını getirir',
  })
  @ApiParam({
    name: 'id',
    description: 'Kategori ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Kategori detayları getirildi',
  })
  @ApiResponse({
    status: 404,
    description: 'Kategori bulunamadı',
  })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.serviceCategoryService.findOne(id);
  }

  /**
   * Kategoriyi günceller
   */
  @Patch(':id')
  @Roles([UserRole.ADMIN])
  @ApiOperation({
    summary: 'Kategori güncelle',
    description: 'Mevcut kategoriyi günceller',
  })
  @ApiParam({
    name: 'id',
    description: 'Kategori ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Kategori başarıyla güncellendi',
  })
  @ApiResponse({
    status: 404,
    description: 'Kategori bulunamadı',
  })
  @ApiResponse({
    status: 409,
    description: 'Aynı isimde kategori zaten mevcut',
  })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateServiceCategoryDto: UpdateServiceCategoryDto,
  ) {
    return this.serviceCategoryService.update(id, updateServiceCategoryDto);
  }

  /**
   * Kategoriyi aktif/pasif yapar
   */
  @Patch(':id/toggle-active')
  @Roles([UserRole.ADMIN])
  @ApiOperation({
    summary: 'Kategori durumunu değiştir',
    description: 'Kategoriyi aktif veya pasif yapar',
  })
  @ApiParam({
    name: 'id',
    description: 'Kategori ID',
  })
  @ApiQuery({
    name: 'isActive',
    description: 'Aktif durumu (true/false)',
    example: true,
  })
  @ApiResponse({
    status: 200,
    description: 'Kategori durumu başarıyla değiştirildi',
  })
  @ApiResponse({
    status: 404,
    description: 'Kategori bulunamadı',
  })
  toggleActive(
    @Param('id', ParseIntPipe) id: number,
    @Query('isActive') isActive: string,
  ) {
    return this.serviceCategoryService.toggleActive(id, isActive === 'true');
  }

  /**
   * Kategoriyi siler
   */
  @Delete(':id')
  @Roles([UserRole.ADMIN])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Kategori sil',
    description: 'Mevcut kategoriyi siler (hizmeti yoksa)',
  })
  @ApiParam({
    name: 'id',
    description: 'Kategori ID',
  })
  @ApiResponse({
    status: 204,
    description: 'Kategori başarıyla silindi',
  })
  @ApiResponse({
    status: 404,
    description: 'Kategori bulunamadı',
  })
  @ApiResponse({
    status: 409,
    description: 'Kategoriyle ilişkili hizmetler var',
  })
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.serviceCategoryService.remove(id);
  }
}
