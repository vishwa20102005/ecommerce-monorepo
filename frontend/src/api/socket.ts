import { io, Socket } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

let socket: Socket | null = null;

export const getSocket = (): Socket => {
  if (!socket) {
    const guestId = localStorage.getItem('aura_guest_id') || `guest_${Math.random().toString(36).substring(2, 9)}`;
    const userId = localStorage.getItem('aura_user_id') || undefined;

    socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 15,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
      auth: {
        guestId,
        userId,
      },
    });

    socket.on('connect', () => {
      console.log(`[WebSocket] Connected to New Kart telemetry node (${socket?.id})`);
    });

    socket.on('connect_error', (err) => {
      console.warn('[WebSocket] Connection warning/error:', err.message);
    });

    socket.on('disconnect', (reason) => {
      console.log('[WebSocket] Disconnected:', reason);
    });
  }

  return socket;
};

export const joinOrderRoom = (orderId: string): void => {
  const s = getSocket();
  if (s.connected) {
    s.emit('order:join', { orderId });
  } else {
    s.once('connect', () => {
      s.emit('order:join', { orderId });
    });
  }
};

export const leaveOrderRoom = (orderId: string): void => {
  const s = getSocket();
  if (s.connected) {
    s.emit('order:leave', { orderId });
  }
};
