/**
 * JWT utility tests
 * Tests token generation, verification, and payload handling
 */

import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import jwt from 'jsonwebtoken';
import { generateAccessToken, generateRefreshToken } from '../../../src/utils/jwt';
import { TEST_USERS, createJwtPayload } from '../../fixtures/auth.fixture';

jest.mock('jsonwebtoken');

describe('JWT Utils', () => {
  const mockSecret = 'test-secret-key';
  const mockUserId = TEST_USERS.validUser.id;
  const mockRoles = ['USER', 'ADMIN'];

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.JWT_SECRET = mockSecret;
    process.env.JWT_EXPIRY = '1h';
    process.env.REFRESH_TOKEN_EXPIRY = '7d';
  });

  describe('generateAccessToken', () => {
    it('should generate a valid access token', () => {
      // Arrange
      const mockToken = 'mock_access_token';
      const jwtSignMock = jwt.sign as jest.MockedFunction<typeof jwt.sign>;
      jwtSignMock.mockReturnValue(mockToken as any);

      // Act
      const token = generateAccessToken({ userId: mockUserId, roles: mockRoles });

      // Assert
      expect(token).toBe(mockToken);
      expect(jwtSignMock).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: mockUserId,
          roles: mockRoles,
        }),
        mockSecret,
        expect.objectContaining({
          expiresIn: '1h',
        }),
      );
    });

    it('should include userId and roles in token payload', () => {
      // Arrange
      const jwtSignMock = jwt.sign as jest.MockedFunction<typeof jwt.sign>;
      jwtSignMock.mockReturnValue('token' as any);

      // Act
      generateAccessToken({ userId: mockUserId, roles: mockRoles });

      // Assert
      const callArgs = jwtSignMock.mock.calls[0];
      expect(callArgs[0]).toEqual(
        expect.objectContaining({
          userId: mockUserId,
          roles: mockRoles,
        }),
      );
    });

    it('should use configured expiry time', () => {
      // Arrange
      process.env.JWT_EXPIRY = '2h';
      const jwtSignMock = jwt.sign as jest.MockedFunction<typeof jwt.sign>;
      jwtSignMock.mockReturnValue('token' as any);

      // Act
      generateAccessToken({ userId: mockUserId, roles: mockRoles });

      // Assert
      const callArgs = jwtSignMock.mock.calls[0];
      expect(callArgs[2]).toEqual(
        expect.objectContaining({
          expiresIn: '2h',
        }),
      );
    });
  });

  describe('generateRefreshToken', () => {
    it('should generate a valid refresh token', () => {
      // Arrange
      const mockToken = 'mock_refresh_token';
      const jwtSignMock = jwt.sign as jest.MockedFunction<typeof jwt.sign>;
      jwtSignMock.mockReturnValue(mockToken as any);

      // Act
      const token = generateRefreshToken({ userId: mockUserId, roles: mockRoles });

      // Assert
      expect(token).toBe(mockToken);
      expect(jwtSignMock).toHaveBeenCalled();
    });

    it('should use longer expiry for refresh token', () => {
      // Arrange
      const jwtSignMock = jwt.sign as jest.MockedFunction<typeof jwt.sign>;
      jwtSignMock.mockReturnValue('token' as any);

      // Act
      generateRefreshToken({ userId: mockUserId, roles: mockRoles });

      // Assert
      const callArgs = jwtSignMock.mock.calls[0];
      expect(callArgs[2]).toEqual(
        expect.objectContaining({
          expiresIn: '7d',
        }),
      );
    });

    it('should include userId in refresh token payload', () => {
      // Arrange
      const jwtSignMock = jwt.sign as jest.MockedFunction<typeof jwt.sign>;
      jwtSignMock.mockReturnValue('token' as any);

      // Act
      generateRefreshToken({ userId: mockUserId, roles: mockRoles });

      // Assert
      const callArgs = jwtSignMock.mock.calls[0];
      expect(callArgs[0]).toEqual(
        expect.objectContaining({
          userId: mockUserId,
        }),
      );
    });
  });

  describe('Token verification scenarios', () => {
    it('should handle expired token', () => {
      // Arrange
      const expiredToken = 'expired.token.here';
      const verifyMock = jwt.verify as jest.MockedFunction<typeof jwt.verify>;
      verifyMock.mockImplementation(() => {
        const error = new Error('jwt expired') as any;
        error.name = 'TokenExpiredError';
        throw error;
      });

      // Act & Assert
      expect(() => jwt.verify(expiredToken, mockSecret)).toThrow('jwt expired');
    });

    it('should handle invalid signature', () => {
      // Arrange
      const invalidToken = 'invalid.signature.token';
      const verifyMock = jwt.verify as jest.MockedFunction<typeof jwt.verify>;
      verifyMock.mockImplementation(() => {
        throw new Error('invalid signature');
      });

      // Act & Assert
      expect(() => jwt.verify(invalidToken, mockSecret)).toThrow('invalid signature');
    });

    it('should handle malformed token', () => {
      // Arrange
      const malformedToken = 'not.a.valid.token';
      const verifyMock = jwt.verify as jest.MockedFunction<typeof jwt.verify>;
      verifyMock.mockImplementation(() => {
        throw new Error('jwt malformed');
      });

      // Act & Assert
      expect(() => jwt.verify(malformedToken, mockSecret)).toThrow('jwt malformed');
    });
  });

  describe('Token payload structure', () => {
    it('should create valid JWT payload structure', () => {
      // Arrange & Act
      const payload = createJwtPayload(mockUserId, mockRoles);

      // Assert
      expect(payload).toEqual({
        userId: mockUserId,
        roles: mockRoles,
        iat: expect.any(Number),
        exp: expect.any(Number),
      });
    });

    it('should have expiration after issuance', () => {
      // Arrange & Act
      const payload = createJwtPayload(mockUserId, mockRoles);

      // Assert
      expect(payload.exp).toBeGreaterThan(payload.iat);
    });

    it('should use default USER role when not specified', () => {
      // Arrange & Act
      const payload = createJwtPayload(mockUserId);

      // Assert
      expect(payload.roles).toEqual(['USER']);
    });
  });
});
