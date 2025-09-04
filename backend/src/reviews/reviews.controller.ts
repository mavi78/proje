import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  Request,
  ParseIntPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { ModerateReviewDto } from './dto/moderate-review.dto';
import { ReviewQueryDto } from './dto/review-query.dto';
import { ReviewEntity } from './entities/review.entity';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { ApiVersion } from '../common/decorators/api-version.decorator';
import { UserRole } from '@prisma/client';

/**
 * Review controller - müşteri değerlendirme API endpoint'leri
 * Bu controller review CRUD işlemleri ve moderasyon endpoint'lerini sağlar
 */
@ApiTags('reviews')
@Controller({ path: 'reviews', version: '1' })
@ApiVersion('1')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  /**
   * Yeni review oluşturur
   */
  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Yeni değerlendirme oluştur',
    description: 'Tamamlanmış randevu için müşteri değerlendirmesi oluşturur',
  })
  @ApiResponse({
    status: 201,
    description: 'Değerlendirme başarıyla oluşturuldu',
    type: ReviewEntity,
  })
  @ApiResponse({
    status: 400,
    description: 'Geçersiz veri veya randevu henüz tamamlanmamış',
  })
  @ApiResponse({
    status: 403,
    description: 'Bu randevu size ait değil',
  })
  @ApiResponse({
    status: 404,
    description: 'Randevu bulunamadı',
  })
  @ApiResponse({
    status: 409,
    description: 'Bu randevu için zaten değerlendirme yapılmış',
  })
  async create(
    @Request() req: any,
    @Body() createReviewDto: CreateReviewDto,
  ): Promise<ReviewEntity> {
    return this.reviewsService.create(req.user.sub, createReviewDto);
  }

  /**
   * Tüm review'ları listeler (Admin/Staff için)
   */
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Tüm değerlendirmeleri listele',
    description:
      'Admin ve staff için tüm değerlendirmeleri listeler (filtreleme ve sayfalama ile)',
  })
  @ApiQuery({ name: 'page', required: false, description: 'Sayfa numarası' })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Sayfa başına kayıt sayısı',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    description: 'Review durumu filtresi',
  })
  @ApiQuery({
    name: 'minRating',
    required: false,
    description: 'Minimum puan filtresi',
  })
  @ApiQuery({
    name: 'maxRating',
    required: false,
    description: 'Maksimum puan filtresi',
  })
  @ApiQuery({
    name: 'userId',
    required: false,
    description: 'Kullanıcı ID filtresi',
  })
  @ApiResponse({
    status: 200,
    description: 'Değerlendirmeler başarıyla getirildi',
  })
  async findAll(@Query() query: ReviewQueryDto) {
    return this.reviewsService.findAll(query);
  }

  /**
   * Onaylanmış review'ları listeler (Public endpoint)
   */
  @Get('approved')
  @Public()
  @ApiOperation({
    summary: 'Onaylanmış değerlendirmeleri listele',
    description:
      'Herkese açık - onaylanmış müşteri değerlendirmelerini listeler',
  })
  @ApiQuery({ name: 'page', required: false, description: 'Sayfa numarası' })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Sayfa başına kayıt sayısı',
  })
  @ApiQuery({
    name: 'minRating',
    required: false,
    description: 'Minimum puan filtresi',
  })
  @ApiQuery({
    name: 'maxRating',
    required: false,
    description: 'Maksimum puan filtresi',
  })
  @ApiResponse({
    status: 200,
    description: 'Onaylanmış değerlendirmeler başarıyla getirildi',
  })
  async findApproved(@Query() query: ReviewQueryDto) {
    return this.reviewsService.findApproved(query);
  }

  /**
   * Review istatistiklerini getirir
   */
  @Get('statistics')
  @Public()
  @ApiOperation({
    summary: 'Değerlendirme istatistikleri',
    description:
      'Genel değerlendirme istatistiklerini getirir (ortalama puan, dağılım vb.)',
  })
  @ApiResponse({
    status: 200,
    description: 'İstatistikler başarıyla getirildi',
  })
  async getStatistics() {
    return this.reviewsService.getStatistics();
  }

  /**
   * Kullanıcının kendi review'larını listeler
   */
  @Get('my-reviews')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Kendi değerlendirmelerimi listele',
    description: 'Giriş yapmış kullanıcının kendi değerlendirmelerini listeler',
  })
  @ApiQuery({ name: 'page', required: false, description: 'Sayfa numarası' })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Sayfa başına kayıt sayısı',
  })
  @ApiResponse({
    status: 200,
    description: 'Kullanıcının değerlendirmeleri başarıyla getirildi',
  })
  async findMyReviews(@Request() req: any, @Query() query: ReviewQueryDto) {
    return this.reviewsService.findByUser(req.user.sub, query);
  }

  /**
   * Belirli bir review'ı getirir
   */
  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Değerlendirme detayı',
    description: 'Belirli bir değerlendirmenin detaylarını getirir',
  })
  @ApiResponse({
    status: 200,
    description: 'Değerlendirme detayı başarıyla getirildi',
    type: ReviewEntity,
  })
  @ApiResponse({
    status: 404,
    description: 'Değerlendirme bulunamadı',
  })
  async findOne(@Param('id', ParseIntPipe) id: number): Promise<ReviewEntity> {
    return this.reviewsService.findOne(id);
  }

  /**
   * Review'ı günceller (sadece kendi review'ını güncelleyebilir)
   */
  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Değerlendirmeyi güncelle',
    description:
      'Kullanıcı kendi değerlendirmesini güncelleyebilir (henüz onaylanmamışsa)',
  })
  @ApiResponse({
    status: 200,
    description: 'Değerlendirme başarıyla güncellendi',
    type: ReviewEntity,
  })
  @ApiResponse({
    status: 400,
    description: 'Onaylanmış değerlendirmeler güncellenemez',
  })
  @ApiResponse({
    status: 403,
    description: 'Bu değerlendirmeyi güncelleme yetkiniz yok',
  })
  @ApiResponse({
    status: 404,
    description: 'Değerlendirme bulunamadı',
  })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: any,
    @Body() updateReviewDto: UpdateReviewDto,
  ): Promise<ReviewEntity> {
    return this.reviewsService.update(id, req.user.sub, updateReviewDto);
  }

  /**
   * Review'ı siler (sadece kendi review'ını silebilir)
   */
  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Değerlendirmeyi sil',
    description: 'Kullanıcı kendi değerlendirmesini silebilir',
  })
  @ApiResponse({
    status: 200,
    description: 'Değerlendirme başarıyla silindi',
  })
  @ApiResponse({
    status: 403,
    description: 'Bu değerlendirmeyi silme yetkiniz yok',
  })
  @ApiResponse({
    status: 404,
    description: 'Değerlendirme bulunamadı',
  })
  async remove(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: any,
  ): Promise<void> {
    return this.reviewsService.remove(id, req.user.sub);
  }

  /**
   * Review moderasyonu (Admin/Staff için)
   */
  @Patch(':id/moderate')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Değerlendirme moderasyonu',
    description:
      'Admin ve staff değerlendirmeleri onaylayabilir veya reddedebilir',
  })
  @ApiResponse({
    status: 200,
    description: 'Değerlendirme başarıyla modere edildi',
    type: ReviewEntity,
  })
  @ApiResponse({
    status: 404,
    description: 'Değerlendirme bulunamadı',
  })
  async moderate(
    @Param('id', ParseIntPipe) id: number,
    @Body() moderateReviewDto: ModerateReviewDto,
  ): Promise<ReviewEntity> {
    return this.reviewsService.moderate(id, moderateReviewDto);
  }
}
