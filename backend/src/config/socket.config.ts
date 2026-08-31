import { Server as HttpServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { env } from './env.config.js';
import { logger } from '../utils/logger.js';

export interface SocketUserSession {
  userId?: string;
  guestId?: string;
  role?: string;
}

export class SocketService {
  private static instance: SocketService;
  private io: SocketIOServer | null = null;

  private constructor() {}

  public static getInstance(): SocketService {
    if (!SocketService.instance) {
      SocketService.instance = new SocketService();
    }
    return SocketService.instance;
  }

  public init(httpServer: HttpServer): SocketIOServer {
    this.io = new SocketIOServer(httpServer, {
      cors: {
        origin: Array.from(
          new Set([
            ...env.CORS_ORIGIN.split(',').map((o) => o.trim()),
            env.FRONTEND_URL.trim(),
          ])
        ).filter(Boolean),
        methods: ['GET', 'POST'],
        credentials: true,
      },
      pingTimeout: 30000,
      pingInterval: 10000,
    });

    // Authentication middleware
    this.io.use((socket: Socket, next) => {
      try {
        const auth = socket.handshake.auth || {};
        const headers = socket.handshake.headers || {};

        const userId = auth.userId || (headers['x-user-id'] as string);
        const guestId = auth.guestId || (headers['x-guest-id'] as string) || `guest_${socket.id.substring(0, 8)}`;
        const role = auth.role || 'customer';

        socket.data = {
          userId,
          guestId,
          role,
        } as SocketUserSession;

        next();
      } catch (err) {
        logger.error('Socket authentication error:', err);
        next(new Error('Socket authentication failed'));
      }
    });

    this.io.on('connection', (socket: Socket) => {
      const session = socket.data as SocketUserSession;
      logger.info(`[Socket.IO] Client connected: ${socket.id} (User: ${session.userId || 'Guest'}, Room: ${session.guestId})`);

      // Automatically join user/guest personal notification room
      if (session.userId) {
        socket.join(`user:${session.userId}`);
      }
      if (session.guestId) {
        socket.join(`guest:${session.guestId}`);
      }

      // Initial connection greeting
      socket.emit('connected', {
        message: 'Real-time WebSocket connection established with New Kart telemetry network',
        socketId: socket.id,
        userRoom: session.userId ? `user:${session.userId}` : `guest:${session.guestId}`,
        timestamp: new Date().toISOString(),
      });

      // Join Order Tracking Room
      socket.on('order:join', (data: { orderId: string } | string) => {
        const orderId = typeof data === 'string' ? data : data?.orderId;
        if (orderId) {
          const room = `order:${orderId}`;
          socket.join(room);
          logger.info(`[Socket.IO] Socket ${socket.id} joined ${room}`);
          socket.emit('order:joined', { orderId, room, status: 'listening' });
        }
      });

      // Leave Order Tracking Room
      socket.on('order:leave', (data: { orderId: string } | string) => {
        const orderId = typeof data === 'string' ? data : data?.orderId;
        if (orderId) {
          const room = `order:${orderId}`;
          socket.leave(room);
          logger.info(`[Socket.IO] Socket ${socket.id} left ${room}`);
        }
      });

      // Heartbeat ping/pong
      socket.on('ping', () => {
        socket.emit('pong', { timestamp: new Date().toISOString() });
      });

      // Error handler
      socket.on('error', (err) => {
        logger.error(`[Socket.IO] Socket error on ${socket.id}:`, err);
      });

      socket.on('disconnect', (reason) => {
        logger.info(`[Socket.IO] Client disconnected: ${socket.id} (Reason: ${reason})`);
      });
    });

    logger.info('Socket.IO initialized successfully with rooms and authentication');
    return this.io;
  }

  public getIO(): SocketIOServer {
    if (!this.io) {
      throw new Error('Socket.IO has not been initialized. Call init(httpServer) first.');
    }
    return this.io;
  }

  public emitToAll(event: string, data: unknown): void {
    if (this.io) {
      this.io.emit(event, data);
    }
  }

  public emitToOrder(orderId: string, event: string, data: unknown): void {
    if (this.io) {
      this.io.to(`order:${orderId}`).emit(event, data);
      logger.info(`[Socket.IO] Broadcasted '${event}' to order:${orderId}`);
    }
  }

  public emitToUser(userIdOrGuestId: string, event: string, data: unknown): void {
    if (this.io) {
      this.io.to(`user:${userIdOrGuestId}`).to(`guest:${userIdOrGuestId}`).emit(event, data);
      logger.info(`[Socket.IO] Broadcasted '${event}' to user/guest:${userIdOrGuestId}`);
    }
  }
}

export const socketService = SocketService.getInstance();
