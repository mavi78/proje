import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { UserRole } from '@prisma/client';

describe('UsersController', () => {
  let controller: UsersController;
  let usersService: UsersService;

  const mockUser = {
    id: 1,
    email: 'test@example.com',
    password: 'hashedPassword',
    firstName: 'Test',
    lastName: 'User',
    phone: '1234567890',
    role: UserRole.CUSTOMER,
    createdAt: new Date(),
    updatedAt: new Date(),
    staff: null,
  };

  const mockUsersService = {
    findAll: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  const mockRequest = {
    user: {
      sub: 1,
      id: 1,
      email: 'test@example.com',
      role: UserRole.ADMIN,
      firstName: 'Test',
      lastName: 'User',
    },
  } as any;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        {
          provide: UsersService,
          useValue: mockUsersService,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: jest.fn(() => true) })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: jest.fn(() => true) })
      .compile();

    controller = module.get<UsersController>(UsersController);
    usersService = module.get<UsersService>(UsersService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('should return all users', async () => {
      const users = [mockUser];
      mockUsersService.findAll.mockResolvedValue(users);

      const result = await controller.findAll();

      expect(result).toEqual(users);
      expect(mockUsersService.findAll).toHaveBeenCalledWith(undefined);
    });

    it('should return users filtered by role', async () => {
      const users = [mockUser];
      mockUsersService.findAll.mockResolvedValue(users);

      const result = await controller.findAll(UserRole.STAFF);

      expect(result).toEqual(users);
      expect(mockUsersService.findAll).toHaveBeenCalledWith(UserRole.STAFF);
    });
  });

  describe('getProfile', () => {
    it('should return user profile without password', async () => {
      mockUsersService.findById.mockResolvedValue(mockUser);

      const result = await controller.getProfile(mockRequest);

      const { password, ...expectedUser } = mockUser;
      expect(result).toEqual(expectedUser);
      expect(mockUsersService.findById).toHaveBeenCalledWith(1);
    });

    it('should throw error if user not found', async () => {
      mockUsersService.findById.mockResolvedValue(null);

      await expect(controller.getProfile(mockRequest)).rejects.toThrow(
        'Kullanıcı bulunamadı',
      );
    });
  });

  describe('findOne', () => {
    it('should return user by id for admin', async () => {
      mockUsersService.findById.mockResolvedValue(mockUser);

      const result = await controller.findOne(1, mockRequest);

      const { password, ...expectedUser } = mockUser;
      expect(result).toEqual(expectedUser);
    });

    it('should return own profile for non-admin user', async () => {
      const userRequest = {
        user: {
          sub: 1,
          id: 1,
          role: UserRole.CUSTOMER,
          email: 'test@example.com',
          firstName: 'Test',
          lastName: 'User',
        },
      } as any;
      mockUsersService.findById.mockResolvedValue(mockUser);

      const result = await controller.findOne(1, userRequest);

      const { password, ...expectedUser } = mockUser;
      expect(result).toEqual(expectedUser);
    });

    it('should throw error when non-admin tries to access other user', async () => {
      const userRequest = {
        user: {
          sub: 1,
          id: 1,
          role: UserRole.CUSTOMER,
          email: 'test@example.com',
          firstName: 'Test',
          lastName: 'User',
        },
      } as any;

      await expect(controller.findOne(2, userRequest)).rejects.toThrow(
        'Bu kullanıcı bilgilerine erişim yetkiniz yok',
      );
    });
  });

  describe('create', () => {
    it('should create new user', async () => {
      const createUserDto = {
        email: 'new@example.com',
        password: 'password',
        firstName: 'New',
        lastName: 'User',
      };

      mockUsersService.create.mockResolvedValue(mockUser);

      const result = await controller.create(createUserDto);

      const { password, ...expectedUser } = mockUser;
      expect(result).toEqual(expectedUser);
      expect(mockUsersService.create).toHaveBeenCalledWith(createUserDto);
    });
  });

  describe('update', () => {
    it('should update user for admin', async () => {
      const updateUserDto = { firstName: 'Updated' };
      const updatedUser = { ...mockUser, firstName: 'Updated' };

      mockUsersService.update.mockResolvedValue(updatedUser);

      const result = await controller.update(1, updateUserDto, mockRequest);

      const { password, ...expectedUser } = updatedUser;
      expect(result).toEqual(expectedUser);
      expect(mockUsersService.update).toHaveBeenCalledWith(1, updateUserDto);
    });

    it('should allow user to update own profile', async () => {
      const userRequest = {
        user: {
          sub: 1,
          id: 1,
          role: UserRole.CUSTOMER,
          email: 'test@example.com',
          firstName: 'Test',
          lastName: 'User',
        },
      } as any;
      const updateUserDto = { firstName: 'Updated', role: UserRole.ADMIN };
      const updatedUser = { ...mockUser, firstName: 'Updated' };

      mockUsersService.update.mockResolvedValue(updatedUser);

      await controller.update(1, updateUserDto, userRequest);

      // Role should be removed for non-admin users
      expect(mockUsersService.update).toHaveBeenCalledWith(1, {
        firstName: 'Updated',
      });
    });

    it('should throw error when non-admin tries to update other user', async () => {
      const userRequest = {
        user: {
          sub: 1,
          id: 1,
          role: UserRole.CUSTOMER,
          email: 'test@example.com',
          firstName: 'Test',
          lastName: 'User',
        },
      } as any;
      const updateUserDto = { firstName: 'Updated' };

      await expect(
        controller.update(2, updateUserDto, userRequest),
      ).rejects.toThrow('Bu kullanıcı bilgilerini güncelleme yetkiniz yok');
    });
  });

  describe('updateProfile', () => {
    it('should update user profile', async () => {
      const updateUserDto = { firstName: 'Updated', role: UserRole.ADMIN };
      const updatedUser = { ...mockUser, firstName: 'Updated' };

      mockUsersService.update.mockResolvedValue(updatedUser);

      const result = await controller.updateProfile(updateUserDto, mockRequest);

      const { password, ...expectedUser } = updatedUser;
      expect(result).toEqual(expectedUser);
      // Role should be removed
      expect(mockUsersService.update).toHaveBeenCalledWith(1, {
        firstName: 'Updated',
      });
    });
  });

  describe('remove', () => {
    it('should delete user', async () => {
      mockUsersService.delete.mockResolvedValue(mockUser);

      const result = await controller.remove(2, mockRequest);

      expect(result).toEqual({ message: 'Kullanıcı başarıyla silindi' });
      expect(mockUsersService.delete).toHaveBeenCalledWith(2);
    });

    it('should throw error when admin tries to delete own account', async () => {
      await expect(controller.remove(1, mockRequest)).rejects.toThrow(
        'Kendi hesabınızı silemezsiniz',
      );
    });
  });
});
