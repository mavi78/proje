import { Test, TestingModule } from '@nestjs/testing';
import { GalleryController } from './gallery.controller';
import { GalleryService } from './gallery.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { MediaType } from '@prisma/client';

/**
 * Gallery Controller Unit Tests
 * Galeri controller'ının tüm endpoint'lerini test eder
 */
describe('GalleryController', () => {
  let controller: GalleryController;
  let service: jest.Mocked<GalleryService>;

  const mockGallery = {
    id: 1,
    title: 'Test Image',
    description: 'Test description',
    mediaUrl: 'gallery/test-image.jpg',
    mediaType: MediaType.IMAGE,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockFile: Express.Multer.File = {
    fieldname: 'file',
    originalname: 'test.jpg',
    encoding: '7bit',
    mimetype: 'image/jpeg',
    size: 1024 * 1024,
    buffer: Buffer.from('test image data'),
    destination: '',
    filename: '',
    path: '',
    stream: null as any,
  };

  beforeEach(async () => {
    const mockGalleryService = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
      findByMediaType: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [GalleryController],
      providers: [
        {
          provide: GalleryService,
          useValue: mockGalleryService,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: jest.fn(() => true) })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: jest.fn(() => true) })
      .compile();

    controller = module.get<GalleryController>(GalleryController);
    service = module.get(GalleryService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a new gallery item', async () => {
      const createDto = {
        title: 'Test Image',
        description: 'Test description',
        mediaType: MediaType.IMAGE,
      };

      service.create.mockResolvedValue(mockGallery);

      const result = await controller.create(createDto, mockFile);

      expect(result).toEqual(mockGallery);
      expect(service.create).toHaveBeenCalledWith(createDto, mockFile);
    });
  });

  describe('findAll', () => {
    it('should return paginated gallery items', async () => {
      const query = {
        page: 1,
        limit: 10,
        mediaType: MediaType.IMAGE,
      };

      const mockResult = {
        items: [mockGallery],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      };

      service.findAll.mockResolvedValue(mockResult);

      const result = await controller.findAll(query);

      expect(result).toEqual(mockResult);
      expect(service.findAll).toHaveBeenCalledWith(query);
    });
  });

  describe('findByMediaType', () => {
    it('should return gallery items by media type', async () => {
      service.findByMediaType.mockResolvedValue([mockGallery]);

      const result = await controller.findByMediaType('IMAGE');

      expect(result).toEqual([mockGallery]);
      expect(service.findByMediaType).toHaveBeenCalledWith('IMAGE');
    });
  });

  describe('findOne', () => {
    it('should return a gallery item by id', async () => {
      service.findOne.mockResolvedValue(mockGallery);

      const result = await controller.findOne(1);

      expect(result).toEqual(mockGallery);
      expect(service.findOne).toHaveBeenCalledWith(1);
    });
  });

  describe('update', () => {
    it('should update gallery item without file', async () => {
      const updateDto = {
        title: 'Updated Title',
        description: 'Updated description',
      };

      const updatedGallery = { ...mockGallery, ...updateDto };
      service.update.mockResolvedValue(updatedGallery);

      const result = await controller.update(1, updateDto);

      expect(result).toEqual(updatedGallery);
      expect(service.update).toHaveBeenCalledWith(1, updateDto, undefined);
    });

    it('should update gallery item with file', async () => {
      const updateDto = {
        title: 'Updated Title',
        mediaType: MediaType.IMAGE,
      };

      const updatedGallery = { ...mockGallery, ...updateDto };
      service.update.mockResolvedValue(updatedGallery);

      const result = await controller.update(1, updateDto, mockFile);

      expect(result).toEqual(updatedGallery);
      expect(service.update).toHaveBeenCalledWith(1, updateDto, mockFile);
    });
  });

  describe('remove', () => {
    it('should delete gallery item', async () => {
      service.remove.mockResolvedValue(undefined);

      const result = await controller.remove(1);

      expect(result).toEqual({ message: 'Galeri öğesi başarıyla silindi' });
      expect(service.remove).toHaveBeenCalledWith(1);
    });
  });
});
