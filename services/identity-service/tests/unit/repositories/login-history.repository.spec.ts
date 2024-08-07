import { PrismaClient } from '@prisma/client';
import { jest, describe, it, expect, beforeEach } from '@jest/globals';

jest.mock('@prisma/client');

class LoginHistoryRepository {
  constructor(private prisma: PrismaClient) {}

  async recordLogin(data: any) {
    return this.prisma.loginHistory?.create?.({ data });
  }

  async getHistory(userId: string) {
    return this.prisma.loginHistory?.findMany?.({
      where: { userId },
      orderBy: { loginAt: 'desc' },
    });
  }
}

describe('LoginHistoryRepository', () => {
  let loginHistoryRepository: LoginHistoryRepository;
  let mockPrisma: jest.Mocked<PrismaClient>;

  beforeEach(() => {
    mockPrisma = {
      loginHistory: {
        create: jest.fn(),
        findMany: jest.fn(),
      },
    } as any;

    loginHistoryRepository = new LoginHistoryRepository(mockPrisma);
    jest.clearAllMocks();
  });

  it('should record login attempt', async () => {
    const loginData = {
      userId: 'user-1',
      success: true,
      ipAddress: '192.168.1.1',
    };

    const createdRecord = {
      id: 'login-1',
      ...loginData,
      loginAt: new Date(),
    };

    mockPrisma.loginHistory.create.mockResolvedValue(createdRecord as any);

    const result = await loginHistoryRepository.recordLogin(loginData);

    expect(mockPrisma.loginHistory.create).toHaveBeenCalledWith({
      data: loginData,
    });

    expect(result).toEqual(createdRecord);
  });

  it('should retrieve login history', async () => {
    const history = [
      {
        id: 'login-1',
        userId: 'user-1',
        success: true,
        ipAddress: '192.168.1.1',
        loginAt: new Date(),
      },
      {
        id: 'login-2',
        userId: 'user-1',
        success: false,
        ipAddress: '192.168.1.2',
        loginAt: new Date(),
      },
    ];

    mockPrisma.loginHistory.findMany.mockResolvedValue(history as any);

    const result = await loginHistoryRepository.getHistory('user-1');

    expect(mockPrisma.loginHistory.findMany).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
      orderBy: { loginAt: 'desc' },
    });

    expect(result).toEqual(history);
  });
});
