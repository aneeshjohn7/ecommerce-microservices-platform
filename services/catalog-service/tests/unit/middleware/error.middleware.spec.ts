import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { Request, Response, NextFunction } from 'express';
import { errorHandler } from '../../../src/middleware/error.middleware';
import { AppError } from '../../../src/errors/AppError';

jest.mock('../../../src/config/env', () => ({
  config: {
    app: {
      nodeEnv: 'development',
    },
  },
}));

describe('Error Middleware - errorHandler()', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: jest.Mock;

  beforeEach(() => {
    mockRequest = {};
    mockResponse = {
      status: jest.fn().mockReturnThis() as any,
      json: jest.fn().mockReturnThis() as any,
    };
    mockNext = jest.fn();

    jest.clearAllMocks();
  });

  describe('AppError Handling', () => {
    it('should handle AppError with correct status and message', () => {
      const error = new AppError('Product not found', 404, []);
      
      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(404);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Product not found',
        })
      );
    });

    it('should include errors array from AppError', () => {
      const errors = [{ field: 'name', message: 'Name is required' }];
      const error = new AppError('Validation failed', 400, errors);

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Validation failed',
          errors: errors,
        })
      );
    });

    it('should handle various HTTP status codes', () => {
      const error400 = new AppError('Bad request', 400, []);
      const error401 = new AppError('Unauthorized', 401, []);
      const error500 = new AppError('Server error', 500, []);

      errorHandler(error400, mockRequest as Request, mockResponse as Response, mockNext);
      expect(mockResponse.status).toHaveBeenCalledWith(400);

      errorHandler(error401, mockRequest as Request, mockResponse as Response, mockNext);
      expect(mockResponse.status).toHaveBeenCalledWith(401);

      errorHandler(error500, mockRequest as Request, mockResponse as Response, mockNext);
      expect(mockResponse.status).toHaveBeenCalledWith(500);
    });
  });

  describe('Generic Error Handling', () => {
    it('should handle generic errors with 500 status', () => {
      const error = new Error('Unexpected error');

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(500);
    });

    it('should include error message in development', () => {
      const error = new Error('Database connection failed');

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Database connection failed',
        })
      );
    });

    it('should include stack trace in development', () => {
      const error = new Error('Test error');

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          stack: expect.any(String),
        })
      );
    });
  });

  describe('Console Logging', () => {
    it('should log error to console', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      const error = new Error('Test error');

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      expect(consoleErrorSpy).toHaveBeenCalledWith('ERROR:', error);
      consoleErrorSpy.mockRestore();
    });
  });

  describe('Response Format', () => {
    it('should return JSON response', () => {
      const error = new Error('Test error');

      errorHandler(error, mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.json).toHaveBeenCalled();
    });

    it('should always include message field', () => {
      const appError = new AppError('Bad request', 400, []);
      const genericError = new Error('Generic error');

      errorHandler(appError, mockRequest as Request, mockResponse as Response, mockNext);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.any(String),
        })
      );

      errorHandler(genericError, mockRequest as Request, mockResponse as Response, mockNext);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.any(String),
        })
      );
    });
  });
});
