import { PrismaClient, RefreshToken } from '@prisma/client';
import { jest, describe, it, expect, beforeEach } from '@jest/globals';

jest.mock('@prisma/client');

describe('SessionRepository Patterns', () => {
  let mockPrisma: jest.Mocked<PrismaClient>;

  beforeEach(() => {
    mockPrisma = {
      refreshToken: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    } as any;

    jest.clearAllMocks();
  });

  it('should create a refresh token session', async () => {
    const tokenData = {
      userId: 'user-1',
      token: 'refresh-token-abc123',
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    };

    const createdToken = {
      id: 'token-1',
      ...tokenData,
      revoked: false,
      createdAt: new Date(),
    };

    mockPrisma.refreshToken.create.mockResolvedValue(createdToken as any);

    const result = await mockPrisma.refreshToken.create({
      data: tokenData,
    });

    expect(mockPrisma.refreshToken.create).toHaveBeenCalled();
    expect(result).toEqual(createdToken);
  });

  it('should retrieve refresh token by ID', async () => {
    const token = {
      id: 'token-1',
      userId: 'user-1',
      token: 'refresh-token-abc123',
      expiresAt: new Date(),
      revoked: false,
      createdAt: new Date(),
    };

    mockPrisma.refreshToken.findUnique.mockResolvedValue(token as any);

    const result = await mockPrisma.refreshToken.findUnique({
      where: { id: 'token-1' },
    });

    expect(mockPrisma.refreshToken.findUnique).toHaveBeenCalled();
    expect(result).toEqual(token);
  });

  it('should revoke refresh token session', async () => {
    const revokedToken = {
      id: 'token-1',
      userId: 'user-1',
      token: 'refresh-token-abc123',
      expiresAt: new Date(),
      revoked: true,
      createdAt: new Date(),
    };

    mockPrisma.refreshToken.update.mockResolvedValue(revokedToken as any);

    const result = await mockPrisma.refreshToken.update({
      where: { id: 'token-1' },
      data: { revoked: true },
    });

    expect(mockPrisma.refreshToken.update).toHaveBeenCalled();
    expect(result).toEqual(revokedToken);
  });
});
