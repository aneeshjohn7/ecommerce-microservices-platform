import { Request, Response, NextFunction } from 'express';
import { errorHandler } from '../../../src/middleware/error.middleware';
import { AppError } from '../../../src/errors/AppError';
import { ValidationError } from '../../../src/errors/ValidationError';
import { InvalidTokenError } from '../../../src/errors/InvalidTokenError';
import { jest, describe, it, expect, beforeEach } from '@jest/globals';

describe('ErrorMiddleware', () => {
  let mockReq: Partial<Request>;
  let mockRes: any;
  let mockNext: jest.Mock;
  let jsonMock: jest.Mock;
  let statusMock: jest.Mock;

  beforeEach(() => {
    mockReq = {};
    jsonMock = jest.fn().mockReturnValue(undefined);
    statusMock = jest.fn().mockReturnValue({ json: jsonMock });
    mockRes = {
      status: statusMock,
    };
    mockNext = jest.fn();
    jest.clearAllMocks();
  });

  it('should format error responses with status code', () => {
    const error = new ValidationError('Validation failed', [
      { field: 'email', message: 'Invalid email' },
    ]);

    errorHandler(error, mockReq as Request, mockRes as Response, mockNext as NextFunction);

    expect(statusMock).toHaveBeenCalledWith(422);
  });

  it('should include error code and message', () => {
    const error = new InvalidTokenError('Invalid token provided');

    errorHandler(error, mockReq as Request, mockRes as Response, mockNext as NextFunction);

    expect(statusMock).toHaveBeenCalledWith(401);
    expect(jsonMock).toHaveBeenCalled();

    const callArgs = jsonMock.mock.calls[0][0] as any;
    expect(callArgs.message).toBe('Invalid token provided');
  });

  it('should not expose sensitive information', () => {
    const error = new AppError('Database connection error', 500);

    errorHandler(error, mockReq as Request, mockRes as Response, mockNext as NextFunction);

    expect(statusMock).toHaveBeenCalledWith(500);
    const callArgs = jsonMock.mock.calls[0][0] as any;
    expect(callArgs.stack).toBeUndefined();
  });

  it('should return 500 for unknown errors', () => {
    const error = new Error('Unknown error');

    errorHandler(error, mockReq as Request, mockRes as Response, mockNext as NextFunction);

    expect(statusMock).toHaveBeenCalledWith(500);
    expect(jsonMock).toHaveBeenCalled();
  });
});
