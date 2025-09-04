import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
  Request,
  Query,
  ParseBoolPipe,
  HttpStatus,
  HttpException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { StaffService } from './staff.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CreateStaffDto } from './dto/create-staff.dto';
import { UpdateStaffDto } from './dto/update-staff.dto';
import { WorkingHoursDto, BlockAvailabilityDto } from './dto/working-hours.dto';
import { UserRole } from '@prisma/client';
import { ApiVersion } from '../common/decorators/api-version.decorator';
import type { AuthenticatedRequest } from '../auth/interfaces/request.interface';

/**
 * Staff Controller - Çalışan yönetimi endpoint'lerini yönetir
 * Çalışan CRUD operasyonları ve çalışan özel işlemleri
 */
@ApiTags('staff')
@ApiBearerAuth()
@Controller({ path: 'staff', version: '1' })
@ApiVersion('1')
@UseGuards(JwtAuthGuard, RolesGuard)
export class StaffController {
  constructor(private staffService: StaffService) {}

  /**
   * Tüm çalışanları listeler (admin için)
   * GET /staff
   */
  @Get()
  @Roles([UserRole.ADMIN])
  @ApiOperation({ summary: 'Tüm çalışanları listeler' })
  @ApiResponse({
    status: 200,
    description: 'Çalışan listesi başarıyla getirildi',
  })
  @ApiResponse({ status: 401, description: 'Yetkisiz erişim' })
  @ApiResponse({ status: 403, description: 'Yetki yetersiz' })
  async findAll(
    @Query('isActive', new ParseBoolPipe({ optional: true }))
    isActive?: boolean,
  ) {
    return this.staffService.findAll(isActive);
  }

  /**
   * Çalışan dashboard verilerini getirir (çalışan kendi verileri veya admin)
   * GET /staff/dashboard
   */
  @Get('dashboard')
  @Roles([UserRole.STAFF, UserRole.ADMIN])
  @ApiOperation({
    summary: 'Çalışan dashboard verileri',
    description:
      'Çalışanın kendi dashboard verilerini getirir (admin için staff ID gerekli)',
  })
  @ApiResponse({
    status: 200,
    description: 'Dashboard verileri başarıyla getirildi',
  })
  @ApiResponse({
    status: 403,
    description: 'Yetersiz yetki',
  })
  @ApiResponse({
    status: 404,
    description: 'Çalışan kaydı bulunamadı',
  })
  async getDashboard(@Request() req: AuthenticatedRequest) {
    let staffId: number;

    if (req.user.role === UserRole.ADMIN) {
      // Admin ise query parameter'dan staffId al
      // Bu endpoint'i admin panelinde kullanabilir
      throw new Error(
        'Admin için staff ID gerekli. /staff/:id/dashboard kullanın.',
      );
    } else {
      // Çalışan ise kendi verilerini getir
      const staff = await this.staffService.findByUserId(req.user.id);
      if (!staff) {
        throw new Error('Çalışan kaydı bulunamadı');
      }
      staffId = staff.id;
    }

    return this.staffService.getDashboardData(staffId);
  }

  /**
   * ID'ye göre çalışan getirir
   * GET /staff/:id
   */
  @Get(':id')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiOperation({
    summary: 'Çalışan detayını getir',
    description:
      'ID ile çalışan detaylarını getirir (admin tüm çalışanları, staff sadece kendini)',
  })
  @ApiResponse({
    status: 200,
    description: 'Çalışan detayları başarıyla getirildi',
  })
  @ApiResponse({
    status: 403,
    description: 'Bu çalışan bilgilerine erişim yetkiniz yok',
  })
  @ApiResponse({
    status: 404,
    description: 'Çalışan bulunamadı',
  })
  async findOne(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: AuthenticatedRequest,
  ) {
    // Çalışan sadece kendi bilgilerini görebilir, admin herkesi görebilir
    if (req.user.role === UserRole.STAFF) {
      const staff = await this.staffService.findByUserId(req.user.id);
      if (!staff || staff.id !== id) {
        throw new Error('Bu çalışan bilgilerine erişim yetkiniz yok');
      }
    }

    const staff = await this.staffService.findOne(id);
    if (!staff) {
      throw new Error('Çalışan bulunamadı');
    }

    return staff;
  }

  /**
   * Belirli çalışanın dashboard verilerini getirir (admin için)
   * GET /staff/:id/dashboard
   */
  @Get(':id/dashboard')
  @Roles([UserRole.ADMIN])
  @ApiOperation({
    summary: 'Çalışan dashboard verileri (admin)',
    description:
      'Belirli bir çalışanın dashboard verilerini getirir (sadece admin)',
  })
  @ApiResponse({
    status: 200,
    description: 'Dashboard verileri başarıyla getirildi',
  })
  @ApiResponse({
    status: 403,
    description: 'Yetersiz yetki - sadece admin erişebilir',
  })
  @ApiResponse({
    status: 404,
    description: 'Çalışan bulunamadı',
  })
  async getStaffDashboard(@Param('id', ParseIntPipe) id: number) {
    return this.staffService.getDashboardData(id);
  }

  /**
   * Yeni çalışan oluşturur (sadece admin)
   * POST /staff
   */
  @Post()
  @Roles([UserRole.ADMIN])
  @ApiOperation({
    summary: 'Yeni çalışan oluştur',
    description: 'Sisteme yeni çalışan ekler (sadece admin)',
  })
  @ApiResponse({
    status: 201,
    description: 'Çalışan başarıyla oluşturuldu',
  })
  @ApiResponse({
    status: 400,
    description: 'Geçersiz veri',
  })
  @ApiResponse({
    status: 403,
    description: 'Yetersiz yetki - sadece admin erişebilir',
  })
  async create(@Body() createStaffDto: CreateStaffDto) {
    return this.staffService.create(createStaffDto);
  }

