import { config } from '../../src/config/env';

describe('Environment Configuration', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...originalEnv };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  describe('config object', () => {
    it('should have required bcrypt configuration properties', () => {
      expect(config.bcrypt).toBeDefined();
      expect(config.bcrypt.saltRounds).toBeDefined();
      expect(typeof config.bcrypt.saltRounds).toBe('number');
    });

    it('should have required app configuration properties', () => {
      expect(config.app).toBeDefined();
      expect(config.app.apiUrl).toBeDefined();
      expect(config.app.nodeEnv).toBeDefined();
    });

    it('should have required rabbitmq configuration properties', () => {
      expect(config.rabbitmq).toBeDefined();
      expect(config.rabbitmq.enable).toBeDefined();
      expect(config.rabbitmq.url).toBeDefined();
    });

    it('should have required services configuration properties', () => {
      expect(config.services).toBeDefined();
      expect(config.services.identityServiceUrl).toBeDefined();
      expect(config.services.catalogServiceUrl).toBeDefined();
      expect(config.services.orderServiceUrl).toBeDefined();
      expect(config.services.paymentServiceUrl).toBeDefined();
    });

    it('should use default values when environment variables are not set', () => {
      delete process.env.BCRYPT_SALT_ROUNDS;
      delete process.env.API_URL;
      delete process.env.NODE_ENV;
      delete process.env.ENABLE_RABBITMQ;
      delete process.env.RABBITMQ_URL;

      jest.isolateModulesAsync(async () => {
        const { config: freshConfig } = await import('../../src/config/env');

        expect(freshConfig.bcrypt.saltRounds).toBe(12);
        expect(freshConfig.app.apiUrl).toBe('http://localhost:3003');
        expect(freshConfig.app.nodeEnv).toBe('dev');
        expect(freshConfig.rabbitmq.url).toBe('amqp://rabbitmq:5672');
      });
    });

    it('should convert BCRYPT_SALT_ROUNDS to number', () => {
      expect(typeof config.bcrypt.saltRounds).toBe('number');
      expect(config.bcrypt.saltRounds).toBeGreaterThan(0);
    });

    it('should handle ENABLE_RABBITMQ as boolean', () => {
      expect(typeof config.rabbitmq.enable).toBe('boolean');
    });

    it('should have correct default node environment', () => {
      expect(['dev', 'development', 'production', 'test']).toContain(
        config.app.nodeEnv
      );
    });

    it('should have valid service URLs', () => {
      expect(config.services.identityServiceUrl).toMatch(/^https?:\/\//);
      expect(config.services.catalogServiceUrl).toMatch(/^https?:\/\//);
      expect(config.services.orderServiceUrl).toMatch(/^https?:\/\//);
      expect(config.services.paymentServiceUrl).toMatch(/^https?:\/\//);
    });

    it('should have valid rabbitmq URL', () => {
      expect(config.rabbitmq.url).toMatch(/^amqp:\/\//);
    });
  });
});
