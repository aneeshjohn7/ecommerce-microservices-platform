import { config } from '../../src/config/env';

describe('Config', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...originalEnv };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  describe('app config', () => {
    it('should have default apiUrl', () => {
      expect(config.app.apiUrl).toBeDefined();
      expect(typeof config.app.apiUrl).toBe('string');
    });

    it('should have default nodeEnv', () => {
      expect(config.app.nodeEnv).toBeDefined();
      expect(typeof config.app.nodeEnv).toBe('string');
    });

    it('should use API_URL environment variable if set', () => {
      process.env.API_URL = 'http://custom-api:3004';
      delete require.cache[require.resolve('../../src/config/env')];
      const { config: newConfig } = require('../../src/config/env');
      
      expect(newConfig.app.apiUrl).toBe('http://custom-api:3004');
    });

    it('should use NODE_ENV environment variable if set', () => {
      process.env.NODE_ENV = 'production';
      delete require.cache[require.resolve('../../src/config/env')];
      const { config: newConfig } = require('../../src/config/env');
      
      expect(newConfig.app.nodeEnv).toBe('production');
    });

    it('should default to localhost:3004 for API_URL', () => {
      expect(config.app.apiUrl).toBe('http://localhost:3004');
    });

    it('should have NODE_ENV set', () => {
      expect(config.app.nodeEnv).toBeDefined();
      expect(typeof config.app.nodeEnv).toBe('string');
    });
  });

  describe('rabbitmq config', () => {
    it('should have default enable value', () => {
      expect(config.rabbitmq.enable).toBeDefined();
      expect(typeof config.rabbitmq.enable).toBe('boolean');
    });

    it('should have default url', () => {
      expect(config.rabbitmq.url).toBeDefined();
      expect(typeof config.rabbitmq.url).toBe('string');
    });

    it('should disable rabbitmq by default', () => {
      expect(config.rabbitmq.enable).toBe(false);
    });

    it('should use RABBITMQ_URL environment variable if set', () => {
      process.env.RABBITMQ_URL = 'amqp://custom-rabbitmq:5672';
      delete require.cache[require.resolve('../../src/config/env')];
      const { config: newConfig } = require('../../src/config/env');
      
      expect(newConfig.rabbitmq.url).toBe('amqp://custom-rabbitmq:5672');
    });

    it('should enable rabbitmq when ENABLE_RABBITMQ=true', () => {
      process.env.ENABLE_RABBITMQ = 'true';
      delete require.cache[require.resolve('../../src/config/env')];
      const { config: newConfig } = require('../../src/config/env');
      
      expect(newConfig.rabbitmq.enable).toBe(true);
    });

    it('should disable rabbitmq when ENABLE_RABBITMQ is not true', () => {
      process.env.ENABLE_RABBITMQ = 'false';
      delete require.cache[require.resolve('../../src/config/env')];
      const { config: newConfig } = require('../../src/config/env');
      
      expect(newConfig.rabbitmq.enable).toBe(false);
    });

    it('should default to rabbitmq:5672', () => {
      expect(config.rabbitmq.url).toBe('amqp://rabbitmq:5672');
    });
  });

  describe('config object structure', () => {
    it('should have app property', () => {
      expect(config).toHaveProperty('app');
    });

    it('should have rabbitmq property', () => {
      expect(config).toHaveProperty('rabbitmq');
    });

    it('should have all required app properties', () => {
      expect(config.app).toHaveProperty('apiUrl');
      expect(config.app).toHaveProperty('nodeEnv');
    });

    it('should have all required rabbitmq properties', () => {
      expect(config.rabbitmq).toHaveProperty('enable');
      expect(config.rabbitmq).toHaveProperty('url');
    });
  });
});
