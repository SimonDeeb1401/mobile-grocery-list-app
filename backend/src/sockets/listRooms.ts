import type { Server, Socket } from 'socket.io';
import { requireMembership } from '../controllers/lists.controller';
import { SocketEvents, listRoom } from '../types';

interface RoomAck {
  ok: boolean;
  error?: string;
}

type AckCallback = (ack: RoomAck) => void;

/**
 * Room management: a client may only join `list:{listId}` after the server
 * verifies it is an actual ListMember of that list.
 */
export function registerListRoomHandlers(_io: Server, socket: Socket): void {
  const userId = socket.data.userId as string;

  socket.on(SocketEvents.ListJoin, async (payload: { listId?: string }, ack?: AckCallback) => {
    try {
      const listId = payload?.listId;
      if (typeof listId !== 'string') {
        throw new Error('listId is required');
      }
      await requireMembership(userId, listId);
      await socket.join(listRoom(listId));
      ack?.({ ok: true });
    } catch (err) {
      ack?.({ ok: false, error: err instanceof Error ? err.message : 'Failed to join list room' });
    }
  });

  socket.on(SocketEvents.ListLeave, async (payload: { listId?: string }, ack?: AckCallback) => {
    const listId = payload?.listId;
    if (typeof listId === 'string') {
      await socket.leave(listRoom(listId));
    }
    ack?.({ ok: true });
  });
}
