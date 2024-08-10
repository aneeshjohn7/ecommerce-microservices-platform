import { UserRoleRepository } from '../../../src/repositories/userRole.repository';
import { PrismaClient } from '@prisma/client';
import { jest, describe, it, expect, beforeEach } from '@jest/globals';

jest.mock('@prisma/client');

describe('UserRoleRepository', () => {
  let userRoleRepository: UserRoleRepository;
  let mockPrisma: jest.Mocked<PrismaClient>;

  beforeEach(() => {
    mockPrisma = {
      userRole: {
        create: jest.fn(),
        findMany: jest.fn(),
        delete: jest.fn(),
      },
    } as any;

    userRoleRepository = new UserRoleRepository(mockPrisma);
    jest.clearAllMocks();
  });

  it('should assign role to user', async () => {
    const userRole = {
      userId: 'user-1',
      roleId: 'role-1',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    mockPrisma.userRole.create.mockResolvedValue(userRole as any);

    const result = await userRoleRepository.assignRoleToUser('user-1', 'role-1');

    expect(mockPrisma.userRole.create).toHaveBeenCalledWith({
      data: {
        userId: 'user-1',
        roleId: 'role-1',
      },
    });

    expect(result).toEqual(userRole);
  });

  it('should get user roles', async () => {
    const userRoles = [
      {
        userId: 'user-1',
        roleId: 'role-1',
        role: {
          id: 'role-1',
          name: 'USER',
          description: 'Standard user role',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    mockPrisma.userRole.findMany.mockResolvedValue(userRoles as any);

    const result = await userRoleRepository.findRolesByUserId('user-1');

    expect(mockPrisma.userRole.findMany).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
      include: { role: true },
    });

    expect(result).toEqual(userRoles);
  });

  it('should remove role from user', async () => {
    const deletedUserRole = {
      userId: 'user-1',
      roleId: 'role-1',
    };

    mockPrisma.userRole.delete.mockResolvedValue(deletedUserRole as any);

    const result = await mockPrisma.userRole.delete({
      where: {
        userId_roleId: {
          userId: 'user-1',
          roleId: 'role-1',
        },
      },
    });

    expect(result).toEqual(deletedUserRole);
  });
});
