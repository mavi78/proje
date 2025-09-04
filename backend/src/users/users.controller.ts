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
  NotFoundException,
  ForbiddenException,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
  ApiBody,
} from '@nestjs/swagger';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserRole } from '@prisma/client';
import { ApiVersion } from '../common/decorators/api-version.decorator';
import type { AuthenticatedRequest } from '../auth/interfaces/request.interface';

/**
 * Users Controller - Kullanıcı yönetimi endpoint'lerini yönetir
 * CRUD operasyonları ve kullanıcı profil yönetimi
 */
@ApiTags('users')
@Controller({ path: 'users', version: '1' })
@ApiVersion('1')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class UsersController {
  constructor(private usersService: UsersService) {}

  /**
   * Tüm kullanıcıları listeler (sadece admin)
   * GET /users
   */
  @Get()
  @Roles([UserRole.ADMIN])
  @ApiOperation({
    summary: 'Tüm kullanıcıları listele',
    description: 'Sistem içindeki tüm kullanıcıları listeler (sadece admin)',
  })
  @ApiQuery({
    name: 'role',
    required: false,
    enum: UserRole,
    description: 'Kullanıcı rolüne göre filtreleme',
  })
  @ApiResponse({
    status: 200,
    description: 'Kullanıcı listesi başarıyla getirildi',
  })
  @ApiResponse({
    status: 401,
    description: 'Yetkisiz erişim',
  })
  @ApiResponse({
    status: 403,
    description: 'Yetersiz yetki - sadece admin erişebilir',
  })
  async findAll(@Query('role') role?: UserRole) {
    return this.usersService.findAll(role);
  }

  /**
   * Kendi profil bilgilerini getirir
   * GET /users/profile
   */
  @Get('profile')
  @ApiOperation({
    summary: 'Kendi profil bilgilerini getir',
    description: 'Giriş yapmış kullanıcının kendi profil bilgilerini getirir',
  })
  @ApiResponse({
    status: 200,
    description: 'Profil bilgileri başarıyla getirildi',
    schema: {
      type: 'object',
      properties: {
        id: { type: 'number' },
        email: { type: 'string' },
        firstName: { type: 'string' },
        lastName: { type: 'string' },
        role: { type: 'string', enum: ['ADMIN', 'STAFF', 'CUSTOMER'] },
        phone: { type: 'string' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' },
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Yetkisiz erişim',
  })
  @ApiResponse({
    status: 404,
    description: 'Kullanıcı bulunamadı',
  })
  async getProfile(@Request() req: AuthenticatedRequest) {
    const user = await this.usersService.findById(req.user.sub);
    if (!user) {
      throw new NotFoundException('Kullanıcı bulunamadı');
    }

    // Şifreyi response'dan çıkar
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  /**
   * ID'ye göre kullanıcı getirir (admin veya kendi profili)
   * GET /users/:id
   */
  @Get(':id')
  @ApiOperation({
    summary: 'Kullanıcı detayını getir',
    description: 'ID ile kullanıcı detayını getirir (admin veya kendi profili)',
  })
  @ApiParam({
    name: 'id',
    description: 'Kullanıcı ID',
    type: Number,
  })
  @ApiResponse({
    status: 200,
    description: 'Kullanıcı detayları başarıyla getirildi',
    schema: {
      type: 'object',
      properties: {
        id: { type: 'number' },
        email: { type: 'string' },
        firstName: { type: 'string' },
        lastName: { type: 'string' },
        role: { type: 'string', enum: ['ADMIN', 'STAFF', 'CUSTOMER'] },
        phone: { type: 'string' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' },
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Yetkisiz erişim',
  })
  @ApiResponse({
    status: 403,
    description: 'Bu kullanıcı bilgilerine erişim yetkiniz yok',
  })
  @ApiResponse({
    status: 404,
    description: 'Kullanıcı bulunamadı',
  })
  async findOne(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: AuthenticatedRequest,
  ) {
    // Admin değilse sadece kendi profilini görebilir
    if (req.user.role !== UserRole.ADMIN && req.user.sub !== id) {
      throw new ForbiddenException(
        'Bu kullanıcı bilgilerine erişim yetkiniz yok',
      );
    }

    const user = await this.usersService.findById(id);
    if (!user) {
      throw new NotFoundException('Kullanıcı bulunamadı');
    }

    // Şifreyi response'dan çıkar
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  /**
   * Yeni kullanıcı oluşturur (sadece admin)
   * POST /users
   */
  @Post()
  @Roles([UserRole.ADMIN])
  @ApiOperation({
    summary: 'Yeni kullanıcı oluştur',
    description: 'Sistem için yeni kullanıcı oluşturur (sadece admin)',
  })
  @ApiBody({
    type: CreateUserDto,
    description: 'Kullanıcı oluşturma verileri',
  })
  @ApiResponse({
    status: 201,
    description: 'Kullanıcı başarıyla oluşturuldu',
    schema: {
      type: 'object',
      properties: {
        id: { type: 'number' },
        email: { type: 'string' },
        firstName: { type: 'string' },
        lastName: { type: 'string' },
        role: { type: 'string', enum: ['ADMIN', 'STAFF', 'CUSTOMER'] },
        phone: { type: 'string' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Geçersiz veri veya email zaten kullanımda',
  })
  @ApiResponse({
    status: 401,
    description: 'Yetkisiz erişim',
  })
  @ApiResponse({
    status: 403,
    description: 'Yetersiz yetki - sadece admin erişebilir',
  })
  async create(@Body() createUserDto: CreateUserDto) {
    const user = await this.usersService.create(createUserDto);

    // Şifreyi response'dan çıkar
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  /**
   * Kullanıcı bilgilerini günceller (admin veya kendi profili)
   * PUT /users/:id
   */
  @Put(':id')
  @ApiOperation({
    summary: 'Kullanıcı bilgilerini güncelle',
    description: 'Kullanıcı bilgilerini günceller (admin veya kendi profili)',
  })
  @ApiParam({
    name: 'id',
    description: 'Kullanıcı ID',
    type: Number,
  })
  @ApiBody({
    type: UpdateUserDto,
    description: 'Kullanıcı güncelleme verileri',
  })
  @ApiResponse({
    status: 200,
    description: 'Kullanıcı bilgileri başarıyla güncellendi',
    schema: {
      type: 'object',
      properties: {
        id: { type: 'number' },
        email: { type: 'string' },
        firstName: { type: 'string' },
        lastName: { type: 'string' },
        role: { type: 'string', enum: ['ADMIN', 'STAFF', 'CUSTOMER'] },
        phone: { type: 'string' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Geçersiz veri',
  })
  @ApiResponse({
    status: 401,
    description: 'Yetkisiz erişim',
  })
  @ApiResponse({
    status: 403,
    description: 'Bu kullanıcı bilgilerini güncelleme yetkiniz yok',
  })
  @ApiResponse({
    status: 404,
    description: 'Kullanıcı bulunamadı',
  })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateUserDto: UpdateUserDto,
    @Request() req: AuthenticatedRequest,
  ) {
    // Admin değilse sadece kendi profilini güncelleyebilir
    if (req.user.role !== UserRole.ADMIN && req.user.sub !== id) {
      throw new ForbiddenException(
        'Bu kullanıcı bilgilerini güncelleme yetkiniz yok',
      );
    }

    // Admin değilse rol değiştiremez
    if (req.user.role !== UserRole.ADMIN && updateUserDto.role) {
      delete updateUserDto.role;
    }

    const user = await this.usersService.update(id, updateUserDto);

    // Şifreyi response'dan çıkar
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  /**
   * Kendi profil bilgilerini günceller
   * PUT /users/profile
   */
  @Put('profile')
  @ApiOperation({
    summary: 'Kendi profil bilgilerini güncelle',
    description: 'Giriş yapmış kullanıcının kendi profil bilgilerini günceller',
  })
  @ApiBody({
    type: UpdateUserDto,
    description: 'Profil güncelleme verileri (rol değiştirilemez)',
  })
  @ApiResponse({
    status: 200,
    description: 'Profil bilgileri başarıyla güncellendi',
    schema: {
      type: 'object',
      properties: {
        id: { type: 'number' },
        email: { type: 'string' },
        firstName: { type: 'string' },
        lastName: { type: 'string' },
        role: { type: 'string', enum: ['ADMIN', 'STAFF', 'CUSTOMER'] },
        phone: { type: 'string' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Geçersiz veri',
  })
  @ApiResponse({
    status: 401,
    description: 'Yetkisiz erişim',
  })
  @ApiResponse({
    status: 404,
    description: 'Kullanıcı bulunamadı',
  })
  async updateProfile(
    @Body() updateUserDto: UpdateUserDto,
    @Request() req: AuthenticatedRequest,
  ) {
    // Rol değişikliğini engelle
    delete updateUserDto.role;

    const user = await this.usersService.update(req.user.sub, updateUserDto);

    // Şifreyi response'dan çıkar
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  /**
   * Kullanıcıyı siler (sadece admin)
   * DELETE /users/:id
   */
  @Delete(':id')
  @Roles([UserRole.ADMIN])
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Kullanıcıyı sil',
    description:
      'Kullanıcıyı sistemden siler (sadece admin, kendi hesabını silemez)',
  })
  @ApiParam({
    name: 'id',
    description: 'Kullanıcı ID',
    type: Number,
  })
  @ApiResponse({
    status: 200,
    description: 'Kullanıcı başarıyla silindi',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'Kullanıcı başarıyla silindi' },
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Yetkisiz erişim',
  })
  @ApiResponse({
    status: 403,
    description: 'Yetersiz yetki veya kendi hesabını silme girişimi',
  })
  @ApiResponse({
    status: 404,
    description: 'Kullanıcı bulunamadı',
  })
  async remove(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: AuthenticatedRequest,
  ) {
    // Admin kendi hesabını silemez
    if (req.user.sub === id) {
      throw new ForbiddenException('Kendi hesabınızı silemezsiniz');
    }

    await this.usersService.delete(id);
    return { message: 'Kullanıcı başarıyla silindi' };
  }
}
