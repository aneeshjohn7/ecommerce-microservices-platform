import redis from '../config/redis';

export class CacheService {
  private readonly redis = redis;
  private readonly defaultTTL = 3600; // 1 hour in seconds

  /**
   * Get a value from cache
   * @param key Cache key
   * @returns Parsed cached value or null if not found
   */
  async get<T>(key: string): Promise<T | null> {
    try {
      const cached = await this.redis.get(key);
      if (cached) {
        console.debug(`[Cache] HIT: ${key}`);
        return JSON.parse(cached) as T;
      }
      console.debug(`[Cache] MISS: ${key}`);
      return null;
    } catch (error) {
      console.error(`[Cache] Error retrieving key ${key}:`, error);
      return null;
    }
  }

  /**
   * Set a value in cache
   * @param key Cache key
   * @param value Value to cache
   * @param ttl Time to live in seconds (defaults to 1 hour)
   */
  async set<T>(key: string, value: T, ttl: number = this.defaultTTL): Promise<void> {
    try {
      const serialized = JSON.stringify(value);
      await this.redis.setex(key, ttl, serialized);
      console.debug(`[Cache] SET: ${key} (TTL: ${ttl}s)`);
    } catch (error) {
      console.error(`[Cache] Error setting key ${key}:`, error);
    }
  }

  /**
   * Delete a value from cache
   * @param key Cache key
   */
  async delete(key: string): Promise<void> {
    try {
      await this.redis.del(key);
      console.debug(`[Cache] DELETE: ${key}`);
    } catch (error) {
      console.error(`[Cache] Error deleting key ${key}:`, error);
    }
  }

  /**
   * Flush all cache
   */
  async flush(): Promise<void> {
    try {
      await this.redis.flushdb();
      console.debug(`[Cache] FLUSH: All cache cleared`);
    } catch (error) {
      console.error(`[Cache] Error flushing cache:`, error);
    }
  }

  /**
   * Check if a key exists in cache
   * @param key Cache key
   */
  async exists(key: string): Promise<boolean> {
    try {
      const result = await this.redis.exists(key);
      return result === 1;
    } catch (error) {
      console.error(`[Cache] Error checking key existence ${key}:`, error);
      return false;
    }
  }
}
