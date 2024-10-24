import Redis from 'ioredis';

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

const redis = new Redis(redisUrl, {
  retryStrategy: (times) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
});

redis.on('error', (error) => {
  console.error('Redis connection error:', error);
});

redis.on('connect', () => {
  console.log('Redis connected successfully');
});

redis.on('disconnect', () => {
  console.log('Redis disconnected');
});

export async function disconnectRedis() {
  try {
    await redis.quit();
    console.log('Redis disconnected gracefully');
  } catch (error) {
    console.error('Error disconnecting Redis:', error);
  }
}

export default redis;
