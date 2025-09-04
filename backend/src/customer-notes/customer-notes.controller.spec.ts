import { Test, TestingModule } from '@nestjs/testing';
import { CustomerNotesController } from './customer-notes.controller';
import { CustomerNotesService } from './customer-notes.service';
import { CreateCustomerNoteDto } from './dto/create-customer-note.dto';
import { UpdateCustomerNoteDto } from './dto/update-customer-note.dto';
import { CustomerNoteQueryDto } from './dto/customer-note-query.dto';
import { UserRole } from '@prisma/client';

/**
 * CustomerNotesController unit testleri
 * Controller'ın HTTP endpoint'lerini test eder
 */
describe('CustomerNotesController', () => {
  let controller: CustomerNotesController;
  let service: CustomerNotesService;

  // Mock data
  const mockCustomerNote = {
    id: 1,
    userId: 3,
    staffId: 1,
    note: 'Test müşteri notu',
    createdAt: new Date(),
    updatedAt: new Date(),
    user: {
      id: 3,
      firstName: 'Ayşe',
      lastName: 'Demir',
      email: 'ayse@example.com',
    },
    staff: {
      id: 1,
      user: {
        id: 2,
        firstName: 'Ahmet',
        lastName: 'Yılmaz',
      },
    },
  };

  const mockRequest = {
    user: {
      sub: 2, // Staff user ID
      email: 'ahmet@example.com',
      role: UserRole.STAFF,
    },
  };

  const mockCustomerNotesService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    getCustomerHistory: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CustomerNotesController],
      providers: [
        {
          provide: CustomerNotesService,
          useValue: mockCustomerNotesService,
        },
      ],
    }).compile();

    controller = module.get<CustomerNotesController>(CustomerNotesController);
    service = module.get<CustomerNotesService>(CustomerNotesService);

    // Reset all mocks before each test
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should create a customer note', async () => {
      // Arrange
      const createDto: CreateCustomerNoteDto = {
        userId: 3,
        note: 'Test müşteri notu',
      };

      mockCustomerNotesService.create.mockResolvedValue(mockCustomerNote);

      // Act
      const result = await controller.create(createDto, mockRequest);

      // Assert
      expect(result).toEqual(mockCustomerNote);
      expect(service.create).toHaveBeenCalledWith(createDto, 2);
    });
  });

  describe('findAll', () => {
    it('should return paginated customer notes', async () => {
      // Arrange
      const query: CustomerNoteQueryDto = {
        page: 1,
        limit: 10,
      };

      const mockResult = {
        notes: [mockCustomerNote],
        total: 1,
        page: 1,
        limit: 10,
      };

      mockCustomerNotesService.findAll.mockResolvedValue(mockResult);

      // Act
      const result = await controller.findAll(query, mockRequest);

      // Assert
      expect(result).toEqual(mockResult);
      expect(service.findAll).toHaveBeenCalledWith(query, 2);
    });
  });

  describe('getCustomerHistory', () => {
    it('should return customer note history', async () => {
      // Arrange
      const userId = 3;
      const mockHistory = [mockCustomerNote];

      mockCustomerNotesService.getCustomerHistory.mockResolvedValue(
        mockHistory,
      );

      // Act
      const result = await controller.getCustomerHistory(userId, mockRequest);

      // Assert
      expect(result).toEqual(mockHistory);
      expect(service.getCustomerHistory).toHaveBeenCalledWith(userId, 2);
    });
  });

  describe('findOne', () => {
    it('should return a customer note by id', async () => {
      // Arrange
      const noteId = 1;

      mockCustomerNotesService.findOne.mockResolvedValue(mockCustomerNote);

      // Act
      const result = await controller.findOne(noteId, mockRequest);

      // Assert
      expect(result).toEqual(mockCustomerNote);
      expect(service.findOne).toHaveBeenCalledWith(noteId, 2);
    });
  });

  describe('update', () => {
    it('should update a customer note', async () => {
      // Arrange
      const noteId = 1;
      const updateDto: UpdateCustomerNoteDto = {
        note: 'Güncellenmiş not',
      };

      const updatedNote = { ...mockCustomerNote, note: 'Güncellenmiş not' };

      mockCustomerNotesService.update.mockResolvedValue(updatedNote);

      // Act
      const result = await controller.update(noteId, updateDto, mockRequest);

      // Assert
      expect(result).toEqual(updatedNote);
      expect(service.update).toHaveBeenCalledWith(noteId, updateDto, 2);
    });
  });

  describe('remove', () => {
    it('should delete a customer note', async () => {
      // Arrange
      const noteId = 1;

      mockCustomerNotesService.remove.mockResolvedValue(mockCustomerNote);

      // Act
      const result = await controller.remove(noteId, mockRequest);

      // Assert
      expect(result).toEqual(mockCustomerNote);
      expect(service.remove).toHaveBeenCalledWith(noteId, 2);
    });
  });
});
