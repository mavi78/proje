import { Test, TestingModule } from '@nestjs/testing';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { GalleryService } from './gallery.service';
import { PrismaService } from '../prisma/prisma.service';
import { MediaType } from '@prisma/client';
import * as fs from 'fs/promises';
import * as path from 'path';

// Mock fs/promises
jest.mock('fs/promises');
const mockFs = fs as jest.Mocked<typeof fs>;

// Mock sharp
jest.mock('sharp', () =>
  jest.fn().mockImplementation(() => ({
    resize: jest.fn().mockReturnThis(),
    jpeg: jest.fn().mockReturnThis(),
    toFile: jest.fn().mockResolvedValue(undefined),
  })),
);

/**
 * Gallery Service Unit Tests
 * Galeri servisinin tüm fonksiyonlarını test eder
 */
describe('GalleryService', () => {
  let service: GalleryService;
  let prismaService: jest.Mocked<PrismaService>;
  let cacheManager: jest.Mocked<any>;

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
    size: 1024 * 1024, // 1MB
    buffer: Buffer.from('test image data'),
    destination: '',
    filename: '',
    path: '',
    stream: null as any,
  };

  beforeEach(async () => {
    const mockPrismaService = {
      gallery: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
      },
    };

    const mockCacheManager = {
      get: jest.fn(),
      set: jest.fn(),
      del: jest.fn(),
      store: {
        keys: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GalleryService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: CACHE_MANAGER,
          useValue: mockCacheManager,
        },
      ],
    }).compile();

    service = module.get<GalleryService>(GalleryService);
    prismaService = module.get(PrismaService);
    cacheManager = module.get(CACHE_MANAGER);

    // Mock fs operations
    mockFs.access.mockResolvedValue(undefined);
    mockFs.mkdir.mockResolvedValue(undefined);
    mockFs.writeFile.mockResolvedValue(undefined);
    mockFs.unlink.mockResolvedValue(undefined);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a new gallery item with image', async () => {
      const createDto = {
        title: 'Test Image',
        description: 'Test description',
        mediaType: MediaType.IMAGE,
      };

      prismaService.gallery.create.mockResolvedValue(mockGallery);
      cacheManager.store.keys.mockResolvedValue([]);

      const result = await service.create(createDto, mockFile);

      expect(result).toEqual(mockGallery);
      expect(prismaService.gallery.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          title: createDto.title,
          description: createDto.description,
          mediaType: createDto.mediaType,
          mediaUrl: expect.stringContaining('gallery/optimized-'),
        }),
      });
    });

    it('should throw BadRequestException for invalid file type', async () => {
      const createDto = {
        title: 'Test Image',
        mediaType: MediaType.IMAGE,
      };

      const invalidFile = {
        ...mockFile,
        mimetype: 'text/plain',
      };

      await expect(service.create(createDto, invalidFile)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException for oversized file', async () => {
      const createDto = {
        title: 'Test Image',
        mediaType: MediaType.IMAGE,
      };

      const oversizedFile = {
        ...mockFile,
        size: 20 * 1024 * 1024, // 20MB (over 10MB limit for images)
      };

      await expect(service.create(createDto, oversizedFile)).rejects.toThrow(
        BadRequestException,
      );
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

      cacheManager.get.mockResolvedValue(null);
      prismaService.gallery.count.mockResolvedValue(1);
      prismaService.gallery.findMany.mockResolvedValue([mockGallery]);

      const result = await service.findAll(query);

      expect(result).toEqual(mockResult);
      expect(prismaService.gallery.count).toHaveBeenCalledWith({
        where: { mediaType: MediaType.IMAGE },
      });
      expect(prismaService.gallery.findMany).toHaveBeenCalledWith({
        where: { mediaType: MediaType.IMAGE },
        skip: 0,
        take: 10,
        orderBy: { createdAt: 'desc' },
      });
    });

    it('should return cached result if available', async () => {
      const query = { page: 1, limit: 10 };
      const cachedResult = {
        items: [mockGallery],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      };

      cacheManager.get.mockResolvedValue(cachedResult);

      const result = await service.findAll(query);

      expect(result).toEqual(cachedResult);
      expect(prismaService.gallery.count).not.toHaveBeenCalled();
      expect(prismaService.gallery.findMany).not.toHaveBeenCalled();
    });

    it('should handle search query', async () => {
      const query = {
        page: 1,
        limit: 10,
        search: 'test',
      };

      cacheManager.get.mockResolvedValue(null);
      prismaService.gallery.count.mockResolvedValue(1);
      prismaService.gallery.findMany.mockResolvedValue([mockGallery]);

      await service.findAll(query);

      expect(prismaService.gallery.count).toHaveBeenCalledWith({
        where: {
          OR: [
            { title: { contains: 'test', mode: 'insensitive' } },
            { description: { contains: 'test', mode: 'insensitive' } },
          ],
        },
      });
    });
  });

  describe('findOne', () => {
    it('should return a gallery item by id', async () => {
      cacheManager.get.mockResolvedValue(null);
      prismaService.gallery.findUnique.mockResolvedValue(mockGallery);

      const result = await service.findOne(1);

      expect(result).toEqual(mockGallery);
      expect(prismaService.gallery.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
      });
      expect(cacheManager.set).toHaveBeenCalledWith(
        'gallery:1',
        mockGallery,
        600,
      );
    });

    it('should return cached gallery item if available', async () => {
      cacheManager.get.mockResolvedValue(mockGallery);

      const result = await service.findOne(1);

      expect(result).toEqual(mockGallery);
      expect(prismaService.gallery.findUnique).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException if gallery item not found', async () => {
      cacheManager.get.mockResolvedValue(null);
      prismaService.gallery.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update gallery item without new file', async () => {
      const updateDto = {
        title: 'Updated Title',
        description: 'Updated description',
      };

      cacheManager.get.mockResolvedValue(mockGallery);
      prismaService.gallery.update.mockResolvedValue({
        ...mockGallery,
        ...updateDto,
      });
      cacheManager.store.keys.mockResolvedValue([]);

      const result = await service.update(1, updateDto);

      expect(result.title).toBe(updateDto.title);
      expect(result.description).toBe(updateDto.description);
      expect(prismaService.gallery.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: {
          ...updateDto,
          mediaUrl: mockGallery.mediaUrl, // Should keep existing URL
        },
      });
    });

    it('should update gallery item with new file', async () => {
      const updateDto = {
        title: 'Updated Title',
        mediaType: MediaType.IMAGE,
      };

      cacheManager.get.mockResolvedValue(mockGallery);
      prismaService.gallery.update.mockResolvedValue({
        ...mockGallery,
        ...updateDto,
      });
      cacheManager.store.keys.mockResolvedValue([]);

      const result = await service.update(1, updateDto, mockFile);

      expect(result.title).toBe(updateDto.title);
      expect(prismaService.gallery.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: {
          ...updateDto,
          mediaUrl: expect.stringContaining('gallery/optimized-'),
        },
      });
    });
  });

  describe('remove', () => {
    it('should delete gallery item and file', async () => {
      cacheManager.get.mockResolvedValue(mockGallery);
      cacheManager.store.keys.mockResolvedValue([]);

      await service.remove(1);

      expect(prismaService.gallery.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
      expect(mockFs.unlink).toHaveBeenCalledWith(
        expect.stringMatching(/gallery[/\\]test-image\.jpg$/),
      );
    });
  });

  describe('findByMediaType', () => {
    it('should return gallery items by media type', async () => {
      cacheManager.get.mockResolvedValue(null);
      prismaService.gallery.findMany.mockResolvedValue([mockGallery]);

      const result = await service.findByMediaType(MediaType.IMAGE);

      expect(result).toEqual([mockGallery]);
      expect(prismaService.gallery.findMany).toHaveBeenCalledWith({
        where: {
          mediaType: MediaType.IMAGE,
          isActive: true,
        },
        orderBy: { createdAt: 'desc' },
      });
    });

    it('should return cached result if available', async () => {
      cacheManager.get.mockResolvedValue([mockGallery]);

      const result = await service.findByMediaType(MediaType.IMAGE);

      expect(result).toEqual([mockGallery]);
      expect(prismaService.gallery.findMany).not.toHaveBeenCalled();
    });
  });
});
