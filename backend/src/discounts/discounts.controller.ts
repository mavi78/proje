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
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { DiscountsService } from './discounts.service';
import {
  CreateDiscountDto,
  UpdateDiscountDto,
  ValidateDiscountDto,
  DiscountApplicationResultDto,
} from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { ApiVersion } from '../common/decorators/api-version.decorator';

/**
 * İndirim yönetimi controller'ı
 * İndirim CRUD işlemleri ve doğrulama endpoint'lerini sağlar
 */
@ApiTags('discounts')
@Controller({ path: 'discounts', version: '1' })
@ApiVersion('1')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class DiscountsController {
  constructor(private readonly discountsService: DiscountsService) {}

  /**
   * Yeni indirim oluşturur
   * Sadece admin kullanıcıları erişebilir
   */
  @Post()
  @Roles([UserRole.ADMIN])
  @ApiOperation({
    summary: 'Yeni indirim oluştur',
    description:
      'Yeni bir indirim kampanyası oluşturur. Sadece admin kullanıcıları erişebilir.',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'İndirim başarıyla oluşturuldu',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Geçersiz veri - validasyon hatası',
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'İndirim kodu zaten kullanılmaktadır',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Yetkisiz erişim',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Yetkisiz - sadece admin erişebilir',
  })
  async create(@Body() createDiscountDto: CreateDiscountDto) {
    return this.discountsService.create(createDiscountDto);
  }

  /**
   * Tüm indirimleri listeler (sayfalama ile)
   * Admin ve staff kullanıcıları erişebilir
   */
  @Get()
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiOperation({
    summary: 'İndirimleri listele',
    description:
      'Tüm indirimleri sayfalama ile listeler. Admin ve staff kullanıcıları erişebilir.',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    description: "Sayfa numarası (1'den başlar)",
    example: 1,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Sayfa başına kayıt sayısı',
    example: 10,
  })
  @ApiQuery({
    name: 'isActive',
    required: false,
    description: 'Aktif duruma göre filtreleme',
    example: true,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'İndirimler başarıyla listelendi',
  })
  async findAll(
    @Query('page', new ParseIntPipe({ optional: true })) page?: number,
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
    @Query('isActive') isActive?: string,
  ) {
    const isActiveBool =
      isActive === 'true' ? true : isActive === 'false' ? false : undefined;
    return this.discountsService.findAll(page, limit, isActiveBool);
  }

  /**
   * Aktif indirimleri listeler
   * Tüm kullanıcılar erişebilir (public endpoint değil ama authenticated)
   */
  @Get('active')
  @Roles([UserRole.ADMIN, UserRole.STAFF, UserRole.CUSTOMER])
  @ApiOperation({
    summary: 'Aktif indirimleri listele',
    description: 'Şu anda geçerli olan aktif indirimleri listeler.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Aktif indirimler başarıyla listelendi',
  })
  async getActiveDiscounts() {
    return this.discountsService.getActiveDiscounts();
  }

  /**
   * İndirim kodunu doğrular ve uygular
   * Tüm kullanıcılar erişebilir
   */
  @Post('validate')
  @Roles([UserRole.ADMIN, UserRole.STAFF, UserRole.CUSTOMER])
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'İndirim kodunu doğrula',
    description:
      'İndirim kodunun geçerliliğini kontrol eder ve indirim tutarını hesaplar.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'İndirim kodu doğrulandı',
    type: DiscountApplicationResultDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Geçersiz veri',
  })
  async validateDiscount(@Body() validateDiscountDto: ValidateDiscountDto) {
    return this.discountsService.validateAndApplyDiscount(validateDiscountDto);
  }

  /**
   * ID'ye göre indirim detayını getirir
   * Admin ve staff kullanıcıları erişebilir
   */
  @Get(':id')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiOperation({
    summary: 'İndirim detayını getir',
    description: "Belirtilen ID'ye sahip indirimin detaylarını getirir.",
  })
  @ApiParam({
    name: 'id',
    description: "İndirim ID'si",
    example: 1,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'İndirim detayları başarıyla getirildi',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'İndirim bulunamadı',
  })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.discountsService.findOne(id);
  }

  /**
   * İndirim kullanım istatistiklerini getirir
   * Admin kullanıcıları erişebilir
   */
  @Get(':id/statistics')
  @Roles([UserRole.ADMIN])
  @ApiOperation({
    summary: 'İndirim istatistiklerini getir',
    description: 'Belirtilen indirimin kullanım istatistiklerini getirir.',
  })
  @ApiParam({
    name: 'id',
    description: "İndirim ID'si",
    example: 1,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'İstatistikler başarıyla getirildi',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'İndirim bulunamadı',
  })
  async getStatistics(@Param('id', ParseIntPipe) id: number) {
    return this.discountsService.getUsageStatistics(id);
  }

  /**
   * İndirimi günceller
   * Sadece admin kullanıcıları erişebilir
   */
  @Patch(':id')
  @Roles([UserRole.ADMIN])
  @ApiOperation({
    summary: 'İndirimi güncelle',
    description:
      "Belirtilen ID'ye sahip indirimi günceller. Sadece admin kullanıcıları erişebilir.",
  })
  @ApiParam({
    name: 'id',
    description: "İndirim ID'si",
    example: 1,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'İndirim başarıyla güncellendi',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Geçersiz veri - validasyon hatası',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'İndirim bulunamadı',
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'İndirim kodu zaten kullanılmaktadır',
  })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDiscountDto: UpdateDiscountDto,
  ) {
    return this.discountsService.update(id, updateDiscountDto);
  }

  /**
   * İndirimi siler
   * Sadece admin kullanıcıları erişebilir
   */
  @Delete(':id')
  @Roles([UserRole.ADMIN])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'İndirimi sil',
    description:
      "Belirtilen ID'ye sahip indirimi siler. Kullanımda olan indirimler silinemez.",
  })
  @ApiParam({
    name: 'id',
    description: "İndirim ID'si",
    example: 1,
  })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'İndirim başarıyla silindi',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'İndirim bulunamadı',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'İndirim kullanımda olduğu için silinemez',
  })
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.discountsService.remove(id);
  }
}
