import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { Request, Response, NextFunction } from 'express';
import { authenticate } from '../../../src/middleware/auth.middleware';
import { TEST_HEADERS, TEST_USER_ID, TEST_TOKENS } from '../../fixtures/auth.fixture';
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
    
    // Set a default secret for tests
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
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'Unauthorized',
      });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should return 401 when Bearer token is empty', () => {
      mockRequest.headers = { authorization: 'Bearer' };

      authenticate(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'Unauthorized',
      });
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

      expect(jwt.verify).toHaveBeenCalledWith(
        TEST_TOKENS.VALID_TOKEN,
        process.env.JWT_ACCESS_SECRET
      );
      expect(mockRequest.user).toEqual(decodedUser);
      expect(mockNext).toHaveBeenCalled();
      expect(mockResponse.status).not.toHaveBeenCalled();
    });

    it('should attach user object to request with userId and roles', () => {
      const decodedUser = {
        userId: 'user-456',
        roles: ['admin', 'user'],
      };

      mockRequest.headers = TEST_HEADERS.withValidAuth;
      (jwt.verify as jest.Mock<any>).mockReturnValue(decodedUser);

      authenticate(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockRequest.user).toEqual({
        userId: 'user-456',
        roles: ['admin', 'user'],
      });
    });
  });

  describe('Invalid Token', () => {
    it('should return 401 when token is expired', () => {
      mockRequest.headers = TEST_HEADERS.withExpiredAuth;
      const error = new Error('Token expired');
      (jwt.verify as jest.Mock<any>).mockImplementation(() => {
        throw error;
      });

      authenticate(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'Invalid or expired token',
      });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should return 401 when token is invalid', () => {
      mockRequest.headers = TEST_HEADERS.withInvalidAuth;
      const error = new Error('Invalid token signature');
      (jwt.verify as jest.Mock<any>).mockImplementation(() => {
        throw error;
      });

      authenticate(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'Invalid or expired token',
      });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should return 401 when jwt.verify throws any error', () => {
      mockRequest.headers = TEST_HEADERS.withValidAuth;
      (jwt.verify as jest.Mock<any>).mockImplementation(() => {
        throw new Error('Any error');
      });

      authenticate(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'Invalid or expired token',
      });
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

    it('should handle token with extra Bearer prefixes correctly', () => {
      mockRequest.headers = { authorization: 'Bearer token1 token2' };
      const decodedUser = { userId: TEST_USER_ID, roles: ['user'] };
      (jwt.verify as jest.Mock<any>).mockReturnValue(decodedUser);

      authenticate(mockRequest as Request, mockResponse as Response, mockNext);

      const calls = (jwt.verify as jest.Mock<any>).mock.calls;
      expect(calls[0][0]).toBe('token1');
    });
  });

  describe('Secret Key Usage', () => {
    it('should use JWT_ACCESS_SECRET environment variable', () => {
      const originalSecret = process.env.JWT_ACCESS_SECRET;
      process.env.JWT_ACCESS_SECRET = 'test-secret-key';

      const decodedUser = { userId: TEST_USER_ID, roles: ['user'] };
      mockRequest.headers = TEST_HEADERS.withValidAuth;
      (jwt.verify as jest.Mock<any>).mockReturnValue(decodedUser);

      authenticate(mockRequest as Request, mockResponse as Response, mockNext);

      const calls = (jwt.verify as jest.Mock<any>).mock.calls;
      expect(calls[0][1]).toBe('test-secret-key');

      process.env.JWT_ACCESS_SECRET = originalSecret;
    });
  });
});

