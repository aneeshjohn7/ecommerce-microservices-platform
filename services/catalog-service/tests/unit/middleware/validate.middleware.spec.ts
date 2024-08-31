import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { validate } from '../../../src/middleware/validate.middleware';
import { ValidationError } from '../../../src/errors/ValidationError';

jest.mock('../../../src/errors/ValidationError');

describe('Validate Middleware', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: jest.Mock;

  beforeEach(() => {
    mockRequest = {
      body: {},
    };

    mockResponse = {};
    mockNext = jest.fn();

    jest.clearAllMocks();
  });

  describe('Valid Data', () => {
    it('should pass valid data through', () => {
      const schema = z.object({
        name: z.string(),
        price: z.number(),
      });

      mockRequest.body = { name: 'Product', price: 99.99 };

      const middleware = validate(schema);
      middleware(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(mockRequest.body).toEqual({ name: 'Product', price: 99.99 });
    });

    it('should validate string fields', () => {
      const schema = z.object({
        email: z.string().email(),
      });

      mockRequest.body = { email: 'test@example.com' };

      const middleware = validate(schema);
      middleware(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(mockRequest.body.email).toBe('test@example.com');
    });

    it('should validate number fields', () => {
      const schema = z.object({
        quantity: z.number().min(1),
      });

      mockRequest.body = { quantity: 5 };

      const middleware = validate(schema);
      middleware(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });
  });

  describe('Invalid Data', () => {
    it('should throw ValidationError for invalid data', () => {
      const schema = z.object({
        name: z.string(),
      });

      mockRequest.body = { name: 123 };

      const middleware = validate(schema);

      expect(() => middleware(mockRequest as Request, mockResponse as Response, mockNext)).toThrow();
    });

    it('should throw ValidationError for missing required field', () => {
      const schema = z.object({
        name: z.string(),
        price: z.number(),
      });

      mockRequest.body = { name: 'Product' };

      const middleware = validate(schema);

      expect(() => middleware(mockRequest as Request, mockResponse as Response, mockNext)).toThrow();
    });

    it('should not call next() on validation failure', () => {
      const schema = z.object({
        price: z.number(),
      });

      mockRequest.body = { price: 'invalid' };

      const middleware = validate(schema);

      expect(() => middleware(mockRequest as Request, mockResponse as Response, mockNext)).toThrow();
      expect(mockNext).not.toHaveBeenCalled();
    });
  });

  describe('Schema Validation', () => {
    it('should validate with complex nested schema', () => {
      const schema = z.object({
        product: z.object({
          name: z.string(),
          details: z.object({
            price: z.number(),
            stock: z.number(),
          }),
        }),
      });

      mockRequest.body = {
        product: {
          name: 'Test',
          details: {
            price: 99.99,
            stock: 100,
          },
        },
      };

      const middleware = validate(schema);
      middleware(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('should coerce data types when possible', () => {
      const schema = z.object({
        price: z.coerce.number(),
      });

      mockRequest.body = { price: '99.99' };

      const middleware = validate(schema);
      middleware(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(typeof mockRequest.body.price).toBe('number');
    });

    it('should handle optional fields', () => {
      const schema = z.object({
        name: z.string(),
        description: z.string().optional(),
      });

      mockRequest.body = { name: 'Product' };

      const middleware = validate(schema);
      middleware(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });
  });

  describe('Request Body Mutation', () => {
    it('should replace request body with validated data', () => {
      const schema = z.object({
        name: z.string(),
      });

      mockRequest.body = { name: 'Product', extraField: 'extra' };

      const middleware = validate(schema);
      middleware(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockRequest.body).toEqual({ name: 'Product' });
      expect(mockRequest.body.extraField).toBeUndefined();
    });
  });
});
