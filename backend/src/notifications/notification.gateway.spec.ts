import { Test, TestingModule } from '@nestjs/testing';
import { NotificationGateway } from './notification.gateway';
import { NotificationService } from './notification.service';
import { Server, Socket } from 'socket.io';

describe('NotificationGateway', () => {
  let gateway: NotificationGateway;
  let notificationService: NotificationService;
  let mockServer: Partial<Server>;
  let mockSocket: Partial<Socket>;

  const mockUser = {
    id: 1,
    email: 'test@example.com',
    firstName: 'Test',
    lastName: 'User',
    role: 'CUSTOMER',
    phone: '+905551234567',
  };

  beforeEach(async () => {
    mockServer = {
      to: jest.fn().mockReturnThis(),
      emit: jest.fn(),
    };

    mockSocket = {
      id: 'socket123',
      data: {},
      handshake: {
        auth: { token: 'Bearer valid-token' },
        headers: {},
      },
      join: jest.fn(),
      leave: jest.fn(),
      emit: jest.fn(),
      disconnect: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationGateway,
        {
          provide: NotificationService,
          useValue: {
            validateUserToken: jest.fn(),
            updateUserPreferences: jest.fn(),
          },
        },
      ],
    }).compile();

    gateway = module.get<NotificationGateway>(NotificationGateway);
    notificationService = module.get<NotificationService>(NotificationService);

    // Mock server'ı gateway'e ata
    gateway.server = mockServer as Server;
  });

  it('should be defined', () => {
    expect(gateway).toBeDefined();
  });

  describe('afterInit', () => {
    it('should log initialization', () => {
      const logSpy = jest.spyOn(gateway['logger'], 'log');

      gateway.afterInit(mockServer as Server);

      expect(logSpy).toHaveBeenCalledWith('WebSocket Gateway initialized');
    });
  });

  describe('handleConnection', () => {
    it('should handle valid connection', async () => {
      jest
        .spyOn(notificationService, 'validateUserToken')
        .mockResolvedValue(mockUser);
      const logSpy = jest.spyOn(gateway['logger'], 'log');

      await gateway.handleConnection(mockSocket as Socket);

      expect(notificationService.validateUserToken).toHaveBeenCalledWith(
        'Bearer valid-token',
      );
      expect(mockSocket.join).toHaveBeenCalledWith('user_1');
      expect(mockSocket.join).toHaveBeenCalledWith('role_CUSTOMER');
      expect(mockSocket.emit).toHaveBeenCalledWith('connected', {
        message: 'Successfully connected to notifications',
        userId: 1,
      });
      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining('User 1 (test@example.com) connected'),
      );
    });

    it('should disconnect client without token', async () => {
      mockSocket.handshake = { auth: {}, headers: {} };
      const warnSpy = jest.spyOn(gateway['logger'], 'warn');

      await gateway.handleConnection(mockSocket as Socket);

      expect(mockSocket.disconnect).toHaveBeenCalled();
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('connected without token'),
      );
    });

    it('should disconnect client with invalid token', async () => {
      jest
        .spyOn(notificationService, 'validateUserToken')
        .mockResolvedValue(null);
      const warnSpy = jest.spyOn(gateway['logger'], 'warn');

      await gateway.handleConnection(mockSocket as Socket);

      expect(mockSocket.disconnect).toHaveBeenCalled();
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('Invalid token'),
      );
    });

    it('should handle connection error', async () => {
      jest
        .spyOn(notificationService, 'validateUserToken')
        .mockRejectedValue(new Error('Token validation failed'));
      const errorSpy = jest.spyOn(gateway['logger'], 'error');

      await gateway.handleConnection(mockSocket as Socket);

      expect(mockSocket.disconnect).toHaveBeenCalled();
      expect(errorSpy).toHaveBeenCalledWith(
        expect.stringContaining('Connection error'),
        expect.any(Error),
      );
    });
  });

  describe('handleDisconnect', () => {
    it('should handle disconnection', () => {
      // Simulate connected user
      gateway['connectedUsers'].set('socket123', '1');
      const logSpy = jest.spyOn(gateway['logger'], 'log');

      gateway.handleDisconnect(mockSocket as Socket);

      expect(gateway['connectedUsers'].has('socket123')).toBeFalsy();
      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining('User 1 disconnected'),
      );
    });

    it('should handle disconnection of unknown socket', () => {
      const logSpy = jest.spyOn(gateway['logger'], 'log');

      gateway.handleDisconnect(mockSocket as Socket);

      expect(logSpy).not.toHaveBeenCalled();
    });
  });

  describe('sendToUser', () => {
    it('should send message to specific user', () => {
      const userId = 1;
      const event = 'test-event';
      const data = { message: 'test' };

      gateway.sendToUser(userId, event, data);

      expect(mockServer.to).toHaveBeenCalledWith('user_1');
      expect(mockServer.emit).toHaveBeenCalledWith(event, data);
    });
  });

  describe('sendToRole', () => {
    it('should send message to specific role', () => {
      const role = 'ADMIN';
      const event = 'test-event';
      const data = { message: 'test' };

      gateway.sendToRole(role, event, data);

      expect(mockServer.to).toHaveBeenCalledWith('role_ADMIN');
      expect(mockServer.emit).toHaveBeenCalledWith(event, data);
    });
  });

  describe('broadcast', () => {
    it('should broadcast message to all users', () => {
      const event = 'test-event';
      const data = { message: 'test' };

      gateway.broadcast(event, data);

      expect(mockServer.emit).toHaveBeenCalledWith(event, data);
    });
  });

  describe('sendAppointmentUpdate', () => {
    it('should send appointment update', () => {
      const appointmentId = 1;
      const event = 'appointment-updated';
      const data = { status: 'confirmed' };

      gateway.sendAppointmentUpdate(appointmentId, event, data);

      expect(mockServer.to).toHaveBeenCalledWith('appointment_1');
      expect(mockServer.emit).toHaveBeenCalledWith(event, data);
    });
  });

  describe('handleJoinAppointment', () => {
    it('should join appointment room', async () => {
      const appointmentId = 1;

      const result = await gateway.handleJoinAppointment(
        mockSocket as Socket,
        appointmentId,
      );

      expect(mockSocket.join).toHaveBeenCalledWith('appointment_1');
      expect(result).toEqual({
        event: 'joined-appointment',
        data: {
          appointmentId: 1,
          message: 'Successfully joined appointment room',
        },
      });
    });
  });

  describe('handleLeaveAppointment', () => {
    it('should leave appointment room', async () => {
      const appointmentId = 1;

      const result = await gateway.handleLeaveAppointment(
        mockSocket as Socket,
        appointmentId,
      );

      expect(mockSocket.leave).toHaveBeenCalledWith('appointment_1');
      expect(result).toEqual({
        event: 'left-appointment',
        data: {
          appointmentId: 1,
          message: 'Successfully left appointment room',
        },
      });
    });
  });

  describe('handlePing', () => {
    it('should respond to ping with pong', () => {
      const result = gateway.handlePing(mockSocket as Socket);

      expect(result).toEqual({
        event: 'pong',
        data: {
          timestamp: expect.any(String),
        },
      });
    });
  });

  describe('handleUpdatePreferences', () => {
    beforeEach(() => {
      mockSocket.data = { user: mockUser };
    });

    it('should update user preferences', async () => {
      const preferences = { emailEnabled: false };
      jest
        .spyOn(notificationService, 'updateUserPreferences')
        .mockResolvedValue();

      const result = await gateway.handleUpdatePreferences(
        mockSocket as Socket,
        preferences,
      );

      expect(notificationService.updateUserPreferences).toHaveBeenCalledWith(
        1,
        preferences,
      );
      expect(result).toEqual({
        event: 'preferences-updated',
        data: {
          message: 'Notification preferences updated successfully',
        },
      });
    });

    it('should handle unauthenticated user', async () => {
      mockSocket.data = {};

      const result = await gateway.handleUpdatePreferences(
        mockSocket as Socket,
        {},
      );

      expect(result).toEqual({
        event: 'error',
        data: {
          message: 'User not authenticated',
        },
      });
    });

    it('should handle update error', async () => {
      const preferences = { emailEnabled: false };
      jest
        .spyOn(notificationService, 'updateUserPreferences')
        .mockRejectedValue(new Error('Update failed'));
      const errorSpy = jest.spyOn(gateway['logger'], 'error');

      const result = await gateway.handleUpdatePreferences(
        mockSocket as Socket,
        preferences,
      );

      expect(errorSpy).toHaveBeenCalledWith(
        'Error updating preferences:',
        expect.any(Error),
      );
      expect(result).toEqual({
        event: 'error',
        data: {
          message: 'Failed to update preferences',
        },
      });
    });
  });
});
