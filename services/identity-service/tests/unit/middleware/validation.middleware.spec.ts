import { Request, Response, NextFunction } from 'express';
import { validate } from '../../../src/middleware/validate.middleware';
import { ValidationError } from '../../../src/errors/ValidationError';
import { z } from 'zod';
import { jest, describe, it, expect, beforeEach } from '@jest/globals';

describe('ValidationMiddleware', () => {
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: jest.Mock;

  const registerSchema = z.object({
    firstName: z.string().min(1, 'First name is required'),
    lastName: z.string().min(1, 'Last name is required'),
    email: z.string().email('Invalid email format'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    phone: z.string(),
  });

  const loginSchema = z.object({
    email: z.string().email('Invalid email format'),
    password: z.string().min(1, 'Password is required'),
  });

  beforeEach(() => {
    mockReq = {
      body: {},
    };
    mockRes = {};
    mockNext = jest.fn();
    jest.clearAllMocks();
  });

  it('should validate register request schema', () => {
    const validRegisterData = {
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe@test.com',
      password: 'Password123!',
      phone: '4165551234',
    };

    mockReq.body = validRegisterData;

    const middleware = validate(registerSchema);
    middleware(mockReq as Request, mockRes as Response, mockNext as NextFunction);

    expect(mockNext).toHaveBeenCalled();
    expect(mockReq.body).toEqual(validRegisterData);
  });

  it('should validate login request schema', () => {
    const validLoginData = {
      email: 'john.doe@test.com',
      password: 'Password123!',
    };

    mockReq.body = validLoginData;

    const middleware = validate(loginSchema);
    middleware(mockReq as Request, mockRes as Response, mockNext as NextFunction);

    expect(mockNext).toHaveBeenCalled();
  });

  it('should reject invalid email format', () => {
    const invalidRegisterData = {
      firstName: 'John',
      lastName: 'Doe',
      email: 'invalid-email',
      password: 'Password123!',
      phone: '4165551234',
    };

    mockReq.body = invalidRegisterData;

    const middleware = validate(registerSchema);

    expect(() => {
      middleware(mockReq as Request, mockRes as Response, mockNext as NextFunction);
    }).toThrow(ValidationError);

    expect(mockNext).not.toHaveBeenCalled();
  });

  it('should reject weak password', () => {
    const weakPasswordData = {
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe@test.com',
      password: 'short',
      phone: '4165551234',
    };

    mockReq.body = weakPasswordData;

    const middleware = validate(registerSchema);

    expect(() => {
      middleware(mockReq as Request, mockRes as Response, mockNext as NextFunction);
    }).toThrow(ValidationError);

    expect(mockNext).not.toHaveBeenCalled();
  });

  it('should reject missing required fields', () => {
    const incompleteData = {
      firstName: 'John',
      email: 'john.doe@test.com',
      password: 'Password123!',
    };

    mockReq.body = incompleteData;

    const middleware = validate(registerSchema);

    expect(() => {
      middleware(mockReq as Request, mockRes as Response, mockNext as NextFunction);
    }).toThrow(ValidationError);

    expect(mockNext).not.toHaveBeenCalled();
  });

  it('should pass valid request to controller', () => {
    const validData = {
      email: 'valid@test.com',
      password: 'ValidPassword123!',
    };

    mockReq.body = validData;

    const middleware = validate(loginSchema);
    middleware(mockReq as Request, mockRes as Response, mockNext as NextFunction);

    expect(mockNext).toHaveBeenCalled();
    expect(mockReq.body).toEqual(validData);
  });
});
