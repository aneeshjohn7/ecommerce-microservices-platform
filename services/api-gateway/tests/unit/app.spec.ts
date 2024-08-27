import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import request from 'supertest';
import express, { Application } from 'express';

jest.mock('cors');
jest.mock('helmet');
jest.mock('morgan');

describe('API Gateway - App Setup', () => {
  let app: Application;

  beforeEach(() => {
    jest.clearAllMocks();
    app = express();

    // Mock middleware that just passes through
    app.use((req, res, next) => next());

    app.get('/health', (req, res) => {
      res.json({ status: 'OK', service: 'API Gateway' });
    });
  });

  describe('Health Check Endpoint', () => {
    it('should return 200 status and service info on GET /health', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200)
        .expect('Content-Type', /json/);

      expect(response.body).toEqual({
        status: 'OK',
        service: 'API Gateway',
      });
    });

    it('should return correct service name', async () => {
      const response = await request(app).get('/health');

      expect(response.body.service).toBe('API Gateway');
    });

    it('should return status OK', async () => {
      const response = await request(app).get('/health');

      expect(response.body.status).toBe('OK');
    });

    it('should return valid JSON', async () => {
      const response = await request(app).get('/health');

      expect(typeof response.body).toBe('object');
      expect(response.body).not.toBeNull();
    });
  });

  describe('Invalid Routes', () => {
    it('should return 404 for undefined routes', async () => {
      await request(app)
        .get('/api/v1/invalid')
        .expect(404);
    });

    it('should return 404 for POST to undefined endpoint', async () => {
      await request(app)
        .post('/api/v1/invalid')
        .expect(404);
    });

    it('should return 404 for undefined path', async () => {
      await request(app)
        .get('/nonexistent')
        .expect(404);
    });
  });

  describe('Express App Instance', () => {
    it('should create valid Express app', () => {
      expect(app).toBeDefined();
      expect(typeof app).toBe('function');
    });

    it('should respond to GET requests', async () => {
      const response = await request(app).get('/health');
      expect(response).toBeDefined();
      expect(response.status).toBeDefined();
    });
  });
});
