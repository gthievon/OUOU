import { Redis } from 'ioredis';
import { env } from './env';

export const redis = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: 3,
  enableReadyCheck: true,
  lazyConnect: false,
});

export const pubClient = new Redis(env.REDIS_URL, { maxRetriesPerRequest: null });
export const subClient = pubClient.duplicate();

redis.on('error', (err) => console.error('[redis] error:', err.message));
pubClient.on('error', (err) => console.error('[redis pub] error:', err.message));
subClient.on('error', (err) => console.error('[redis sub] error:', err.message));

export async function disconnectRedis(): Promise<void> {
  await Promise.allSettled([redis.quit(), pubClient.quit(), subClient.quit()]);
}
