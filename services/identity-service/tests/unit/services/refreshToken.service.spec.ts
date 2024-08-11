import { RefreshTokenRepository } from '../../../src/repositories/refreshToken.repository';
import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { PrismaClient } from '@prisma/client';

describe('RefreshTokenRepository', () => {
  let refreshTokenRepository: RefreshTokenRepository;
  let prismaMock: any;

  beforeEach(() => {
    prismaMock = {
      refreshToken: {
        create: jest.fn(),
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        deleteMany: jest.fn(),
        delete: jest.fn(),
      },
    };

    refreshTokenRepository = new RefreshTokenRepository(prismaMock);
    jest.clearAllMocks();
  });

  describe('saveRefreshToken', () => {
    it('should save refresh token with 7-day expiration', async () => {
      // Arrange
      const userId = 'user-123';
      const refreshToken = 'refresh_token_value';
      const beforeSave = new Date();

      prismaMock.refreshToken.create.mockResolvedValue({
        userId,
        token: refreshToken,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      });

      // Act
      await refreshTokenRepository.saveRefreshToken(userId, refreshToken);

      // Assert
      expect(prismaMock.refreshToken.create).toHaveBeenCalledWith({
        data: {
          userId,
          token: refreshToken,
          expiresAt: expect.any(Date),
        },
      });

      // Verify expiration is approximately 7 days
      const callArgs = prismaMock.refreshToken.create.mock.calls[0][0];
      const expirationTime = callArgs.data.expiresAt.getTime() - beforeSave.getTime();
      const sevenDaysInMs = 7 * 24 * 60 * 60 * 1000;
      // Allow 1-second tolerance
      expect(Math.abs(expirationTime - sevenDaysInMs)).toBeLessThan(1000);
    });

    it('should create token for specific user', async () => {
      // Arrange
      const userId = 'user-456';
      const refreshToken = 'another_token';

      prismaMock.refreshToken.create.mockResolvedValue({
        userId,
        token: refreshToken,
      });

      // Act
      await refreshTokenRepository.saveRefreshToken(userId, refreshToken);

      // Assert
      expect(prismaMock.refreshToken.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          userId,
          token: refreshToken,
        }),
      });
    });

    it('should handle multiple tokens for same user', async () => {
      // Arrange
      const userId = 'user-789';
      const token1 = 'token_1';
      const token2 = 'token_2';

      prismaMock.refreshToken.create.mockResolvedValue({
        userId,
        token: token1,
      });

      // Act
      await refreshTokenRepository.saveRefreshToken(userId, token1);

      prismaMock.refreshToken.create.mockResolvedValue({
        userId,
        token: token2,
      });

      await refreshTokenRepository.saveRefreshToken(userId, token2);

      // Assert
      expect(prismaMock.refreshToken.create).toHaveBeenCalledTimes(2);
      expect(prismaMock.refreshToken.create).toHaveBeenNthCalledWith(1, {
        data: expect.objectContaining({
          userId,
          token: token1,
        }),
      });
      expect(prismaMock.refreshToken.create).toHaveBeenNthCalledWith(2, {
        data: expect.objectContaining({
          userId,
          token: token2,
        }),
      });
    });
  });

  describe('findByToken', () => {
    it('should find refresh token by token value', async () => {
      // Arrange
      const tokenData = {
        id: '1',
        userId: 'user-123',
        token: 'refresh_token',
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        createdAt: new Date(),
      };

      prismaMock.refreshToken.findUnique.mockResolvedValue(tokenData);

      // Act
      const result = await (refreshTokenRepository as any).findByToken('refresh_token');

      // Assert
      expect(prismaMock.refreshToken.findUnique).toHaveBeenCalledWith({
        where: { token: 'refresh_token' },
      });
      expect(result).toEqual(tokenData);
    });

    it('should return null for non-existent token', async () => {
      // Arrange
      prismaMock.refreshToken.findUnique.mockResolvedValue(null);

      // Act
      const result = await (refreshTokenRepository as any).findByToken('non_existent_token');

      // Assert
      expect(result).toBeNull();
    });
  });

  describe('deleteByToken', () => {
    it('should delete refresh token by token value', async () => {
      // Arrange
      const tokenValue = 'token_to_delete';

      prismaMock.refreshToken.delete.mockResolvedValue({
        id: '1',
        token: tokenValue,
      });

      // Act
      await (refreshTokenRepository as any).deleteByToken(tokenValue);

      // Assert
      expect(prismaMock.refreshToken.delete).toHaveBeenCalledWith({
        where: { token: tokenValue },
      });
    });

    it('should handle deletion of non-existent token gracefully', async () => {
      // Arrange
      prismaMock.refreshToken.delete.mockRejectedValue(
        new Error('Record not found'),
      );

      // Act & Assert
      await expect(
        (refreshTokenRepository as any).deleteByToken('non_existent'),
      ).rejects.toThrow('Record not found');
    });
  });

  describe('deleteByUserId', () => {
    it('should delete all refresh tokens for a user', async () => {
      // Arrange
      const userId = 'user-123';

      prismaMock.refreshToken.deleteMany.mockResolvedValue({
        count: 3,
      });

      // Act
      await (refreshTokenRepository as any).deleteByUserId(userId);

      // Assert
      expect(prismaMock.refreshToken.deleteMany).toHaveBeenCalledWith({
        where: { userId },
      });
    });

    it('should handle deletion for user with no tokens', async () => {
      // Arrange
      const userId = 'user-no-tokens';

      prismaMock.refreshToken.deleteMany.mockResolvedValue({
        count: 0,
      });

      // Act
      await (refreshTokenRepository as any).deleteByUserId(userId);

      // Assert
      expect(prismaMock.refreshToken.deleteMany).toHaveBeenCalledWith({
        where: { userId },
      });
    });
  });

  describe('isTokenExpired', () => {
    it('should return true for expired token', () => {
      // Arrange
      const expiredToken = {
        expiresAt: new Date(Date.now() - 1000), // 1 second ago
      };

      // Act & Assert
      const isExpired = (refreshTokenRepository as any).isTokenExpired(expiredToken);
      expect(isExpired).toBe(true);
    });

    it('should return false for valid token', () => {
      // Arrange
      const validToken = {
        expiresAt: new Date(Date.now() + 1000 * 60 * 60), // 1 hour from now
      };

      // Act & Assert
      const isExpired = (refreshTokenRepository as any).isTokenExpired(validToken);
      expect(isExpired).toBe(false);
    });
  });
});
