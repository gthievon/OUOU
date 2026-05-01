import http from 'http';
import { createApp } from './app';
import { env } from './config/env';
import { connectDatabase, disconnectDatabase } from './config/db';
import { disconnectRedis } from './config/redis';
import { initSockets } from './sockets';

async function main() {
  await connectDatabase();
  console.log('[db] connected');

  const app = createApp();
  const server = http.createServer(app);

  await initSockets(server);
  console.log('[ws] socket.io ready');

  server.listen(env.PORT, () => {
    console.log(`[server] OUOU API listening on :${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = async (sig: string) => {
    console.log(`[server] ${sig} received, shutting down...`);
    server.close(() => console.log('[server] http closed'));
    await disconnectDatabase();
    await disconnectRedis();
    process.exit(0);
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('[server] fatal:', err);
  process.exit(1);
});
