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
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { WorkingHoursService } from './working-hours.service';
import { CreateWorkingHoursDto } from './dto/create-working-hours.dto';
import { UpdateWorkingHoursDto } from './dto/update-working-hours.dto';
import { WorkingHoursQueryDto } from './dto/working-hours-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { ApiVersion } from '../common/decorators/api-version.decorator';

/**
 * Çalışma saatleri yönetimi controller'ı
 * Normal ve özel günler için çalışma saatleri CRUD işlemleri
 */
@ApiTags('working-hours')
@Controller({ path: 'working-hours', version: '1' })
@ApiVersion('1')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class WorkingHoursController {
  constructor(private readonly workingHoursService: WorkingHoursService) {}

  /**
   * Yeni çalışma saati kaydı oluşturur
   */
  @Post()
  @Roles([UserRole.ADMIN])
  @ApiOperation({
    summary: 'Çalışma saati oluştur',
    description: 'Yeni çalışma saati kaydı oluşturur (sadece admin)',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Çalışma saati başarıyla oluşturuldu',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Geçersiz veri',
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Çalışma saati çakışması',
  })
  async create(@Body() createWorkingHoursDto: CreateWorkingHoursDto) {
    return this.workingHoursService.create(createWorkingHoursDto);
  }

  /**
   * Tüm çalışma saatlerini getirir
   */
  @Get()
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiOperation({
    summary: 'Çalışma saatlerini listele',
    description: 'Filtreleme parametreleri ile çalışma saatlerini getirir',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Çalışma saatleri başarıyla getirildi',
  })
  async findAll(@Query() query: WorkingHoursQueryDto) {
    return this.workingHoursService.findAll(query);
  }

  /**
   * Belirli bir tarih için müsaitlik kontrolü
   */
  @Get('availability/:date')
  @Roles([UserRole.ADMIN, UserRole.STAFF, UserRole.CUSTOMER])
  @ApiOperation({
    summary: 'Müsaitlik kontrolü',
    description: 'Belirli bir tarih için çalışma saatleri ve müsaitlik bilgisi',
  })
  @ApiParam({
    name: 'date',
    description: 'Kontrol edilecek tarih (YYYY-MM-DD)',
    example: '2024-12-31',
  })
  @ApiQuery({
    name: 'staffId',
    description: 'Çalışan ID (opsiyonel)',
    required: false,
    type: Number,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Müsaitlik bilgisi başarıyla getirildi',
  })
  async checkAvailability(
    @Param('date') dateString: string,
    @Query('staffId', new ParseIntPipe({ optional: true })) staffId?: number,
  ) {
    const date = new Date(dateString);
    return this.workingHoursService.calculateAvailability(date, staffId);
  }

  /**
   * ID ile çalışma saati kaydını getirir
   */
  @Get(':id')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiOperation({
    summary: 'Çalışma saati detayı',
    description: 'ID ile çalışma saati kaydını getirir',
  })
  @ApiParam({
    name: 'id',
    description: 'Çalışma saati ID',
    type: Number,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Çalışma saati başarıyla getirildi',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Çalışma saati bulunamadı',
  })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.workingHoursService.findOne(id);
  }

  /**
   * Çalışma saati kaydını günceller
   */
  @Patch(':id')
  @Roles([UserRole.ADMIN])
  @ApiOperation({
    summary: 'Çalışma saati güncelle',
    description: 'Mevcut çalışma saati kaydını günceller (sadece admin)',
  })
  @ApiParam({
    name: 'id',
    description: 'Çalışma saati ID',
    type: Number,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Çalışma saati başarıyla güncellendi',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Çalışma saati bulunamadı',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Geçersiz veri',
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Çalışma saati çakışması',
  })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateWorkingHoursDto: UpdateWorkingHoursDto,
  ) {
    return this.workingHoursService.update(id, updateWorkingHoursDto);
  }

  /**
   * Çalışma saati kaydını siler
   */
  @Delete(':id')
  @Roles([UserRole.ADMIN])
  @ApiOperation({
    summary: 'Çalışma saati sil',
    description: 'Çalışma saati kaydını siler (sadece admin)',
  })
  @ApiParam({
    name: 'id',
    description: 'Çalışma saati ID',
    type: Number,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Çalışma saati başarıyla silindi',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Çalışma saati bulunamadı',
  })
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.workingHoursService.remove(id);
  }
}
