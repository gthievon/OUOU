import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { pubClient, subClient } from '../config/redis';
import { env } from '../config/env';
import { verifyAccessToken } from '../utils/jwt';
import * as messages from '../services/messages.service';

interface ServerToClientEvents {
  'message:new': (payload: { conversationId: string; message: unknown }) => void;
  'message:read': (payload: { conversationId: string; readerId: string }) => void;
  'typing': (payload: { conversationId: string; userId: string; typing: boolean }) => void;
  'presence': (payload: { userId: string; online: boolean }) => void;
  'error': (payload: { message: string }) => void;
}

interface ClientToServerEvents {
  'conversation:join': (conversationId: string) => void;
  'conversation:leave': (conversationId: string) => void;
  'message:send': (
    payload: { conversationId: string; content: string },
    ack?: (resp: { ok: boolean; messageId?: string; error?: string }) => void,
  ) => void;
  'message:read': (payload: { conversationId: string }) => void;
  'typing': (payload: { conversationId: string; typing: boolean }) => void;
}

interface SocketData {
  userId: string;
}

export type IoServer = Server<ClientToServerEvents, ServerToClientEvents, never, SocketData>;
type AppSocket = Socket<ClientToServerEvents, ServerToClientEvents, never, SocketData>;

let io: IoServer | null = null;

export function getIo(): IoServer {
  if (!io) throw new Error('Socket.io not initialized');
  return io;
}

export async function initSockets(server: HttpServer): Promise<IoServer> {
  io = new Server<ClientToServerEvents, ServerToClientEvents, never, SocketData>(server, {
    cors: { origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN.split(','), credentials: true },
    transports: ['websocket'],
  });

  // Wait until both pub/sub clients are ready before attaching the Redis adapter
  await Promise.all([
    pubClient.status === 'ready' ? Promise.resolve() : new Promise<void>((r) => pubClient.once('ready', () => r())),
    subClient.status === 'ready' ? Promise.resolve() : new Promise<void>((r) => subClient.once('ready', () => r())),
  ]);
  io.adapter(createAdapter(pubClient, subClient));

  io.use((socket, next) => {
    const token =
      (socket.handshake.auth?.token as string | undefined) ??
      (socket.handshake.headers.authorization?.replace(/^Bearer /, '') as string | undefined);
    if (!token) return next(new Error('Missing auth token'));
    try {
      const payload = verifyAccessToken(token);
      socket.data.userId = payload.sub;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.data.userId;
    void socket.join(`user:${userId}`);

    socket.broadcast.emit('presence', { userId, online: true });

    socket.on('conversation:join', (conversationId) => {
      void socket.join(`conv:${conversationId}`);
    });

    socket.on('conversation:leave', (conversationId) => {
      void socket.leave(`conv:${conversationId}`);
    });

    socket.on('message:send', async (payload, ack) => {
      try {
        const { message, recipientId } = await messages.sendMessage(
          payload.conversationId,
          userId,
          payload.content,
        );
        io!.to(`conv:${payload.conversationId}`).emit('message:new', {
          conversationId: payload.conversationId,
          message,
        });
        // Also notify the recipient even if not currently in the conversation room
        io!.to(`user:${recipientId}`).emit('message:new', {
          conversationId: payload.conversationId,
          message,
        });
        ack?.({ ok: true, messageId: message.id });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to send';
        ack?.({ ok: false, error: msg });
        socket.emit('error', { message: msg });
      }
    });

    socket.on('message:read', async ({ conversationId }) => {
      try {
        await messages.markRead(conversationId, userId);
        io!.to(`conv:${conversationId}`).emit('message:read', {
          conversationId,
          readerId: userId,
        });
      } catch {
        /* swallow */
      }
    });

    socket.on('typing', ({ conversationId, typing }) => {
      socket.to(`conv:${conversationId}`).emit('typing', {
        conversationId,
        userId,
        typing,
      });
    });

    socket.on('disconnect', () => {
      socket.broadcast.emit('presence', { userId, online: false });
    });
  });

  return io;
}
