import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { Request, Response, NextFunction } from 'express';
import { authenticate } from '../../../src/middleware/auth.middleware';
import { TEST_HEADERS, TEST_USER_ID, TEST_TOKENS } from '../../fixtures/catalog.fixture';
import jwt from 'jsonwebtoken';

jest.mock('jsonwebtoken');

describe('Auth Middleware - authenticate()', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: jest.Mock<any>;

  beforeEach(() => {
    mockRequest = {
      headers: {},
    };

    mockResponse = {
      status: jest.fn().mockReturnThis() as any,
      json: jest.fn().mockReturnThis() as any,
    };

    mockNext = jest.fn();

    jest.clearAllMocks();

    if (!process.env.JWT_ACCESS_SECRET) {
      process.env.JWT_ACCESS_SECRET = 'test-secret';
    }
  });

  describe('Missing Authorization Header', () => {
    it('should return 401 when authorization header is missing', () => {
      mockRequest.headers = {};

      authenticate(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'Unauthorized',
      });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should return 401 when authorization header does not start with Bearer', () => {
      mockRequest.headers = { authorization: 'Basic dXNlcm5hbWU6cGFzc3dvcmQ=' };

      authenticate(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should return 401 when Bearer token is empty', () => {
      mockRequest.headers = { authorization: 'Bearer' };

      authenticate(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockNext).not.toHaveBeenCalled();
    });
  });

  describe('Valid Token', () => {
    it('should extract user from valid token and call next()', () => {
      const decodedUser = {
        userId: TEST_USER_ID,
        roles: ['user'],
      };

      mockRequest.headers = TEST_HEADERS.withValidAuth;
      (jwt.verify as jest.Mock<any>).mockReturnValue(decodedUser);

      authenticate(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockRequest.user).toEqual(decodedUser);
      expect(mockNext).toHaveBeenCalled();
      expect(mockResponse.status).not.toHaveBeenCalled();
    });

    it('should attach user object with userId to request', () => {
      const decodedUser = {
        userId: 'user-999',
        roles: ['admin'],
      };

      mockRequest.headers = TEST_HEADERS.withValidAuth;
      (jwt.verify as jest.Mock<any>).mockReturnValue(decodedUser);

      authenticate(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockRequest.user?.userId).toBe('user-999');
      expect(mockRequest.user?.roles).toContain('admin');
    });
  });

  describe('Invalid Token', () => {
    it('should return 401 when token is expired', () => {
      mockRequest.headers = TEST_HEADERS.withExpiredAuth;
      (jwt.verify as jest.Mock<any>).mockImplementation(() => {
        throw new Error('Token expired');
      });

      authenticate(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'Invalid or expired token',
      });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should return 401 when token is invalid', () => {
      mockRequest.headers = TEST_HEADERS.withValidAuth;
      (jwt.verify as jest.Mock<any>).mockImplementation(() => {
        throw new Error('Invalid token signature');
      });

      authenticate(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockNext).not.toHaveBeenCalled();
    });
  });

  describe('Token Extraction', () => {
    it('should correctly extract token from Bearer header', () => {
      const decodedUser = { userId: TEST_USER_ID, roles: ['user'] };
      mockRequest.headers = TEST_HEADERS.withValidAuth;
      (jwt.verify as jest.Mock<any>).mockReturnValue(decodedUser);

      authenticate(mockRequest as Request, mockResponse as Response, mockNext);

      expect(jwt.verify).toHaveBeenCalled();
      const calls = (jwt.verify as jest.Mock<any>).mock.calls;
      expect(calls[0][0]).toBe(TEST_TOKENS.VALID_TOKEN);
    });
  });
});
