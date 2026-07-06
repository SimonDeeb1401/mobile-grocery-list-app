import type { Server } from 'socket.io';

/**
 * Holds the Socket.io server instance created in server.ts so controllers
 * can emit events after DB writes without importing the HTTP server.
 *
 * Stored on globalThis (not a module-level variable) because Next.js compiles
 * API routes into their own bundle: they get a separate copy of this module
 * from the one server.ts loads, but both share the same globalThis.
 */
const globalStore = globalThis as typeof globalThis & { __socketIO?: Server };

export function setIO(server: Server): void {
  globalStore.__socketIO = server;
}

export function getIO(): Server {
  const io = globalStore.__socketIO;
  if (!io) {
    throw new Error('Socket.io has not been initialised — setIO() must be called at server boot');
  }
  return io;
}
