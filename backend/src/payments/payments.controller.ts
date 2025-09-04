import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
  HttpStatus,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { PaymentCalculationDto } from './dto/payment-calculation.dto';
import {
  PaymentResponseDto,
  PaymentCalculationResponseDto,
} from './dto/payment-response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole, PaymentStatus } from '@prisma/client';
import { ApiVersion } from '../common/decorators/api-version.decorator';
import { GetUser } from '../auth/decorators/get-user.decorator';

/**
 * Ödeme işleme controller'ı
 * Ödeme hesaplamaları, işlemleri ve geçmişi için API endpoint'leri
 */
@ApiTags('payments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller({ path: 'payments', version: '1' })
@ApiVersion('1')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  /**
   * Ödeme tutarını hesaplar
   */
  @Post('calculate')
  @ApiOperation({
    summary: 'Ödeme tutarını hesaplar',
    description:
      'Seçilen hizmetler ve indirimler için toplam ödeme tutarını hesaplar',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Ödeme hesaplaması başarılı',
    type: PaymentCalculationResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Geçersiz veriler',
  })
  async calculatePayment(
    @Body(ValidationPipe) calculationDto: PaymentCalculationDto,
  ): Promise<PaymentCalculationResponseDto> {
    return this.paymentsService.calculatePayment(calculationDto);
  }

  /**
   * Yeni ödeme kaydı oluşturur
   */
  @Post()
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiOperation({
    summary: 'Yeni ödeme kaydı oluşturur',
    description: 'Tamamlanmış randevu için ödeme kaydı oluşturur',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Ödeme kaydı başarıyla oluşturuldu',
    type: PaymentResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Geçersiz veriler veya randevu durumu',
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Bu randevu için zaten ödeme kaydı mevcut',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Randevu bulunamadı',
  })
  async createPayment(
    @Body(ValidationPipe) createPaymentDto: CreatePaymentDto,
  ): Promise<PaymentResponseDto> {
    return this.paymentsService.createPayment(createPaymentDto);
  }

  /**
   * Tüm ödemeleri getirir (admin/staff)
   */
  @Get()
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiOperation({
    summary: 'Tüm ödemeleri getirir',
    description: 'Sayfalama ve filtreleme ile tüm ödeme kayıtlarını getirir',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    description: 'Sayfa numarası',
    example: 1,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Sayfa başına kayıt sayısı',
    example: 10,
  })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: PaymentStatus,
    description: 'Ödeme durumu filtresi',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Ödeme listesi başarıyla getirildi',
  })
  async findAllPayments(
    @Query('page', new ParseIntPipe({ optional: true })) page: number = 1,
    @Query('limit', new ParseIntPipe({ optional: true })) limit: number = 10,
    @Query('status') status?: PaymentStatus,
  ) {
    return this.paymentsService.findAllPayments(page, limit, status);
  }

  /**
   * ID'ye göre ödeme kaydını getirir
   */
  @Get(':id')
  @ApiOperation({
    summary: "ID'ye göre ödeme kaydını getirir",
    description: "Belirtilen ID'ye sahip ödeme kaydının detaylarını getirir",
  })
  @ApiParam({
    name: 'id',
    description: "Ödeme ID'si",
    example: 1,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Ödeme kaydı başarıyla getirildi',
    type: PaymentResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Ödeme kaydı bulunamadı',
  })
  async findPaymentById(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<PaymentResponseDto> {
    return this.paymentsService.findPaymentById(id);
  }

  /**
   * Randevu ID'sine göre ödeme kaydını getirir
   */
  @Get('appointment/:appointmentId')
  @ApiOperation({
    summary: "Randevu ID'sine göre ödeme kaydını getirir",
    description: 'Belirtilen randevu için ödeme kaydını getirir',
  })
  @ApiParam({
    name: 'appointmentId',
    description: "Randevu ID'si",
    example: 1,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Ödeme kaydı başarıyla getirildi',
    type: PaymentResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Bu randevu için ödeme kaydı bulunamadı',
  })
  async findPaymentByAppointmentId(
    @Param('appointmentId', ParseIntPipe) appointmentId: number,
  ): Promise<PaymentResponseDto> {
    return this.paymentsService.findPaymentByAppointmentId(appointmentId);
  }

  /**
   * Ödeme kaydını günceller
   */
  @Put(':id')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiOperation({
    summary: 'Ödeme kaydını günceller',
    description: "Mevcut ödeme kaydını günceller (durum, işlem ID'si vb.)",
  })
  @ApiParam({
    name: 'id',
    description: "Ödeme ID'si",
    example: 1,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Ödeme kaydı başarıyla güncellendi',
    type: PaymentResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Geçersiz veriler',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Ödeme kaydı bulunamadı',
  })
  async updatePayment(
    @Param('id', ParseIntPipe) id: number,
    @Body(ValidationPipe) updatePaymentDto: UpdatePaymentDto,
  ): Promise<PaymentResponseDto> {
    return this.paymentsService.updatePayment(id, updatePaymentDto);
  }

  /**
   * Kullanıcının ödeme geçmişini getirir
   */
  @Get('user/history')
  @ApiOperation({
    summary: 'Kullanıcının ödeme geçmişini getirir',
    description: 'Giriş yapmış kullanıcının ödeme geçmişini getirir',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    description: 'Sayfa numarası',
    example: 1,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Sayfa başına kayıt sayısı',
    example: 10,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Ödeme geçmişi başarıyla getirildi',
  })
  async getUserPaymentHistory(
    @GetUser('id') userId: number,
    @Query('page', new ParseIntPipe({ optional: true })) page: number = 1,
    @Query('limit', new ParseIntPipe({ optional: true })) limit: number = 10,
  ) {
    return this.paymentsService.getUserPaymentHistory(userId, page, limit);
  }

  /**
   * Belirli kullanıcının ödeme geçmişini getirir (admin/staff)
   */
  @Get('user/:userId/history')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiOperation({
    summary: 'Belirli kullanıcının ödeme geçmişini getirir',
    description:
      'Admin/staff için belirli kullanıcının ödeme geçmişini getirir',
  })
  @ApiParam({
    name: 'userId',
    description: "Kullanıcı ID'si",
    example: 1,
  })
  @ApiQuery({
    name: 'page',
    required: false,
    description: 'Sayfa numarası',
    example: 1,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Sayfa başına kayıt sayısı',
    example: 10,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Kullanıcı ödeme geçmişi başarıyla getirildi',
  })
  async getSpecificUserPaymentHistory(
    @Param('userId', ParseIntPipe) userId: number,
    @Query('page', new ParseIntPipe({ optional: true })) page: number = 1,
    @Query('limit', new ParseIntPipe({ optional: true })) limit: number = 10,
  ) {
    return this.paymentsService.getUserPaymentHistory(userId, page, limit);
  }

  /**
   * Ödeme istatistiklerini getirir
   */
  @Get('statistics/overview')
  @Roles([UserRole.ADMIN])
  @ApiOperation({
    summary: 'Ödeme istatistiklerini getirir',
    description: 'Admin için ödeme istatistikleri ve raporları getirir',
  })
  @ApiQuery({
    name: 'startDate',
    required: false,
    description: 'Başlangıç tarihi (ISO format)',
    example: '2024-01-01T00:00:00Z',
  })
  @ApiQuery({
    name: 'endDate',
    required: false,
    description: 'Bitiş tarihi (ISO format)',
    example: '2024-12-31T23:59:59Z',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Ödeme istatistikleri başarıyla getirildi',
  })
  async getPaymentStatistics(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;

    return this.paymentsService.getPaymentStatistics(start, end);
  }
}
