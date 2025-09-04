import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

/**
 * Typed Socket interface
 */
interface TypedSocket extends Socket {
  data: SocketClientData;
}
import { Injectable, Logger } from '@nestjs/common';
import { AuthService } from '../auth/auth.service';
import { JwtPayload } from '../auth/interfaces/auth.interface';

/**
 * Socket client data interface
 */
interface SocketClientData {
  user?: JwtPayload;
}

/**
 * WebSocket Gateway - Gerçek zamanlı bildirim sistemi
 * Socket.io kullanarak istemcilerle gerçek zamanlı iletişim sağlar
 */
@Injectable()
@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  },
  namespace: '/notifications',
})
export class NotificationsGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(NotificationsGateway.name);
  private connectedUsers = new Map<string, string>(); // socketId -> userId

  constructor(private authService: AuthService) {}

  /**
   * İstemci bağlandığında çalışır
   * JWT token doğrulaması yapar ve kullanıcıyı odaya ekler
   */
  async handleConnection(client: TypedSocket) {
    try {
      // Token'ı handshake'den al
      const token =
        client.handshake.auth.token ||
        client.handshake.headers.authorization?.replace('Bearer ', '');

      if (!token) {
        this.logger.warn(`Connection rejected: No token provided`);
        client.disconnect();
        return;
      }

      // Token'ı doğrula
      const payload: JwtPayload = await this.authService.validateToken(token);
      if (!payload) {
        this.logger.warn(`Connection rejected: Invalid token`);
        client.disconnect();
        return;
      }

      // Kullanıcı bilgilerini socket'e ekle
      client.data.user = payload;
      this.connectedUsers.set(client.id, payload.sub.toString());

      // Kullanıcıyı kendi odasına ekle
      await client.join(`user_${payload.sub}`);

      // Rol bazlı odalara ekle
      await client.join(`role_${payload.role}`);

      this.logger.log(
        `User ${payload.sub} (${payload.role}) connected with socket ${client.id}`,
      );

      // Bağlantı onayı gönder
      client.emit('connected', {
        message: 'Successfully connected to notification service',
        userId: payload.sub,
        role: payload.role,
      });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Connection error: ${errorMessage}`);
      client.disconnect();
    }
  }

  /**
   * İstemci bağlantısı kesildiğinde çalışır
   */
  handleDisconnect(client: TypedSocket) {
    const userId = this.connectedUsers.get(client.id);
    if (userId) {
      this.connectedUsers.delete(client.id);
      this.logger.log(`User ${userId} disconnected`);
    }
  }

  /**
   * Belirli bir kullanıcıya bildirim gönderir
   */
  sendToUser(userId: number, event: string, data: Record<string, unknown>) {
    this.server.to(`user_${userId}`).emit(event, {
      ...data,
      timestamp: new Date().toISOString(),
    });
    this.logger.debug(`Sent ${event} to user ${userId}`);
  }

  /**
   * Belirli bir role sahip tüm kullanıcılara bildirim gönderir
   */
  sendToRole(role: string, event: string, data: Record<string, unknown>) {
    this.server.to(`role_${role}`).emit(event, {
      ...data,
      timestamp: new Date().toISOString(),
    });
    this.logger.debug(`Sent ${event} to role ${role}`);
  }

  /**
   * Tüm bağlı kullanıcılara bildirim gönderir
   */
  broadcast(event: string, data: Record<string, unknown>) {
    this.server.emit(event, {
      ...data,
      timestamp: new Date().toISOString(),
    });
    this.logger.debug(`Broadcasted ${event} to all users`);
  }

  /**
   * Randevu ile ilgili bildirim gönderir
   */
  sendAppointmentNotification(
    appointmentId: number,
    event: string,
    data: unknown,
  ) {
    // Randevu odasındaki herkese gönder
    this.server.to(`appointment_${appointmentId}`).emit(event, {
      ...(typeof data === 'object' && data !== null ? data : {}),
      appointmentId,
      timestamp: new Date().toISOString(),
    });
    this.logger.debug(
      `Sent appointment ${event} for appointment ${appointmentId}`,
    );
  }

  /**
   * İstemci randevu odasına katılır
   */
  @SubscribeMessage('join-appointment')
  async handleJoinAppointment(
    @MessageBody() data: { appointmentId: number },
    @ConnectedSocket() client: TypedSocket,
  ) {
    await client.join(`appointment_${data.appointmentId}`);
    this.logger.debug(
      `User ${client.data.user?.sub} joined appointment room ${data.appointmentId}`,
    );

    return {
      event: 'joined-appointment',
      data: { appointmentId: data.appointmentId, success: true },
    };
  }

  /**
   * İstemci randevu odasından ayrılır
   */
  @SubscribeMessage('leave-appointment')
  async handleLeaveAppointment(
    @MessageBody() data: { appointmentId: number },
    @ConnectedSocket() client: TypedSocket,
  ) {
    await client.leave(`appointment_${data.appointmentId}`);
    this.logger.debug(
      `User ${client.data.user?.sub} left appointment room ${data.appointmentId}`,
    );

    return {
      event: 'left-appointment',
      data: { appointmentId: data.appointmentId, success: true },
    };
  }

  /**
   * Ping-pong için test endpoint'i
   */
  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: TypedSocket) {
    return {
      event: 'pong',
      data: {
        message: 'pong',
        userId: client.data.user?.sub,
        timestamp: new Date().toISOString(),
      },
    };
  }

  /**
   * Bağlı kullanıcı sayısını döndürür
   */
  getConnectedUsersCount(): number {
    return this.connectedUsers.size;
  }

  /**
   * Belirli bir kullanıcının bağlı olup olmadığını kontrol eder
   */
  isUserConnected(userId: number): boolean {
    return Array.from(this.connectedUsers.values()).includes(userId.toString());
  }
}
