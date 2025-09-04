import { Test, TestingModule } from '@nestjs/testing';
import { NotificationsGateway } from './notifications.gateway';
import { AuthService } from '../auth/auth.service';
import { Socket } from 'socket.io';

/**
 * Mock Socket implementation for testing
 */
class MockSocket {
  id = 'test-socket-id';
  data: any = {};
  handshake = {
    auth: { token: 'valid-token' },
    headers: {},
  };

  emit = jest.fn();
  join = jest.fn().mockResolvedValue(undefined);
  leave = jest.fn().mockResolvedValue(undefined);
  disconnect = jest.fn();
}

/**
 * Mock AuthService for testing
 */
const mockAuthService = {
  validateToken: jest.fn(),
};

describe('NotificationsGateway', () => {
  let gateway: NotificationsGateway;
  let authService: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationsGateway,
        {
          provide: AuthService,
          useValue: mockAuthService,
        },
      ],
    }).compile();

    gateway = module.get<NotificationsGateway>(NotificationsGateway);
    authService = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(gateway).toBeDefined();
  });

  describe('handleConnection', () => {
    it('should accept valid token and add user to rooms', async () => {
      const mockSocket = new MockSocket() as unknown as Socket;
      const mockPayload = {
        sub: 1,
        email: 'test@example.com',
        role: 'CUSTOMER',
      };

      mockAuthService.validateToken.mockResolvedValue(mockPayload);

      await gateway.handleConnection(mockSocket);

      expect(mockAuthService.validateToken).toHaveBeenCalledWith('valid-token');
      expect(mockSocket.join).toHaveBeenCalledWith('user_1');
      expect(mockSocket.join).toHaveBeenCalledWith('role_CUSTOMER');
      expect(mockSocket.emit).toHaveBeenCalledWith('connected', {
        message: 'Successfully connected to notification service',
        userId: 1,
        role: 'CUSTOMER',
      });
    });

    it('should reject connection without token', async () => {
      const mockSocket = new MockSocket() as unknown as Socket;
      mockSocket.handshake.auth.token = undefined;

      await gateway.handleConnection(mockSocket);

      expect(mockSocket.disconnect).toHaveBeenCalled();
      expect(mockAuthService.validateToken).not.toHaveBeenCalled();
    });

    it('should reject connection with invalid token', async () => {
      const mockSocket = new MockSocket() as unknown as Socket;

      mockAuthService.validateToken.mockRejectedValue(
        new Error('Invalid token'),
      );

      await gateway.handleConnection(mockSocket);

      expect(mockSocket.disconnect).toHaveBeenCalled();
    });
  });

  describe('handleDisconnect', () => {
    it('should clean up user connection data', () => {
      const mockSocket = new MockSocket() as unknown as Socket;

      // Simulate connected user
      (gateway as any).connectedUsers.set('test-socket-id', '1');

      gateway.handleDisconnect(mockSocket);

      expect((gateway as any).connectedUsers.has('test-socket-id')).toBe(false);
    });
  });

  describe('handleJoinAppointment', () => {
    it('should join appointment room', async () => {
      const mockSocket = new MockSocket() as unknown as Socket;
      mockSocket.data.user = { sub: 1 };

      const result = await gateway.handleJoinAppointment(
        { appointmentId: 123 },
        mockSocket,
      );

      expect(mockSocket.join).toHaveBeenCalledWith('appointment_123');
      expect(result).toEqual({
        event: 'joined-appointment',
        data: { appointmentId: 123, success: true },
      });
    });
  });

  describe('handleLeaveAppointment', () => {
    it('should leave appointment room', async () => {
      const mockSocket = new MockSocket() as unknown as Socket;
      mockSocket.data.user = { sub: 1 };

      const result = await gateway.handleLeaveAppointment(
        { appointmentId: 123 },
        mockSocket,
      );

      expect(mockSocket.leave).toHaveBeenCalledWith('appointment_123');
      expect(result).toEqual({
        event: 'left-appointment',
        data: { appointmentId: 123, success: true },
      });
    });
  });

  describe('handlePing', () => {
    it('should respond with pong', () => {
      const mockSocket = new MockSocket() as unknown as Socket;
      mockSocket.data.user = { sub: 1 };

      const result = gateway.handlePing(mockSocket);

      expect(result.event).toBe('pong');
      expect(result.data.message).toBe('pong');
      expect(result.data.userId).toBe(1);
      expect(result.data.timestamp).toBeDefined();
    });
  });

  describe('notification methods', () => {
    beforeEach(() => {
      // Mock server
      (gateway as any).server = {
        to: jest.fn().mockReturnThis(),
        emit: jest.fn(),
      };
    });

    it('should send notification to specific user', () => {
      const mockServer = (gateway as any).server;

      gateway.sendToUser(1, 'test-event', { message: 'test' });

      expect(mockServer.to).toHaveBeenCalledWith('user_1');
      expect(mockServer.emit).toHaveBeenCalledWith('test-event', {
        message: 'test',
        timestamp: expect.any(String),
      });
    });

    it('should send notification to role', () => {
      const mockServer = (gateway as any).server;

      gateway.sendToRole('ADMIN', 'test-event', { message: 'test' });

      expect(mockServer.to).toHaveBeenCalledWith('role_ADMIN');
      expect(mockServer.emit).toHaveBeenCalledWith('test-event', {
        message: 'test',
        timestamp: expect.any(String),
      });
    });

    it('should broadcast to all users', () => {
      const mockServer = (gateway as any).server;

      gateway.broadcast('test-event', { message: 'test' });

      expect(mockServer.emit).toHaveBeenCalledWith('test-event', {
        message: 'test',
        timestamp: expect.any(String),
      });
    });

    it('should send appointment notification', () => {
      const mockServer = (gateway as any).server;

      gateway.sendAppointmentNotification(123, 'appointment-update', {
        status: 'confirmed',
      });

      expect(mockServer.to).toHaveBeenCalledWith('appointment_123');
      expect(mockServer.emit).toHaveBeenCalledWith('appointment-update', {
        status: 'confirmed',
        appointmentId: 123,
        timestamp: expect.any(String),
      });
    });
  });

  describe('utility methods', () => {
    it('should return connected users count', () => {
      (gateway as any).connectedUsers.set('socket1', 'user1');
      (gateway as any).connectedUsers.set('socket2', 'user2');

      const count = gateway.getConnectedUsersCount();

      expect(count).toBe(2);
    });

    it('should check if user is connected', () => {
      (gateway as any).connectedUsers.set('socket1', '1');
      (gateway as any).connectedUsers.set('socket2', '2');

      expect(gateway.isUserConnected(1)).toBe(true);
      expect(gateway.isUserConnected(3)).toBe(false);
    });
  });
});
