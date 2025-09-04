import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger, UseGuards, Injectable } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { NotificationService } from './notification.service';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';

export interface RealTimeEvent {
  type: string;
  userId?: number;
  role?: string;
  data: any;
  timestamp: Date;
}

/**
 * WebSocket Gateway - Gerçek zamanlı bildirimler için
 * Socket.io kullanarak client'larla real-time iletişim kurar
 * Event-driven architecture ile real-time broadcasting sağlar
 */
@Injectable()
@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  },
  namespace: '/notifications',
})
export class NotificationGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(NotificationGateway.name);
  private connectedUsers = new Map<string, string>(); // socketId -> userId
  private userSockets = new Map<string, Set<string>>(); // userId -> Set<socketId>
  private connectionStats = {
    totalConnections: 0,
    activeConnections: 0,
    peakConnections: 0,
    lastReset: new Date(),
  };

  constructor(
    private notificationService: NotificationService,
    private eventEmitter: EventEmitter2,
  ) {}

  /**
   * Gateway başlatıldığında çalışır
   * @param server Socket.io server instance
   */
  afterInit(server: Server) {
    this.logger.log(
      `WebSocket Gateway initialized with ${server.engine.clientsCount} clients`,
    );

    // Connection monitoring
    setInterval(() => {
      this.logConnectionStats();
    }, 60000); // Her dakika

    // Event emitter'ları dinle
    this.setupEventListeners();
  }

  /**
   * Event listener'ları kurar
   */
  private setupEventListeners(): void {
    // Appointment events
    this.eventEmitter.on('appointment.created', (data) => {
      this.handleAppointmentCreated(data);
    });

    this.eventEmitter.on('appointment.confirmed', (data) => {
      this.handleAppointmentConfirmed(data);
    });

    this.eventEmitter.on('appointment.cancelled', (data) => {
      this.handleAppointmentCancelled(data);
    });

    this.eventEmitter.on('appointment.rescheduled', (data) => {
      this.handleAppointmentRescheduled(data);
    });

    // Payment events
    this.eventEmitter.on('payment.received', (data) => {
      this.handlePaymentReceived(data);
    });

    // System events
    this.eventEmitter.on('system.maintenance', (data) => {
      this.handleSystemMaintenance(data);
    });

    this.logger.log('Event listeners configured');
  }

  /**
   * Yeni client bağlandığında çalışır
   * @param client Bağlanan client socket
   */
  async handleConnection(client: Socket) {
    try {
      this.connectionStats.totalConnections++;
      this.connectionStats.activeConnections++;

      if (
        this.connectionStats.activeConnections >
        this.connectionStats.peakConnections
      ) {
        this.connectionStats.peakConnections =
          this.connectionStats.activeConnections;
      }

      // Token'ı handshake'den al
      const token =
        client.handshake.auth?.token || client.handshake.headers?.authorization;

      if (!token) {
        this.logger.warn(`Client ${client.id} connected without token`);
        client.emit('error', { message: 'Authentication required' });
        client.disconnect();
        return;
      }

      // Token'ı doğrula ve kullanıcı bilgilerini al
      const user = await this.notificationService.validateUserToken(token);

      if (!user) {
        this.logger.warn(`Invalid token for client ${client.id}`);
        client.emit('error', { message: 'Invalid authentication token' });
        client.disconnect();
        return;
      }

      // Client'ı kullanıcı odasına ekle
      client.data.user = user;
      this.connectedUsers.set(client.id, user.id.toString());

      // User socket mapping'i güncelle
      if (!this.userSockets.has(user.id.toString())) {
        this.userSockets.set(user.id.toString(), new Set());
      }
      this.userSockets.get(user.id.toString())!.add(client.id);

      // Kullanıcı-specific room'a katıl
      await client.join(`user_${user.id}`);

      // Role-specific room'a katıl
      await client.join(`role_${user.role}`);

      // Global room'a katıl (broadcast için)
      await client.join('all_users');

      this.logger.log(
        `User ${user.id} (${user.email}) connected with socket ${client.id}`,
      );

      // Kullanıcıya bağlantı onayı gönder
      client.emit('connected', {
        message: 'Successfully connected to notifications',
        userId: user.id,
        timestamp: new Date().toISOString(),
        serverTime: Date.now(),
      });

      // Kullanıcıya pending notification'ları gönder
      this.sendPendingNotifications(user.id);
    } catch (error) {
      this.logger.error(`Connection error for client ${client.id}:`, error);
      client.emit('error', { message: 'Connection failed' });
      client.disconnect();
    }
  }

  /**
   * Client bağlantısı kesildiğinde çalışır
   * @param client Bağlantısı kesilen client socket
   */
  handleDisconnect(client: Socket) {
    const userId = this.connectedUsers.get(client.id);

    if (userId) {
      this.connectedUsers.delete(client.id);

      // User socket mapping'den kaldır
      const userSocketSet = this.userSockets.get(userId);
      if (userSocketSet) {
        userSocketSet.delete(client.id);
        if (userSocketSet.size === 0) {
          this.userSockets.delete(userId);
        }
      }

      this.connectionStats.activeConnections--;

      this.logger.log(`User ${userId} disconnected (socket ${client.id})`);
    } else {
      this.connectionStats.activeConnections--;
    }
  }

  /**
   * Belirli bir kullanıcıya bildirim gönderir
   * @param userId Hedef kullanıcı ID'si
   * @param event Event adı
   * @param data Gönderilecek veri
   */
  sendToUser(userId: number, event: string, data: any) {
    this.server.to(`user_${userId}`).emit(event, data);
    this.logger.debug(`Sent ${event} to user ${userId}`);
  }

  /**
   * Belirli bir role sahip tüm kullanıcılara bildirim gönderir
   * @param role Hedef rol
   * @param event Event adı
   * @param data Gönderilecek veri
   */
  sendToRole(role: string, event: string, data: any) {
    this.server.to(`role_${role}`).emit(event, data);
    this.logger.debug(`Sent ${event} to role ${role}`);
  }

  /**
   * Tüm bağlı kullanıcılara bildirim gönderir
   * @param event Event adı
   * @param data Gönderilecek veri
   */
  broadcast(event: string, data: any) {
    this.server.emit(event, data);
    this.logger.debug(`Broadcasted ${event} to all users`);
  }

  /**
   * Randevu ile ilgili bildirim gönderir
   * @param appointmentId Randevu ID'si
   * @param event Event adı
   * @param data Gönderilecek veri
   */
  sendAppointmentUpdate(appointmentId: number, event: string, data: any) {
    this.server.to(`appointment_${appointmentId}`).emit(event, data);
    this.logger.debug(
      `Sent appointment ${event} for appointment ${appointmentId}`,
    );
  }

  /**
   * Client'ın randevu odasına katılması
   * @param client Client socket
   * @param appointmentId Randevu ID'si
   */
  @SubscribeMessage('join-appointment')
  async handleJoinAppointment(
    @ConnectedSocket() client: Socket,
    @MessageBody() appointmentId: number,
  ) {
    await client.join(`appointment_${appointmentId}`);
    this.logger.debug(
      `Client ${client.id} joined appointment room ${appointmentId}`,
    );

    return {
      event: 'joined-appointment',
      data: { appointmentId, message: 'Successfully joined appointment room' },
    };
  }

  /**
   * Client'ın randevu odasından ayrılması
   * @param client Client socket
   * @param appointmentId Randevu ID'si
   */
  @SubscribeMessage('leave-appointment')
  async handleLeaveAppointment(
    @ConnectedSocket() client: Socket,
    @MessageBody() appointmentId: number,
  ) {
    await client.leave(`appointment_${appointmentId}`);
    this.logger.debug(
      `Client ${client.id} left appointment room ${appointmentId}`,
    );

    return {
      event: 'left-appointment',
      data: { appointmentId, message: 'Successfully left appointment room' },
    };
  }

  /**
   * Ping-pong için heartbeat
   * @param client Client socket
   */
  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: Socket) {
    this.logger.debug(`Ping received from client ${client.id}`);
    return {
      event: 'pong',
      data: { timestamp: new Date().toISOString() },
    };
  }

  /**
   * Bildirim tercihlerini güncelleme
   * @param client Client socket
   * @param preferences Yeni tercihler
   */
  @SubscribeMessage('update-preferences')
  @UseGuards(JwtAuthGuard)
  async handleUpdatePreferences(
    @ConnectedSocket() client: Socket,
    @MessageBody() preferences: any,
  ) {
    try {
      const userId = client.data.user?.id;
      if (!userId) {
        return {
          event: 'error',
          data: { message: 'User not authenticated' },
        };
      }

      await this.notificationService.updateUserPreferences(userId, preferences);

      return {
        event: 'preferences-updated',
        data: { message: 'Notification preferences updated successfully' },
      };
    } catch (error) {
      this.logger.error('Error updating preferences:', error);
      return {
        event: 'error',
        data: { message: 'Failed to update preferences' },
      };
    }
  }

  /**
   * Event handler'ları
   */

  /**
   * Randevu oluşturulduğunda çalışır
   * @param data Randevu verileri
   */
  @OnEvent('appointment.created')
  private handleAppointmentCreated(data: any): void {
    try {
      // Müşteriye bildirim
      if (data.userId) {
        this.sendToUser(data.userId, 'appointment_created', {
          appointmentId: data.id,
          trackingNumber: data.trackingNumber,
          service: data.service?.name,
          date: data.appointmentDate,
          message: `Randevunuz oluşturuldu. Takip numarası: ${data.trackingNumber}`,
          timestamp: new Date().toISOString(),
        });
      }

      // Staff ve admin'lere bildirim
      this.sendToRole('ADMIN', 'new_appointment', {
        appointmentId: data.id,
        trackingNumber: data.trackingNumber,
        service: data.service?.name,
        customerName: data.user
          ? `${data.user.firstName} ${data.user.lastName}`
          : 'Misafir',
        date: data.appointmentDate,
        message: `Yeni randevu: ${data.service?.name}`,
        timestamp: new Date().toISOString(),
      });

      this.sendToRole('STAFF', 'new_appointment', {
        appointmentId: data.id,
        trackingNumber: data.trackingNumber,
        service: data.service?.name,
        customerName: data.user
          ? `${data.user.firstName} ${data.user.lastName}`
          : 'Misafir',
        date: data.appointmentDate,
        message: `Yeni randevu: ${data.service?.name}`,
        timestamp: new Date().toISOString(),
      });

      this.logger.debug(`Broadcasted appointment created: ${data.id}`);
    } catch (error) {
      this.logger.error('Error handling appointment created event:', error);
    }
  }

  /**
   * Randevu onaylandığında çalışır
   * @param data Randevu verileri
   */
  @OnEvent('appointment.confirmed')
  private handleAppointmentConfirmed(data: any): void {
    try {
      if (data.userId) {
        this.sendToUser(data.userId, 'appointment_confirmed', {
          appointmentId: data.id,
          trackingNumber: data.trackingNumber,
          service: data.service?.name,
          date: data.appointmentDate,
          staff: data.staff
            ? `${data.staff.user.firstName} ${data.staff.user.lastName}`
            : null,
          message: `Randevunuz onaylandı: ${data.service?.name}`,
          timestamp: new Date().toISOString(),
        });
      }

      // Appointment room'a bildirim gönder
      this.sendAppointmentUpdate(data.id, 'appointment_confirmed', {
        status: 'CONFIRMED',
        confirmedAt: new Date().toISOString(),
        staff: data.staff,
      });

      this.logger.debug(`Broadcasted appointment confirmed: ${data.id}`);
    } catch (error) {
      this.logger.error('Error handling appointment confirmed event:', error);
    }
  }

  /**
   * Randevu iptal edildiğinde çalışır
   * @param data Randevu verileri
   */
  @OnEvent('appointment.cancelled')
  private handleAppointmentCancelled(data: any): void {
    try {
      if (data.userId) {
        this.sendToUser(data.userId, 'appointment_cancelled', {
          appointmentId: data.id,
          trackingNumber: data.trackingNumber,
          service: data.service?.name,
          date: data.appointmentDate,
          reason: data.reason,
          message: `Randevunuz iptal edildi: ${data.service?.name}`,
          timestamp: new Date().toISOString(),
        });
      }

      // Appointment room'a bildirim gönder
      this.sendAppointmentUpdate(data.id, 'appointment_cancelled', {
        status: 'CANCELLED',
        cancelledAt: new Date().toISOString(),
        reason: data.reason,
      });

      this.logger.debug(`Broadcasted appointment cancelled: ${data.id}`);
    } catch (error) {
      this.logger.error('Error handling appointment cancelled event:', error);
    }
  }

  /**
   * Randevu yeniden planlandığında çalışır
   * @param data Randevu verileri
   */
  @OnEvent('appointment.rescheduled')
  private handleAppointmentRescheduled(data: any): void {
    try {
      if (data.userId) {
        this.sendToUser(data.userId, 'appointment_rescheduled', {
          appointmentId: data.id,
          trackingNumber: data.trackingNumber,
          service: data.service?.name,
          oldDate: data.oldDate,
          newDate: data.appointmentDate,
          message: `Randevunuz yeniden planlandı: ${data.service?.name}`,
          timestamp: new Date().toISOString(),
        });
      }

      // Appointment room'a bildirim gönder
      this.sendAppointmentUpdate(data.id, 'appointment_rescheduled', {
        oldDate: data.oldDate,
        newDate: data.appointmentDate,
        rescheduledAt: new Date().toISOString(),
      });

      this.logger.debug(`Broadcasted appointment rescheduled: ${data.id}`);
    } catch (error) {
      this.logger.error('Error handling appointment rescheduled event:', error);
    }
  }

  /**
   * Ödeme alındığında çalışır
   * @param data Ödeme verileri
   */
  @OnEvent('payment.received')
  private handlePaymentReceived(data: any): void {
    try {
      if (data.appointment?.userId) {
        this.sendToUser(data.appointment.userId, 'payment_received', {
          paymentId: data.id,
          amount: data.amount,
          transactionId: data.transactionId,
          appointmentId: data.appointmentId,
          message: `Ödemeniz alındı: ${data.amount} TL`,
          timestamp: new Date().toISOString(),
        });
      }

      this.logger.debug(`Broadcasted payment received: ${data.id}`);
    } catch (error) {
      this.logger.error('Error handling payment received event:', error);
    }
  }

  /**
   * Sistem bakımı bildirimi
   * @param data Bakım verileri
   */
  @OnEvent('system.maintenance')
  private handleSystemMaintenance(data: any): void {
    try {
      this.broadcast('system_maintenance', {
        message: data.message,
        scheduledTime: data.scheduledTime,
        timestamp: new Date().toISOString(),
      });

      this.logger.debug('Broadcasted system maintenance notification');
    } catch (error) {
      this.logger.error('Error handling system maintenance event:', error);
    }
  }

  /**
   * Gelişmiş broadcasting metodları
   */

  /**
   * Kullanıcının pending notification'larını gönderir
   * @param userId Kullanıcı ID'si
   */
  private sendPendingNotifications(userId: number): void {
    try {
      // Bu kısımda kullanıcının bekleyen bildirimlerini veritabanından alıp gönderebiliriz
      // Şimdilik basit bir implementasyon
      this.sendToUser(userId, 'pending_notifications', {
        count: 0,
        notifications: [],
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      this.logger.error('Error sending pending notifications:', error);
    }
  }

  /**
   * Connection istatistiklerini loglar
   */
  private logConnectionStats(): void {
    this.logger.log(
      `Connection Stats: Active: ${this.connectionStats.activeConnections}, Peak: ${this.connectionStats.peakConnections}, Total: ${this.connectionStats.totalConnections}`,
    );
  }

  /**
   * Gelişmiş kullanıcı bildirim gönderme
   * @param userId Kullanıcı ID'si
   * @param event Event adı
   * @param data Veri
   * @param options Ek seçenekler
   */
  sendToUserAdvanced(
    userId: number,
    event: string,
    data: any,
    options?: {
      persistent?: boolean;
      priority?: 'low' | 'medium' | 'high' | 'urgent';
      expiry?: Date;
    },
  ): void {
    try {
      const payload = {
        ...data,
        priority: options?.priority || 'medium',
        persistent: options?.persistent || false,
        expiry: options?.expiry?.toISOString(),
        timestamp: new Date().toISOString(),
      };

      this.server.to(`user_${userId}`).emit(event, payload);
      this.logger.debug(`Sent advanced ${event} to user ${userId}`);

      // Persistent notification'ları veritabanına kaydet
      if (options?.persistent) {
        // Bu kısımda persistent notification'ı veritabanına kaydedebiliriz
      }
    } catch (error) {
      this.logger.error(
        `Error sending advanced notification to user ${userId}:`,
        error,
      );
    }
  }

  /**
   * Bulk notification gönderme
   * @param userIds Kullanıcı ID'leri
   * @param event Event adı
   * @param data Veri
   */
  sendToMultipleUsers(userIds: number[], event: string, data: any): void {
    try {
      const payload = {
        ...data,
        timestamp: new Date().toISOString(),
      };

      userIds.forEach((userId) => {
        this.server.to(`user_${userId}`).emit(event, payload);
      });

      this.logger.debug(`Sent ${event} to ${userIds.length} users`);
    } catch (error) {
      this.logger.error('Error sending bulk notifications:', error);
    }
  }

  /**
   * Conditional broadcasting
   * @param condition Koşul fonksiyonu
   * @param event Event adı
   * @param data Veri
   */
  broadcastConditional(
    condition: (userId: string) => boolean,
    event: string,
    data: any,
  ): void {
    try {
      const payload = {
        ...data,
        timestamp: new Date().toISOString(),
      };

      this.connectedUsers.forEach((userId, socketId) => {
        if (condition(userId)) {
          this.server.to(socketId).emit(event, payload);
        }
      });

      this.logger.debug(`Sent conditional ${event}`);
    } catch (error) {
      this.logger.error('Error sending conditional broadcast:', error);
    }
  }

  /**
   * Gateway istatistiklerini döner
   */
  getGatewayStats(): any {
    return {
      ...this.connectionStats,
      connectedUsers: this.connectedUsers.size,
      uniqueUsers: this.userSockets.size,
      rooms: this.server.sockets.adapter.rooms.size,
    };
  }
}
