import { jest, describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { CacheService } from '../../../src/services/cache.service';

// Mock the redis module
jest.mock('../../../src/config/redis', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    setex: jest.fn(),
    del: jest.fn(),
    flushdb: jest.fn(),
    exists: jest.fn(),
  },
}));

describe('CacheService', () => {
  let cacheService: CacheService;
  let mockRedis: any;

  beforeEach(() => {
    jest.clearAllMocks();
    // Import after mocking
    mockRedis = require('../../../src/config/redis').default;
    cacheService = new CacheService();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('get', () => {
    it('should return parsed cached value when key exists', async () => {
      const mockValue = { id: 'user-123', name: 'John Doe' };
      mockRedis.get.mockResolvedValue(JSON.stringify(mockValue));

      const result = await cacheService.get('test-key');

      expect(result).toEqual(mockValue);
      expect(mockRedis.get).toHaveBeenCalledWith('test-key');
    });

    it('should return null when key does not exist', async () => {
      mockRedis.get.mockResolvedValue(null);

      const result = await cacheService.get('nonexistent-key');

      expect(result).toBeNull();
    });

    it('should log cache hit', async () => {
      const mockValue = { id: 'test' };
      mockRedis.get.mockResolvedValue(JSON.stringify(mockValue));
      const consoleSpy = jest.spyOn(console, 'debug').mockImplementation(() => {});

      await cacheService.get('test-key');

      expect(consoleSpy).toHaveBeenCalledWith('[Cache] HIT: test-key');
      consoleSpy.mockRestore();
    });

    it('should log cache miss', async () => {
      mockRedis.get.mockResolvedValue(null);
      const consoleSpy = jest.spyOn(console, 'debug').mockImplementation(() => {});

      await cacheService.get('test-key');

      expect(consoleSpy).toHaveBeenCalledWith('[Cache] MISS: test-key');
      consoleSpy.mockRestore();
    });

    it('should handle redis errors gracefully', async () => {
      mockRedis.get.mockRejectedValue(new Error('Redis error'));
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      const result = await cacheService.get('test-key');

      expect(result).toBeNull();
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        '[Cache] Error retrieving key test-key:',
        expect.any(Error)
      );
      consoleErrorSpy.mockRestore();
    });

    it('should handle JSON parse errors gracefully', async () => {
      mockRedis.get.mockResolvedValue('invalid-json{');
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      const result = await cacheService.get('test-key');

      expect(result).toBeNull();
      expect(consoleErrorSpy).toHaveBeenCalled();
      consoleErrorSpy.mockRestore();
    });
  });

  describe('set', () => {
    it('should set value in cache with default TTL', async () => {
      const mockValue = { id: 'user-123', name: 'John Doe' };
      mockRedis.setex.mockResolvedValue('OK');

      await cacheService.set('test-key', mockValue);

      expect(mockRedis.setex).toHaveBeenCalledWith('test-key', 3600, JSON.stringify(mockValue));
    });

    it('should set value in cache with custom TTL', async () => {
      const mockValue = { id: 'user-123' };
      mockRedis.setex.mockResolvedValue('OK');

      await cacheService.set('test-key', mockValue, 7200);

      expect(mockRedis.setex).toHaveBeenCalledWith('test-key', 7200, JSON.stringify(mockValue));
    });

    it('should log cache set', async () => {
      mockRedis.setex.mockResolvedValue('OK');
      const consoleSpy = jest.spyOn(console, 'debug').mockImplementation(() => {});

      await cacheService.set('test-key', { data: 'test' });

      expect(consoleSpy).toHaveBeenCalledWith('[Cache] SET: test-key (TTL: 3600s)');
      consoleSpy.mockRestore();
    });

    it('should log cache set with custom TTL', async () => {
      mockRedis.setex.mockResolvedValue('OK');
      const consoleSpy = jest.spyOn(console, 'debug').mockImplementation(() => {});

      await cacheService.set('test-key', { data: 'test' }, 7200);

      expect(consoleSpy).toHaveBeenCalledWith('[Cache] SET: test-key (TTL: 7200s)');
      consoleSpy.mockRestore();
    });

    it('should handle redis errors during set', async () => {
      mockRedis.setex.mockRejectedValue(new Error('Redis error'));
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      await cacheService.set('test-key', { data: 'test' });

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        '[Cache] Error setting key test-key:',
        expect.any(Error)
      );
      consoleErrorSpy.mockRestore();
    });

    it('should serialize complex objects correctly', async () => {
      const complexObject = {
        id: 'user-123',
        name: 'John Doe',
        email: 'john@example.com',
        roles: ['user', 'admin'],
        metadata: { created: '2024-01-01' },
      };
      mockRedis.setex.mockResolvedValue('OK');

      await cacheService.set('test-key', complexObject);

      expect(mockRedis.setex).toHaveBeenCalledWith(
        'test-key',
        3600,
        JSON.stringify(complexObject)
      );
    });

    it('should serialize primitive values correctly', async () => {
      mockRedis.setex.mockResolvedValue('OK');

      await cacheService.set('string-key', 'test-string');

      expect(mockRedis.setex).toHaveBeenCalledWith('string-key', 3600, '"test-string"');
    });

    it('should handle arrays correctly', async () => {
      const arrayValue = ['item1', 'item2', 'item3'];
      mockRedis.setex.mockResolvedValue('OK');

      await cacheService.set('array-key', arrayValue);

      expect(mockRedis.setex).toHaveBeenCalledWith(
        'array-key',
        3600,
        JSON.stringify(arrayValue)
      );
    });
  });

  describe('delete', () => {
    it('should delete key from cache', async () => {
      mockRedis.del.mockResolvedValue(1);

      await cacheService.delete('test-key');

      expect(mockRedis.del).toHaveBeenCalledWith('test-key');
    });

    it('should log cache delete', async () => {
      mockRedis.del.mockResolvedValue(1);
      const consoleSpy = jest.spyOn(console, 'debug').mockImplementation(() => {});

      await cacheService.delete('test-key');

      expect(consoleSpy).toHaveBeenCalledWith('[Cache] DELETE: test-key');
      consoleSpy.mockRestore();
    });

    it('should handle redis errors during delete', async () => {
      mockRedis.del.mockRejectedValue(new Error('Redis error'));
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      await cacheService.delete('test-key');

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        '[Cache] Error deleting key test-key:',
        expect.any(Error)
      );
      consoleErrorSpy.mockRestore();
    });
  });

  describe('flush', () => {
    it('should flush all cache', async () => {
      mockRedis.flushdb.mockResolvedValue('OK');

      await cacheService.flush();

      expect(mockRedis.flushdb).toHaveBeenCalled();
    });

    it('should log cache flush', async () => {
      mockRedis.flushdb.mockResolvedValue('OK');
      const consoleSpy = jest.spyOn(console, 'debug').mockImplementation(() => {});

      await cacheService.flush();

      expect(consoleSpy).toHaveBeenCalledWith('[Cache] FLUSH: All cache cleared');
      consoleSpy.mockRestore();
    });

    it('should handle redis errors during flush', async () => {
      mockRedis.flushdb.mockRejectedValue(new Error('Redis error'));
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      await cacheService.flush();

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        '[Cache] Error flushing cache:',
        expect.any(Error)
      );
      consoleErrorSpy.mockRestore();
    });
  });

  describe('exists', () => {
    it('should return true when key exists', async () => {
      mockRedis.exists.mockResolvedValue(1);

      const result = await cacheService.exists('test-key');

      expect(result).toBe(true);
      expect(mockRedis.exists).toHaveBeenCalledWith('test-key');
    });

    it('should return false when key does not exist', async () => {
      mockRedis.exists.mockResolvedValue(0);

      const result = await cacheService.exists('test-key');

      expect(result).toBe(false);
    });

    it('should handle redis errors during exists check', async () => {
      mockRedis.exists.mockRejectedValue(new Error('Redis error'));
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      const result = await cacheService.exists('test-key');

      expect(result).toBe(false);
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        '[Cache] Error checking key existence test-key:',
        expect.any(Error)
      );
      consoleErrorSpy.mockRestore();
    });
  });
});
