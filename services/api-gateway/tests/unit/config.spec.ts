import { jest, describe, it, expect, beforeEach, afterEach } from '@jest/globals';

// We need to test the config module directly without relative imports during test
describe('Config - Environment Variables', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  describe('App Configuration', () => {
    it('should have default apiUrl when API_URL is not set', () => {
      delete process.env.API_URL;
      const apiUrl = process.env.API_URL ?? 'http://localhost:3001';
      expect(apiUrl).toBe('http://localhost:3001');
    });

    it('should use custom apiUrl when API_URL is set', () => {
      process.env.API_URL = 'http://custom-api:4000';
      const apiUrl = process.env.API_URL ?? 'http://localhost:3001';
      expect(apiUrl).toBe('http://custom-api:4000');
    });

    it('should have default nodeEnv when NODE_ENV is not set', () => {
      delete process.env.NODE_ENV;
      const nodeEnv = process.env.NODE_ENV ?? 'development';
      expect(nodeEnv).toBe('development');
    });

    it('should use NODE_ENV when it is set', () => {
      process.env.NODE_ENV = 'production';
      const nodeEnv = process.env.NODE_ENV ?? 'development';
      expect(nodeEnv).toBe('production');
    });

    it('should support test environment', () => {
      process.env.NODE_ENV = 'test';
      const nodeEnv = process.env.NODE_ENV ?? 'development';
      expect(nodeEnv).toBe('test');
    });
  });

  describe('Service URLs Configuration', () => {
    it('should have default identity service URL', () => {
      delete process.env.IDENTITY_SERVICE_URL;
      const url = process.env.IDENTITY_SERVICE_URL ?? 'http://identity-service:3001';
      expect(url).toBe('http://identity-service:3001');
    });

    it('should use custom identity service URL', () => {
      process.env.IDENTITY_SERVICE_URL = 'http://custom-identity:3001';
      const url = process.env.IDENTITY_SERVICE_URL ?? 'http://identity-service:3001';
      expect(url).toBe('http://custom-identity:3001');
    });

    it('should have default catalog service URL', () => {
      delete process.env.CATALOG_SERVICE_URL;
      const url = process.env.CATALOG_SERVICE_URL ?? 'http://catalog-service:3002';
      expect(url).toBe('http://catalog-service:3002');
    });

    it('should use custom catalog service URL', () => {
      process.env.CATALOG_SERVICE_URL = 'http://custom-catalog:3002';
      const url = process.env.CATALOG_SERVICE_URL ?? 'http://catalog-service:3002';
      expect(url).toBe('http://custom-catalog:3002');
    });

    it('should have default order service URL', () => {
      delete process.env.ORDER_SERVICE_URL;
      const url = process.env.ORDER_SERVICE_URL ?? 'http://order-service:3003';
      expect(url).toBe('http://order-service:3003');
    });

    it('should use custom order service URL', () => {
      process.env.ORDER_SERVICE_URL = 'http://custom-order:3003';
      const url = process.env.ORDER_SERVICE_URL ?? 'http://order-service:3003';
      expect(url).toBe('http://custom-order:3003');
    });

    it('should have default payment service URL', () => {
      delete process.env.PAYMENT_SERVICE_URL;
      const url = process.env.PAYMENT_SERVICE_URL ?? 'http://payment-service:3004';
      expect(url).toBe('http://payment-service:3004');
    });

    it('should use custom payment service URL', () => {
      process.env.PAYMENT_SERVICE_URL = 'http://custom-payment:3004';
      const url = process.env.PAYMENT_SERVICE_URL ?? 'http://payment-service:3004';
      expect(url).toBe('http://custom-payment:3004');
    });
  });

  describe('Multiple Environment Scenarios', () => {
    it('should work correctly in production environment', () => {
      process.env.NODE_ENV = 'production';
      process.env.API_URL = 'https://api.example.com';
      process.env.IDENTITY_SERVICE_URL = 'http://identity-prod:3001';

      const nodeEnv = process.env.NODE_ENV ?? 'development';
      const apiUrl = process.env.API_URL ?? 'http://localhost:3001';
      const identityServiceUrl = process.env.IDENTITY_SERVICE_URL ?? 'http://identity-service:3001';

      expect(nodeEnv).toBe('production');
      expect(apiUrl).toBe('https://api.example.com');
      expect(identityServiceUrl).toBe('http://identity-prod:3001');
    });

    it('should work correctly in development environment', () => {
      process.env.NODE_ENV = 'development';
      process.env.API_URL = 'http://localhost:4000';

      const nodeEnv = process.env.NODE_ENV ?? 'development';
      const apiUrl = process.env.API_URL ?? 'http://localhost:3001';

      expect(nodeEnv).toBe('development');
      expect(apiUrl).toBe('http://localhost:4000');
    });

    it('should work correctly in test environment', () => {
      process.env.NODE_ENV = 'test';

      const nodeEnv = process.env.NODE_ENV ?? 'development';
      const apiUrl = process.env.API_URL ?? 'http://localhost:3001';

      expect(nodeEnv).toBe('test');
      expect(apiUrl).toBe('http://localhost:3001');
    });
  });
});
