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
    it('should have required app configuration properties', () => {
      expect(config.app).toBeDefined();
      expect(config.app.nodeEnv).toBeDefined();
      expect(config.app.baseUrl).toBeDefined();
      expect(config.app.verificationBaseUrl).toBeDefined();
    });

    it('should have required rabbitmq configuration properties', () => {
      expect(config.rabbitmq).toBeDefined();
      expect(config.rabbitmq.url).toBeDefined();
    });

    it('should have required email configuration properties', () => {
      expect(config.email).toBeDefined();
      expect(config.email.from).toBeDefined();
    });

    it('should have required smtp configuration properties', () => {
      expect(config.smtp).toBeDefined();
      expect(config.smtp.host).toBeDefined();
      expect(config.smtp.port).toBeDefined();
      expect(config.smtp.user).toBeDefined();
      expect(config.smtp.password).toBeDefined();
    });

    it('should use default values when environment variables are not set', () => {
      delete process.env.NODE_ENV;
      delete process.env.APP_BASE_URL;
      delete process.env.VERIFICATION_BASE_URL;
      delete process.env.RABBITMQ_URL;
      delete process.env.EMAIL_FROM;
      delete process.env.SMTP_HOST;
      delete process.env.SMTP_PORT;
      delete process.env.SMTP_USER;
      delete process.env.SMTP_PASSWORD;

      // Reimport to get defaults
      jest.isolateModulesAsync(async () => {
        const { config: freshConfig } = await import('../../src/config/env');
        
        expect(freshConfig.app.nodeEnv).toBe('development');
        expect(freshConfig.app.baseUrl).toBe('http://localhost:3005');
        expect(freshConfig.app.verificationBaseUrl).toBe('http://localhost:3001');
        expect(freshConfig.rabbitmq.url).toBe('amqp://rabbitmq:5672');
        expect(freshConfig.email.from).toBe('aneesh85@gmail.com');
        expect(freshConfig.smtp.host).toBe('email-smtp.ca-central-1.amazonaws.com');
        expect(freshConfig.smtp.port).toBe(587);
      });
    });

    it('should convert SMTP_PORT to number', () => {
      expect(typeof config.smtp.port).toBe('number');
      expect(config.smtp.port).toBeGreaterThan(0);
    });

    it('should handle SMTP_SECURE as boolean', () => {
      expect(typeof config.smtp.secure).toBe('boolean');
    });
  });
});
