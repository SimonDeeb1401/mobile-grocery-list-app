import type { Server } from 'socket.io';
import { verifyAccessToken } from '../lib/jwt';
import { registerListRoomHandlers } from './listRooms';

/**
 * Wires up Socket.io: handshake authentication with the same JWT access token
 * used for HTTP routes, then per-connection event handlers.
 */
export function registerSocketHandlers(io: Server): void {
  // Handshake auth: clients pass the access token as `auth: { token }`.
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (typeof token !== 'string' || token.length === 0) {
      return next(new Error('Authentication required'));
    }
    try {
      const payload = verifyAccessToken(token);
      socket.data.userId = payload.sub;
      return next();
    } catch {
      return next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    registerListRoomHandlers(io, socket);
  });
}
