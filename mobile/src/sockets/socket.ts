import { io, Socket } from 'socket.io-client';
import { WS_URL } from '../config/env';
import { getItem, KEYS } from '../storage/secure';

let socket: Socket | null = null;

export async function connectSocket(): Promise<Socket | null> {
  if (socket?.connected) return socket;
  const token = await getItem(KEYS.ACCESS_TOKEN);
  if (!token) return null;

  socket = io(WS_URL, {
    transports: ['websocket'],
    auth: { token },
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 8000,
  });

  return socket;
}

export function getSocket(): Socket | null {
  return socket;
}

export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
