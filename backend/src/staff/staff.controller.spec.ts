import { Test, TestingModule } from '@nestjs/testing';
import { StaffController } from './staff.controller';
import { StaffService } from './staff.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { UserRole } from '@prisma/client';

describe('StaffController', () => {
  let controller: StaffController;
  let staffService: StaffService;

  const mockStaff = {
    id: 1,
    userId: 1,
    specialization: 'Saç Kesimi',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    user: {
      id: 1,
      email: 'staff@example.com',
      firstName: 'Staff',
      lastName: 'User',
      phone: '1234567890',
      role: UserRole.STAFF,
    },
  };

  const mockStaffService = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    findByUserId: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    getDashboardData: jest.fn(),
    blockAvailability: jest.fn(),
  };

  const mockAdminRequest = {
    user: {
      sub: 1,
      id: 1,
      email: 'admin@example.com',
      role: UserRole.ADMIN,
      firstName: 'Admin',
      lastName: 'User',
    },
  } as any;

  const mockStaffRequest = {
    user: {
      sub: 1,
      id: 1,
      email: 'staff@example.com',
      role: UserRole.STAFF,
      firstName: 'Staff',
      lastName: 'User',
    },
  } as any;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [StaffController],
      providers: [
        {
          provide: StaffService,
          useValue: mockStaffService,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: jest.fn(() => true) })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: jest.fn(() => true) })
      .compile();

    controller = module.get<StaffController>(StaffController);
    staffService = module.get<StaffService>(StaffService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('should return all staff members', async () => {
      const staffList = [mockStaff];
      mockStaffService.findAll.mockResolvedValue(staffList);

      const result = await controller.findAll();

      expect(result).toEqual(staffList);
      expect(mockStaffService.findAll).toHaveBeenCalledWith(undefined);
    });

    it('should filter by active status', async () => {
      const staffList = [mockStaff];
      mockStaffService.findAll.mockResolvedValue(staffList);

      await controller.findAll(true);

      expect(mockStaffService.findAll).toHaveBeenCalledWith(true);
    });
  });

  describe('getDashboard', () => {
    it('should throw error for admin without staff ID', async () => {
      await expect(controller.getDashboard(mockAdminRequest)).rejects.toThrow(
        'Admin için staff ID gerekli',
      );
    });

    it('should return dashboard data for staff user', async () => {
      const dashboardData = {
        staff: mockStaff,
        todayAppointments: [],
        stats: {
          todayTotal: 0,
          todayPending: 0,
          todayConfirmed: 0,
          todayCompleted: 0,
        },
      };

      mockStaffService.findByUserId.mockResolvedValue(mockStaff);
      mockStaffService.getDashboardData.mockResolvedValue(dashboardData);

      const result = await controller.getDashboard(mockStaffRequest);

      expect(result).toEqual(dashboardData);
      expect(mockStaffService.findByUserId).toHaveBeenCalledWith(1);
      expect(mockStaffService.getDashboardData).toHaveBeenCalledWith(1);
    });

    it('should throw error if staff record not found', async () => {
      mockStaffService.findByUserId.mockResolvedValue(null);

      await expect(controller.getDashboard(mockStaffRequest)).rejects.toThrow(
        'Çalışan kaydı bulunamadı',
      );
    });
  });

  describe('findOne', () => {
    it('should return staff by id for admin', async () => {
      mockStaffService.findOne.mockResolvedValue(mockStaff);

      const result = await controller.findOne(1, mockAdminRequest);

      expect(result).toEqual(mockStaff);
      expect(mockStaffService.findOne).toHaveBeenCalledWith(1);
    });

    it('should return own staff record for staff user', async () => {
      mockStaffService.findByUserId.mockResolvedValue(mockStaff);
      mockStaffService.findOne.mockResolvedValue(mockStaff);

      const result = await controller.findOne(1, mockStaffRequest);

      expect(result).toEqual(mockStaff);
    });

    it('should throw error when staff tries to access other staff record', async () => {
      const otherStaff = { ...mockStaff, id: 2 };
      mockStaffService.findByUserId.mockResolvedValue(mockStaff);

      await expect(controller.findOne(2, mockStaffRequest)).rejects.toThrow(
        'Bu çalışan bilgilerine erişim yetkiniz yok',
      );
    });

    it('should throw error if staff not found', async () => {
      mockStaffService.findOne.mockResolvedValue(null);

      await expect(controller.findOne(1, mockAdminRequest)).rejects.toThrow(
        'Çalışan bulunamadı',
      );
    });
  });

  describe('getStaffDashboard', () => {
    it('should return dashboard data for specific staff', async () => {
      const dashboardData = {
        staff: mockStaff,
        todayAppointments: [],
        stats: {
          todayTotal: 0,
          todayPending: 0,
          todayConfirmed: 0,
          todayCompleted: 0,
        },
      };

      mockStaffService.getDashboardData.mockResolvedValue(dashboardData);

      const result = await controller.getStaffDashboard(1);

      expect(result).toEqual(dashboardData);
      expect(mockStaffService.getDashboardData).toHaveBeenCalledWith(1);
    });
  });

  describe('create', () => {
    it('should create new staff member', async () => {
      const createStaffDto = {
        userId: 1,
        specialization: 'Saç Kesimi',
        isActive: true,
      };

      mockStaffService.create.mockResolvedValue(mockStaff);

      const result = await controller.create(createStaffDto);

      expect(result).toEqual(mockStaff);
      expect(mockStaffService.create).toHaveBeenCalledWith(createStaffDto);
    });
  });

  describe('update', () => {
    const updateStaffDto = {
      specialization: 'Saç Boyama',
      isActive: false,
    };

    it('should update staff for admin', async () => {
      const updatedStaff = { ...mockStaff, ...updateStaffDto };
      mockStaffService.update.mockResolvedValue(updatedStaff);

      const result = await controller.update(
        1,
        updateStaffDto,
        mockAdminRequest,
      );

      expect(result).toEqual(updatedStaff);
      expect(mockStaffService.update).toHaveBeenCalledWith(1, updateStaffDto);
    });

    it('should allow staff to update own record', async () => {
      const updatedStaff = { ...mockStaff, ...updateStaffDto };
      mockStaffService.findByUserId.mockResolvedValue(mockStaff);
      mockStaffService.update.mockResolvedValue(updatedStaff);

      const result = await controller.update(
        1,
        updateStaffDto,
        mockStaffRequest,
      );

      expect(result).toEqual(updatedStaff);
    });

    it('should throw error when staff tries to update other staff record', async () => {
      mockStaffService.findByUserId.mockResolvedValue(mockStaff);

      await expect(
        controller.update(2, updateStaffDto, mockStaffRequest),
      ).rejects.toThrow('Bu çalışan bilgilerini güncelleme yetkiniz yok');
    });
  });

  describe('remove', () => {
    it('should remove staff member', async () => {
      mockStaffService.remove.mockResolvedValue(mockStaff);

      const result = await controller.remove(1);

      expect(result).toEqual({ message: 'Çalışan başarıyla silindi' });
      expect(mockStaffService.remove).toHaveBeenCalledWith(1);
    });
  });

  describe('blockAvailability', () => {
    const blockData = {
      startDate: '2024-01-01T09:00:00Z',
      endDate: '2024-01-01T17:00:00Z',
      reason: 'Tatil',
    };

    it('should block availability for admin', async () => {
      const blockRecord = { id: 1, staffId: 1 };
      mockStaffService.blockAvailability.mockResolvedValue(blockRecord);

      const result = await controller.blockAvailability(
        1,
        blockData,
        mockAdminRequest,
      );

      expect(result).toEqual(blockRecord);
      expect(mockStaffService.blockAvailability).toHaveBeenCalledWith(
        1,
        new Date(blockData.startDate),
        new Date(blockData.endDate),
        blockData.reason,
      );
    });

    it('should allow staff to block own availability', async () => {
      const blockRecord = { id: 1, staffId: 1 };
      mockStaffService.findByUserId.mockResolvedValue(mockStaff);
      mockStaffService.blockAvailability.mockResolvedValue(blockRecord);

      const result = await controller.blockAvailability(
        1,
        blockData,
        mockStaffRequest,
      );

      expect(result).toEqual(blockRecord);
    });

    it('should throw error when staff tries to block other staff availability', async () => {
      mockStaffService.findByUserId.mockResolvedValue(mockStaff);

      await expect(
        controller.blockAvailability(2, blockData, mockStaffRequest),
      ).rejects.toThrow('Bu çalışanın müsaitliğini bloke etme yetkiniz yok');
    });
  });
});
