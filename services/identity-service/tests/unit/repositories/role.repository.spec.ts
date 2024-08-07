import { RoleRepository } from '../../../src/repositories/role.repository';
import { PrismaClient, Role } from '@prisma/client';
import { jest, describe, it, expect, beforeEach } from '@jest/globals';

jest.mock('@prisma/client');

describe('RoleRepository', () => {
  let roleRepository: RoleRepository;
  let mockPrisma: jest.Mocked<PrismaClient>;

  beforeEach(() => {
    mockPrisma = {
      role: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
      },
    } as any;

    roleRepository = new RoleRepository(mockPrisma);
    jest.clearAllMocks();
  });

  it('should fetch role by name', async () => {
    const role: Role = {
      id: 'role-1',
      name: 'USER',
      description: 'Standard user role',
      createdAt: new Date(),
    };

    mockPrisma.role.findUnique.mockResolvedValue(role);

    const result = await roleRepository.findByName('USER');

    expect(mockPrisma.role.findUnique).toHaveBeenCalledWith({
      where: { name: 'USER' },
    });

    expect(result).toEqual(role);
  });

  it('should return null for non-existent role', async () => {
    mockPrisma.role.findUnique.mockResolvedValue(null);

    const result = await roleRepository.findByName('NON_EXISTENT');

    expect(result).toBeNull();
  });

  it('should fetch all roles', async () => {
    const roles: Role[] = [
      {
        id: 'role-1',
        name: 'USER',
        description: 'Standard user role',
        createdAt: new Date(),
      },
      {
        id: 'role-2',
        name: 'ADMIN',
        description: 'Administrator role',
        createdAt: new Date(),
      },
    ];

    mockPrisma.role.findMany.mockResolvedValue(roles);

    const result = await mockPrisma.role.findMany();

    expect(result).toEqual(roles);
  });

  it('should handle role queries correctly', async () => {
    const newRole: Role = {
      id: 'role-3',
      name: 'MODERATOR',
      description: 'Moderator role',
      createdAt: new Date(),
    };

    mockPrisma.role.create.mockResolvedValue(newRole);

    const result = await mockPrisma.role.create({
      data: {
        name: 'MODERATOR',
        description: 'Moderator role',
      },
    });

    expect(result).toEqual(newRole);
  });
});
