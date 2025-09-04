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
import { AppointmentsService } from './appointments.service';
import { AvailabilityService } from './availability.service';
import { ApprovalService } from './approval.service';
import { ModificationService } from './modification.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';
import { AppointmentQueryDto } from './dto/appointment-query.dto';
import { RescheduleAppointmentDto } from './dto/reschedule-appointment.dto';
import { CancelAppointmentDto } from './dto/cancel-appointment.dto';
import { ReassignStaffDto } from './dto/reassign-staff.dto';
import {
  ModificationResultDto,
  ModificationHistoryDto,
} from './dto/modification-result.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { UserRole, AppointmentStatus } from '@prisma/client';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { ApiVersion } from '../common/decorators/api-version.decorator';

/**
 * Randevu controller'ı
 * Randevu yönetimi için HTTP endpoint'lerini sağlar
 */
@ApiTags('appointments')
@Controller({ path: 'appointments', version: '1' })
@ApiVersion('1')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AppointmentsController {
  constructor(
    private readonly appointmentsService: AppointmentsService,
    private readonly availabilityService: AvailabilityService,
    private readonly approvalService: ApprovalService,
    private readonly modificationService: ModificationService,
  ) {}

  /**
   * Tüm randevuları listeler (admin ve staff için)
   * Filtreleme ve pagination destekler
   */
  @Get()
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Randevu listesi (admin/staff)',
    description: 'Tüm randevuları listeler, filtreleme ve pagination destekler',
  })
  @ApiResponse({
    status: 200,
    description: 'Randevu listesi başarıyla getirildi',
  })
  @ApiResponse({
    status: 401,
    description: 'Yetkisiz erişim',
  })
  @ApiResponse({
    status: 403,
    description: 'Yetersiz yetki - sadece admin ve staff erişebilir',
  })
  async findAll(@Query() query: AppointmentQueryDto) {
    return this.appointmentsService.findAll(query);
  }

  /**
   * Yeni randevu oluşturur
   * Hem kayıtlı hem de kayıtsız müşteriler kullanabilir
   */
  @Post()
  @Public() // Kayıtsız müşteriler de randevu alabilir
  @ApiOperation({ summary: 'Yeni randevu oluştur' })
  @ApiResponse({ status: 201, description: 'Randevu başarıyla oluşturuldu' })
  @ApiResponse({ status: 400, description: 'Geçersiz veri' })
  @ApiResponse({ status: 409, description: 'Randevu çakışması' })
  async create(@Body() createAppointmentDto: CreateAppointmentDto) {
    return this.appointmentsService.create(createAppointmentDto);
  }

  /**
   * Takip numarası ile randevu sorgular
   * Herkese açık endpoint (kayıtsız müşteriler için)
   */
  @Get('track/:trackingNumber')
  @Public()
  @ApiOperation({ summary: 'Takip numarası ile randevu sorgula' })
  @ApiResponse({ status: 200, description: 'Randevu bilgileri getirildi' })
  @ApiResponse({ status: 404, description: 'Randevu bulunamadı' })
  async findByTrackingNumber(@Param('trackingNumber') trackingNumber: string) {
    return this.appointmentsService.findByTrackingNumber(trackingNumber);
  }

  /**
   * Bugünkü randevuları listeler (staff için)
   */
  @Get('today')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Bugünkü randevular' })
  @ApiResponse({ status: 200, description: 'Bugünkü randevular getirildi' })
  async getTodayAppointments() {
    const today = new Date();
    const startDate = today.toISOString().split('T')[0];
    const endDate = startDate;

    return this.appointmentsService.findAll({
      startDate,
      endDate,
      page: 1,
      limit: 100,
    });
  }

  /**
   * Bekleyen randevuları listeler (onay için)
   */
  @Get('pending')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Bekleyen randevular (onay için)' })
  @ApiResponse({ status: 200, description: 'Bekleyen randevular getirildi' })
  async getPendingAppointments() {
    return this.appointmentsService.findAll({
      status: AppointmentStatus.PENDING,
      page: 1,
      limit: 50,
    });
  }

  /**
   * ID ile randevu detayını getirir
   */
  @Get(':id')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Randevu detayı' })
  @ApiResponse({ status: 200, description: 'Randevu detayı getirildi' })
  @ApiResponse({ status: 404, description: 'Randevu bulunamadı' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.appointmentsService.findOne(id);
  }

  /**
   * Randevu günceller
   */
  @Patch(':id')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Randevu güncelle' })
  @ApiResponse({ status: 200, description: 'Randevu başarıyla güncellendi' })
  @ApiResponse({ status: 404, description: 'Randevu bulunamadı' })
  @ApiResponse({ status: 409, description: 'Randevu çakışması' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateAppointmentDto: UpdateAppointmentDto,
  ) {
    return this.appointmentsService.update(id, updateAppointmentDto);
  }

  /**
   * Randevu durumunu günceller
   */
  @Patch(':id/status')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Randevu durumunu güncelle' })
  @ApiResponse({ status: 200, description: 'Randevu durumu güncellendi' })
  @ApiResponse({ status: 404, description: 'Randevu bulunamadı' })
  async updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body('status') status: AppointmentStatus,
  ) {
    return this.appointmentsService.updateStatus(id, status);
  }

  /**
   * Randevu onaylar
   */
  @Patch(':id/approve')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Randevu onayla' })
  @ApiResponse({ status: 200, description: 'Randevu onaylandı' })
  @ApiResponse({ status: 404, description: 'Randevu bulunamadı' })
  async approveAppointment(@Param('id', ParseIntPipe) id: number) {
    return this.appointmentsService.updateStatus(
      id,
      AppointmentStatus.CONFIRMED,
    );
  }

  /**
   * Randevu iptal eder
   */
  @Patch(':id/cancel')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Randevu iptal et' })
  @ApiResponse({ status: 200, description: 'Randevu iptal edildi' })
  @ApiResponse({ status: 404, description: 'Randevu bulunamadı' })
  async cancelAppointment(@Param('id', ParseIntPipe) id: number) {
    return this.appointmentsService.updateStatus(
      id,
      AppointmentStatus.CANCELLED,
    );
  }

  /**
   * Randevu tamamlar
   */
  @Patch(':id/complete')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Randevu tamamla' })
  @ApiResponse({ status: 200, description: 'Randevu tamamlandı' })
  @ApiResponse({ status: 404, description: 'Randevu bulunamadı' })
  async completeAppointment(@Param('id', ParseIntPipe) id: number) {
    return this.appointmentsService.updateStatus(
      id,
      AppointmentStatus.COMPLETED,
    );
  }

  /**
   * Randevu siler (sadece admin)
   */
  @Delete(':id')
  @Roles([UserRole.ADMIN])
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Randevu sil (sadece admin)' })
  @ApiResponse({ status: 204, description: 'Randevu başarıyla silindi' })
  @ApiResponse({ status: 404, description: 'Randevu bulunamadı' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.appointmentsService.remove(id);
  }

  // ============ AVAILABILITY ENDPOINTS ============

  /**
   * Mevcut zaman dilimlerini getirir
   */
  @Get('availability/slots')
  @Public()
  @ApiOperation({ summary: 'Mevcut zaman dilimleri' })
  @ApiResponse({ status: 200, description: 'Zaman dilimleri getirildi' })
  async getAvailableSlots(
    @Query('serviceId', ParseIntPipe) serviceId: number,
    @Query('date') date: string,
    @Query('staffId') staffId?: number,
  ) {
    return this.availabilityService.getAvailableTimeSlots(
      date,
      serviceId,
      staffId ? parseInt(staffId.toString()) : undefined,
    );
  }

  /**
   * Çalışan kapasitesi bilgilerini getirir
   */
  @Get('availability/capacity')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Çalışan kapasite bilgileri' })
  @ApiResponse({ status: 200, description: 'Kapasite bilgileri getirildi' })
  async getStaffCapacity(
    @Query('date') date: string,
    @Query('serviceId', ParseIntPipe) serviceId: number,
  ) {
    return this.availabilityService.getStaffCapacities(date, serviceId);
  }

  /**
   * Çakışma kontrolü yapar
   */
  @Get('availability/conflict-check')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Çakışma kontrolü' })
  @ApiResponse({ status: 200, description: 'Çakışma kontrolü tamamlandı' })
  async checkConflict(
    @Query('appointmentDate') appointmentDate: string,
    @Query('duration', ParseIntPipe) duration: number,
    @Query('staffId') staffId?: number,
    @Query('excludeAppointmentId') excludeAppointmentId?: number,
  ) {
    const conflicts = await this.availabilityService.detectConflicts(
      new Date(appointmentDate),
      duration,
      staffId ? parseInt(staffId.toString()) : undefined,
      excludeAppointmentId
        ? parseInt(excludeAppointmentId.toString())
        : undefined,
    );

    return { hasConflict: conflicts.length > 0, conflicts };
  }

  /**
   * Otomatik çalışan ataması yapar
   */
  @Post('availability/assign-staff')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Otomatik çalışan ataması' })
  @ApiResponse({ status: 200, description: 'Çalışan atandı' })
  async assignOptimalStaff(
    @Body('appointmentDate') appointmentDate: string,
    @Body('serviceId', ParseIntPipe) serviceId: number,
  ) {
    // Basit implementasyon - ilk müsait çalışanı bul
    const staffCapacities = await this.availabilityService.getStaffCapacities(
      appointmentDate,
      serviceId,
    );

    // En az kullanılan kapasiteye sahip çalışanı bul
    const availableStaff = staffCapacities
      .filter((staff) => staff.staff.isActive && staff.remainingCapacity > 0)
      .sort((a, b) => b.remainingCapacity - a.remainingCapacity)[0];

    return { assignedStaffId: availableStaff?.staffId || null };
  }

  // ============ APPROVAL ENDPOINTS ============

  /**
   * Randevu onaylar (gelişmiş)
   */
  @Patch(':id/approve-advanced')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Randevu onayla (gelişmiş)' })
  @ApiResponse({ status: 200, description: 'Randevu onaylandı' })
  async approveAppointmentAdvanced(
    @Param('id', ParseIntPipe) id: number,
    @Body('approverId', ParseIntPipe) approverId: number,
    @Body('overrideConflicts') overrideConflicts: boolean = false,
    @Body('reason') reason?: string,
  ) {
    return this.approvalService.approveAppointment(
      id,
      approverId,
      overrideConflicts,
      reason,
    );
  }

  /**
   * Randevu reddeder
   */
  @Patch(':id/reject')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Randevu reddet' })
  @ApiResponse({ status: 200, description: 'Randevu reddedildi' })
  async rejectAppointment(
    @Param('id', ParseIntPipe) id: number,
    @Body('approverId', ParseIntPipe) approverId: number,
    @Body('reason') reason?: string,
  ) {
    return this.approvalService.rejectAppointment(id, approverId, reason);
  }

  /**
   * Toplu onay/red işlemi
   */
  @Post('batch-approval')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Toplu onay/red işlemi' })
  @ApiResponse({ status: 200, description: 'Toplu işlem tamamlandı' })
  async batchApproval(
    @Body('appointmentIds') appointmentIds: number[],
    @Body('action') action: 'approve' | 'reject',
    @Body('approverId', ParseIntPipe) approverId: number,
    @Body('reason') reason?: string,
    @Body('overrideConflicts') overrideConflicts: boolean = false,
  ) {
    return this.approvalService.batchApproval(
      {
        appointmentIds,
        action,
        reason,
        overrideConflicts,
      },
      approverId,
    );
  }

  /**
   * Onay geçmişini getirir
   */
  @Get('approval-history')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Onay geçmişi' })
  @ApiResponse({ status: 200, description: 'Onay geçmişi getirildi' })
  async getApprovalHistory(
    @Query('appointmentId') appointmentId?: number,
    @Query('approverId') approverId?: number,
    @Query('limit') limit: number = 50,
  ) {
    return this.approvalService.getApprovalHistory(
      appointmentId ? parseInt(appointmentId.toString()) : undefined,
      approverId ? parseInt(approverId.toString()) : undefined,
      limit,
    );
  }

  /**
   * Bekleyen randevuları getirir (onay için)
   */
  @Get('pending-for-approval')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Onay bekleyen randevular' })
  @ApiResponse({ status: 200, description: 'Bekleyen randevular getirildi' })
  async getPendingForApproval(
    @Query('staffId') staffId?: number,
    @Query('limit') limit: number = 20,
  ) {
    return this.approvalService.getPendingAppointments(
      staffId ? parseInt(staffId.toString()) : undefined,
      limit,
    );
  }

  /**
   * Onay istatistiklerini getirir
   */
  @Get('approval-stats')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Onay istatistikleri' })
  @ApiResponse({ status: 200, description: 'İstatistikler getirildi' })
  async getApprovalStats(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.approvalService.getApprovalStats(
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined,
    );
  }

  // ============ MODIFICATION ENDPOINTS ============

  /**
   * Randevu yeniden planlar
   */
  @Patch(':id/reschedule')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Randevu yeniden planla' })
  @ApiResponse({
    status: 200,
    description: 'Randevu yeniden planlandı',
    type: ModificationResultDto,
  })
  @ApiResponse({ status: 400, description: 'Geçersiz veri' })
  @ApiResponse({ status: 404, description: 'Randevu bulunamadı' })
  @ApiResponse({ status: 409, description: 'Çakışma tespit edildi' })
  async rescheduleAppointment(
    @Param('id', ParseIntPipe) id: number,
    @Body() rescheduleDto: RescheduleAppointmentDto,
  ) {
    return this.modificationService.rescheduleAppointment(
      id,
      {
        newDate: rescheduleDto.newDate,
        newStaffId: rescheduleDto.newStaffId,
        reason: rescheduleDto.reason,
        notifyCustomer: rescheduleDto.notifyCustomer,
      },
      rescheduleDto.modifierId || 1, // Default modifier ID (should come from auth context)
    );
  }

  /**
   * Randevu iptal eder (gelişmiş)
   */
  @Patch(':id/cancel-advanced')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Randevu iptal et (gelişmiş)' })
  @ApiResponse({
    status: 200,
    description: 'Randevu iptal edildi',
    type: ModificationResultDto,
  })
  @ApiResponse({ status: 400, description: 'Geçersiz işlem' })
  @ApiResponse({ status: 404, description: 'Randevu bulunamadı' })
  async cancelAppointmentAdvanced(
    @Param('id', ParseIntPipe) id: number,
    @Body() cancelDto: CancelAppointmentDto,
  ) {
    return this.modificationService.cancelAppointment(
      id,
      {
        reason: cancelDto.reason,
        refundAmount: cancelDto.refundAmount,
        notifyCustomer: cancelDto.notifyCustomer,
      },
      cancelDto.modifierId || 1, // Default modifier ID (should come from auth context)
    );
  }

  /**
   * Çalışan yeniden atar
   */
  @Patch(':id/reassign-staff')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Çalışan yeniden ata' })
  @ApiResponse({
    status: 200,
    description: 'Çalışan yeniden atandı',
    type: ModificationResultDto,
  })
  @ApiResponse({ status: 400, description: 'Geçersiz çalışan' })
  @ApiResponse({ status: 404, description: 'Randevu bulunamadı' })
  @ApiResponse({ status: 409, description: 'Çalışan çakışması' })
  async reassignStaff(
    @Param('id', ParseIntPipe) id: number,
    @Body() reassignDto: ReassignStaffDto,
  ) {
    return this.modificationService.reassignStaff(
      id,
      {
        newStaffId: reassignDto.newStaffId,
        reason: reassignDto.reason,
        notifyCustomer: reassignDto.notifyCustomer,
      },
      reassignDto.modifierId || 1, // Default modifier ID (should come from auth context)
    );
  }

  /**
   * Değişiklik geçmişini getirir
   */
  @Get('modification-history')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Değişiklik geçmişi' })
  @ApiResponse({
    status: 200,
    description: 'Değişiklik geçmişi getirildi',
    type: [ModificationHistoryDto],
  })
  async getModificationHistory(
    @Query('appointmentId') appointmentId?: number,
    @Query('modifierId') modifierId?: number,
    @Query('limit') limit: number = 50,
  ) {
    return this.modificationService.getModificationHistory(
      appointmentId ? parseInt(appointmentId.toString()) : undefined,
      modifierId ? parseInt(modifierId.toString()) : undefined,
      limit,
    );
  }
}
