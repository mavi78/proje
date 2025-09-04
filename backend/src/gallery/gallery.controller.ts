import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseInterceptors,
  UploadedFile,
  Query,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiConsumes,
  ApiBody,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { GalleryService } from './gallery.service';
import { CreateGalleryDto } from './dto/create-gallery.dto';
import { UpdateGalleryDto } from './dto/update-gallery.dto';
import { GalleryQueryDto } from './dto/gallery-query.dto';
import { FileUploadDto } from './dto/file-upload.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { UserRole } from '@prisma/client';
import { ApiVersion } from '../common/decorators/api-version.decorator';
import {
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
} from '@nestjs/common';

/**
 * Galeri yönetim controller'ı
 * Medya dosyalarının yüklenmesi ve yönetimi için API endpoint'leri
 */
@ApiTags('gallery')
@Controller({ path: 'gallery', version: '1' })
@ApiVersion('1')
@UseGuards(JwtAuthGuard, RolesGuard)
export class GalleryController {
  constructor(private readonly galleryService: GalleryService) {}

  /**
   * Tüm galeri öğelerini listeler
   */
  @Get()
  @Public()
  @ApiOperation({
    summary: 'Galeri öğelerini listele',
    description: 'Filtreleme ve sayfalama ile galeri öğelerini listeler',
  })
  @ApiResponse({
    status: 200,
    description: 'Galeri öğeleri başarıyla listelendi',
  })
  async findAll(@Query() query: GalleryQueryDto) {
    return this.galleryService.findAll(query);
  }

  /**
   * Yeni galeri öğesi oluşturur (dosya yükleme ile)
   */
  @Post()
  @ApiBearerAuth()
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Yeni galeri öğesi oluştur',
    description:
      'Resim veya video dosyası yükleyerek yeni galeri öğesi oluşturur',
  })
  @ApiBody({
    description: 'Galeri öğesi ve dosya bilgileri',
    type: FileUploadDto,
  })
  @ApiResponse({
    status: 201,
    description: 'Galeri öğesi başarıyla oluşturuldu',
  })
  @ApiResponse({
    status: 400,
    description: 'Geçersiz dosya türü veya boyutu',
  })
  @ApiResponse({
    status: 401,
    description: 'Yetkisiz erişim',
  })
  @ApiResponse({
    status: 403,
    description: 'Yetersiz yetki',
  })
  async create(
    @Body() createGalleryDto: CreateGalleryDto,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 100 * 1024 * 1024 }), // 100MB
          new FileTypeValidator({
            fileType: /(jpg|jpeg|png|webp|mp4|webm|avi)$/,
          }),
        ],
      }),
    )
    file: Express.Multer.File,
  ) {
    return this.galleryService.create(createGalleryDto, file);
  }

  /**
   * Belirli medya türündeki galeri öğelerini getirir
   */
  @Get('type/:mediaType')
  @Public()
  @ApiOperation({
    summary: 'Medya türüne göre galeri öğelerini getir',
    description:
      'Belirli medya türündeki (IMAGE/VIDEO) galeri öğelerini getirir',
  })
  @ApiResponse({
    status: 200,
    description: 'Medya türüne göre galeri öğeleri getirildi',
  })
  async findByMediaType(@Param('mediaType') mediaType: string) {
    return this.galleryService.findByMediaType(mediaType as any);
  }

  /**
   * Belirli bir galeri öğesini getirir
   */
  @Get(':id')
  @Public()
  @ApiOperation({
    summary: 'Galeri öğesini getir',
    description: 'ID ile belirli bir galeri öğesini getirir',
  })
  @ApiResponse({
    status: 200,
    description: 'Galeri öğesi başarıyla getirildi',
  })
  @ApiResponse({
    status: 404,
    description: 'Galeri öğesi bulunamadı',
  })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.galleryService.findOne(id);
  }

  /**
   * Galeri öğesini günceller
   */
  @Patch(':id')
  @ApiBearerAuth()
  @Roles([UserRole.ADMIN, UserRole.STAFF])
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Galeri öğesini güncelle',
    description:
      'Mevcut galeri öğesini günceller, isteğe bağlı olarak yeni dosya yükler',
  })
  @ApiResponse({
    status: 200,
    description: 'Galeri öğesi başarıyla güncellendi',
  })
  @ApiResponse({
    status: 400,
    description: 'Geçersiz dosya türü veya boyutu',
  })
  @ApiResponse({
    status: 401,
    description: 'Yetkisiz erişim',
  })
  @ApiResponse({
    status: 403,
    description: 'Yetersiz yetki',
  })
  @ApiResponse({
    status: 404,
    description: 'Galeri öğesi bulunamadı',
  })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateGalleryDto: UpdateGalleryDto,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 100 * 1024 * 1024 }), // 100MB
          new FileTypeValidator({
            fileType: /(jpg|jpeg|png|webp|mp4|webm|avi)$/,
          }),
        ],
        fileIsRequired: false, // Dosya opsiyonel
      }),
    )
    file?: Express.Multer.File,
  ) {
    return this.galleryService.update(id, updateGalleryDto, file);
  }

  /**
   * Galeri öğesini siler
   */
  @Delete(':id')
  @ApiBearerAuth()
  @Roles([UserRole.ADMIN])
  @ApiOperation({
    summary: 'Galeri öğesini sil',
    description: 'Galeri öğesini ve ilişkili dosyayı siler',
  })
  @ApiResponse({
    status: 200,
    description: 'Galeri öğesi başarıyla silindi',
  })
  @ApiResponse({
    status: 401,
    description: 'Yetkisiz erişim',
  })
  @ApiResponse({
    status: 403,
    description: 'Yetersiz yetki (sadece admin)',
  })
  @ApiResponse({
    status: 404,
    description: 'Galeri öğesi bulunamadı',
  })
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.galleryService.remove(id);
    return { message: 'Galeri öğesi başarıyla silindi' };
  }
}
