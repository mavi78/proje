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
import { CustomerNotesService } from './customer-notes.service';
import { CreateCustomerNoteDto } from './dto/create-customer-note.dto';
import { UpdateCustomerNoteDto } from './dto/update-customer-note.dto';
import { CustomerNoteQueryDto } from './dto/customer-note-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { ApiVersion } from '../common/decorators/api-version.decorator';

/**
 * Müşteri notları controller'ı
 * Müşteri notları ile ilgili HTTP endpoint'lerini yönetir
 */
@ApiTags('customer-notes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller({ path: 'customer-notes', version: '1' })
@ApiVersion('1')
export class CustomerNotesController {
  constructor(private readonly customerNotesService: CustomerNotesService) {}

  /**
   * Yeni müşteri notu oluşturur
   */
  @Post()
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiOperation({
    summary: 'Yeni müşteri notu oluştur',
    description: 'Çalışanlar müşteriler hakkında not oluşturabilir',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Müşteri notu başarıyla oluşturuldu',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Geçersiz veri gönderildi',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Bu işlem için yetkiniz bulunmamıyor',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Müşteri bulunamadı',
  })
  async create(
    @Body() createCustomerNoteDto: CreateCustomerNoteDto,
    @Request() req: any,
  ) {
    return this.customerNotesService.create(
      createCustomerNoteDto,
      req.user.sub,
    );
  }

  /**
   * Müşteri notlarını listeler ve filtreler
   */
  @Get()
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiOperation({
    summary: 'Müşteri notlarını listele',
    description:
      'Müşteri notlarını filtreleme ve arama seçenekleri ile listeler',
  })
  @ApiQuery({
    name: 'userId',
    required: false,
    description: 'Belirli bir müşterinin notlarını filtrele',
    type: Number,
  })
  @ApiQuery({
    name: 'staffId',
    required: false,
    description: 'Belirli bir çalışanın notlarını filtrele',
    type: Number,
  })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Not içeriğinde arama yap',
    type: String,
  })
  @ApiQuery({
    name: 'startDate',
    required: false,
    description: 'Başlangıç tarihi (ISO formatında)',
    type: String,
  })
  @ApiQuery({
    name: 'endDate',
    required: false,
    description: 'Bitiş tarihi (ISO formatında)',
    type: String,
  })
  @ApiQuery({
    name: 'page',
    required: false,
    description: 'Sayfa numarası',
    type: Number,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Sayfa başına kayıt sayısı',
    type: Number,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Müşteri notları başarıyla listelendi',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Bu işlem için yetkiniz bulunmamıyor',
  })
  async findAll(@Query() query: CustomerNoteQueryDto, @Request() req: any) {
    return this.customerNotesService.findAll(query, req.user.sub);
  }

  /**
   * Belirli bir müşterinin not geçmişini getirir
   */
  @Get('customer/:userId/history')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiOperation({
    summary: 'Müşteri not geçmişini getir',
    description:
      'Belirli bir müşterinin tüm not geçmişini kronolojik sırada getirir',
  })
  @ApiParam({
    name: 'userId',
    description: "Müşteri ID'si",
    type: Number,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Müşteri not geçmişi başarıyla getirildi',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Bu işlem için yetkiniz bulunmamıyor',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Müşteri bulunamadı',
  })
  async getCustomerHistory(
    @Param('userId', ParseIntPipe) userId: number,
    @Request() req: any,
  ) {
    return this.customerNotesService.getCustomerHistory(userId, req.user.sub);
  }

  /**
   * Belirli bir notu ID ile getirir
   */
  @Get(':id')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiOperation({
    summary: 'Müşteri notunu getir',
    description: "ID'si verilen müşteri notunu detayları ile getirir",
  })
  @ApiParam({
    name: 'id',
    description: "Müşteri notu ID'si",
    type: Number,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Müşteri notu başarıyla getirildi',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Bu nota erişim yetkiniz bulunmamıyor',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Müşteri notu bulunamadı',
  })
  async findOne(@Param('id', ParseIntPipe) id: number, @Request() req: any) {
    return this.customerNotesService.findOne(id, req.user.sub);
  }

  /**
   * Müşteri notunu günceller
   */
  @Patch(':id')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiOperation({
    summary: 'Müşteri notunu güncelle',
    description:
      'Mevcut müşteri notunu günceller. Sadece notu yazan çalışan veya admin güncelleyebilir',
  })
  @ApiParam({
    name: 'id',
    description: "Müşteri notu ID'si",
    type: Number,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Müşteri notu başarıyla güncellendi',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Geçersiz veri gönderildi',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Bu notu güncelleme yetkiniz bulunmamıyor',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Müşteri notu bulunamadı',
  })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateCustomerNoteDto: UpdateCustomerNoteDto,
    @Request() req: any,
  ) {
    return this.customerNotesService.update(
      id,
      updateCustomerNoteDto,
      req.user.sub,
    );
  }

  /**
   * Müşteri notunu siler
   */
  @Delete(':id')
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @ApiOperation({
    summary: 'Müşteri notunu sil',
    description:
      'Mevcut müşteri notunu siler. Sadece notu yazan çalışan veya admin silebilir',
  })
  @ApiParam({
    name: 'id',
    description: "Müşteri notu ID'si",
    type: Number,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Müşteri notu başarıyla silindi',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Bu notu silme yetkiniz bulunmamıyor',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Müşteri notu bulunamadı',
  })
  async remove(@Param('id', ParseIntPipe) id: number, @Request() req: any) {
    return this.customerNotesService.remove(id, req.user.sub);
  }
}