  /**
   * Çalışan bilgilerini günceller (admin veya kendi bilgileri)
   * PUT /staff/:id
   */
  @Put(':id')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiOperation({
    summary: 'Çalışan bilgilerini güncelle',
    description:
      'Çalışan bilgilerini günceller (admin tüm çalışanları, staff sadece kendini)',
  })
  @ApiResponse({
    status: 200,
    description: 'Çalışan bilgileri başarıyla güncellendi',
  })
  @ApiResponse({
    status: 400,
    description: 'Geçersiz veri',
  })
  @ApiResponse({
    status: 403,
    description: 'Bu çalışan bilgilerini güncelleme yetkiniz yok',
  })
  @ApiResponse({
    status: 404,
    description: 'Çalışan bulunamadı',
  })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateStaffDto: UpdateStaffDto,
    @Request() req: AuthenticatedRequest,
  ) {
    // Çalışan sadece kendi bilgilerini güncelleyebilir
    if (req.user.role === UserRole.STAFF) {
      const staff = await this.staffService.findByUserId(req.user.id);
      if (!staff || staff.id !== id) {
        throw new Error('Bu çalışan bilgilerini güncelleme yetkiniz yok');
      }
    }

    return this.staffService.update(id, updateStaffDto);
  }

  /**
   * Çalışanı siler (sadece admin)
   * DELETE /staff/:id
   */
  @Delete(':id')
  @Roles([UserRole.ADMIN])
  @ApiOperation({
    summary: 'Çalışanı sil',
    description: 'Çalışanı sistemden siler (sadece admin)',
  })
  @ApiResponse({
    status: 200,
    description: 'Çalışan başarıyla silindi',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'Çalışan başarıyla silindi' },
      },
    },
  })
  @ApiResponse({
    status: 403,
    description: 'Yetersiz yetki - sadece admin erişebilir',
  })
  @ApiResponse({
    status: 404,
    description: 'Çalışan bulunamadı',
  })
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.staffService.remove(id);
    return { message: 'Çalışan başarıyla silindi' };
  }

  /**
   * Çalışanın müsaitlik durumunu bloke eder
   * POST /staff/:id/block-availability
   */
  @Post(':id/block-availability')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiOperation({ summary: 'Çalışanın müsaitlik durumunu bloke eder' })
  @ApiResponse({ status: 201, description: 'Müsaitlik başarıyla bloke edildi' })
  @ApiResponse({ status: 400, description: 'Geçersiz veri' })
  @ApiResponse({ status: 404, description: 'Çalışan bulunamadı' })
  @ApiResponse({ status: 409, description: 'Çakışan randevular mevcut' })
  async blockAvailability(
    @Param('id', ParseIntPipe) id: number,
    @Body() blockData: BlockAvailabilityDto,
    @Request() req: AuthenticatedRequest,
  ) {
    // Çalışan sadece kendi müsaitliğini bloke edebilir
    if (req.user.role === UserRole.STAFF) {
      const staff = await this.staffService.findByUserId(req.user.id);
      if (!staff || staff.id !== id) {
        throw new Error('Bu çalışanın müsaitliğini bloke etme yetkiniz yok');
      }
    }

    return this.staffService.blockAvailability(
      id,
      new Date(blockData.startDate),
      new Date(blockData.endDate),
      blockData.reason,
    );
  }

  /**
   * Çalışanın çalışma saatlerini ayarlar
   * POST /staff/:id/working-hours
   */
  @Post(':id/working-hours')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiOperation({ summary: 'Çalışanın çalışma saatlerini ayarlar' })
  @ApiResponse({
    status: 201,
    description: 'Çalışma saatleri başarıyla ayarlandı',
  })
  @ApiResponse({ status: 400, description: 'Geçersiz veri' })
  @ApiResponse({ status: 404, description: 'Çalışan bulunamadı' })
  async setWorkingHours(
    @Param('id', ParseIntPipe) id: number,
    @Body() workingHoursData: WorkingHoursDto,
    @Request() req: AuthenticatedRequest,
  ) {
    // Çalışan sadece kendi çalışma saatlerini ayarlayabilir
    if (req.user.role === UserRole.STAFF) {
      const staff = await this.staffService.findByUserId(req.user.id);
      if (!staff || staff.id !== id) {
        throw new HttpException(
          'Bu çalışanın çalışma saatlerini ayarlama yetkiniz yok',
          HttpStatus.FORBIDDEN,
        );
      }
    }

    return this.staffService.setWorkingHours(
      id,
      workingHoursData.dayOfWeek,
      workingHoursData.startTime,
      workingHoursData.endTime,
    );
  }

  /**
   * Çalışanın çalışma saatlerini getirir
   * GET /staff/:id/working-hours
   */
  @Get(':id/working-hours')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiOperation({ summary: 'Çalışanın çalışma saatlerini getirir' })
  @ApiResponse({
    status: 200,
    description: 'Çalışma saatleri başarıyla getirildi',
  })
  @ApiResponse({ status: 404, description: 'Çalışan bulunamadı' })
  async getWorkingHours(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: AuthenticatedRequest,
  ) {
    // Çalışan sadece kendi çalışma saatlerini görebilir
    if (req.user.role === UserRole.STAFF) {
      const staff = await this.staffService.findByUserId(req.user.id);
      if (!staff || staff.id !== id) {
        throw new HttpException(
          'Bu çalışanın çalışma saatlerine erişim yetkiniz yok',
          HttpStatus.FORBIDDEN,
        );
      }
    }

    return this.staffService.getWorkingHours(id);
  }
}
