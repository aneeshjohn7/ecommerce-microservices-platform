import { Request, Response, NextFunction } from 'express';
import { authenticate } from '../../../src/middleware/auth.middleware';
import { InvalidTokenError } from '../../../src/errors/InvalidTokenError';
import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import jwt from 'jsonwebtoken';

jest.mock('jsonwebtoken');
jest.mock('../../../src/config/env', () => ({
  config: {
    jwtConfig: {
      accessTokenSecret: 'test-secret-key',
    },
  },
}));

describe('AuthMiddleware', () => {
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: jest.Mock;
  const jwtVerifyMock = jwt.verify as jest.MockedFunction<typeof jwt.verify>;

  beforeEach(() => {
    mockReq = {
      headers: {},
    };
    mockRes = {};
    mockNext = jest.fn();
    jest.clearAllMocks();
  });

  it('should extract token from Authorization header', () => {
    const token = 'Bearer valid-token-here';
    const decodedPayload = {
      userId: 'user-1',
      roles: ['USER'],
      iat: 1700640000,
      exp: 1700643600,
    };

    mockReq.headers = {
      authorization: token,
    };

    jwtVerifyMock.mockReturnValue(decodedPayload as any);

    authenticate(mockReq as Request, mockRes as Response, mockNext as NextFunction);

    expect(jwtVerifyMock).toHaveBeenCalledWith('valid-token-here', 'test-secret-key');
    expect(mockNext).toHaveBeenCalled();
  });

  it('should reject requests without Authorization header', () => {
    mockReq.headers = {};

    expect(() => {
      authenticate(mockReq as Request, mockRes as Response, mockNext as NextFunction);
    }).toThrow(InvalidTokenError);

    expect(mockNext).not.toHaveBeenCalled();
  });

  it('should reject malformed Authorization header', () => {
    mockReq.headers = {
      authorization: 'malformed-header-no-space',
    };

    jwtVerifyMock.mockImplementation(() => {
      throw new Error('Invalid token');
    });

    expect(() => {
      authenticate(mockReq as Request, mockRes as Response, mockNext as NextFunction);
    }).toThrow(InvalidTokenError);

    expect(mockNext).not.toHaveBeenCalled();
  });

  it('should verify JWT token validity', () => {
    const token = 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test.signature';
    const decodedPayload = {
      userId: 'user-1',
      roles: ['USER', 'ADMIN'],
      iat: 1700640000,
      exp: 1700643600,
    };

    mockReq.headers = {
      authorization: token,
    };

    jwtVerifyMock.mockReturnValue(decodedPayload as any);

    authenticate(mockReq as Request, mockRes as Response, mockNext as NextFunction);

    expect(jwtVerifyMock).toHaveBeenCalledWith(
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test.signature',
      'test-secret-key',
    );
  });

  it('should attach userId to request object', () => {
    const token = 'Bearer valid-token';
    const decodedPayload = {
      userId: 'user-123',
      roles: ['USER'],
    };

    mockReq.headers = {
      authorization: token,
    };

    jwtVerifyMock.mockReturnValue(decodedPayload as any);

    authenticate(mockReq as Request, mockRes as Response, mockNext as NextFunction);

    expect((mockReq as any).user.userId).toBe('user-123');
  });

  it('should attach user roles to request object', () => {
    const token = 'Bearer valid-token';
    const decodedPayload = {
      userId: 'user-1',
      roles: ['USER', 'ADMIN'],
    };

    mockReq.headers = {
      authorization: token,
    };

    jwtVerifyMock.mockReturnValue(decodedPayload as any);

    authenticate(mockReq as Request, mockRes as Response, mockNext as NextFunction);

    expect((mockReq as any).user.roles).toEqual(['USER', 'ADMIN']);
  });

  it('should reject expired tokens', () => {
    const token = 'Bearer expired-token';

    mockReq.headers = {
      authorization: token,
    };

    jwtVerifyMock.mockImplementation(() => {
      const error = new Error('jwt expired');
      (error as any).name = 'TokenExpiredError';
      throw error;
    });

    expect(() => {
      authenticate(mockReq as Request, mockRes as Response, mockNext as NextFunction);
    }).toThrow(InvalidTokenError);

    expect(mockNext).not.toHaveBeenCalled();
  });

  it('should reject tokens with invalid signature', () => {
    const token = 'Bearer invalid-signature-token';

    mockReq.headers = {
      authorization: token,
    };

    jwtVerifyMock.mockImplementation(() => {
      const error = new Error('invalid signature');
      (error as any).name = 'JsonWebTokenError';
      throw error;
    });

    expect(() => {
      authenticate(mockReq as Request, mockRes as Response, mockNext as NextFunction);
    }).toThrow(InvalidTokenError);

    expect(mockNext).not.toHaveBeenCalled();
  });
});
