import { UserRepository } from '../../../src/repositories/user.repository';
import { PrismaClient, UserStatus, Prisma } from '@prisma/client';
import { ConflictError } from '../../../src/errors/ConflictError';
import { jest, describe, it, expect, beforeEach } from '@jest/globals';

jest.mock('@prisma/client');

describe('UserRepository', () => {
  let userRepository: UserRepository;
  let mockPrisma: jest.Mocked<PrismaClient>;

  beforeEach(() => {
    mockPrisma = {
      user: {
        create: jest.fn(),
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
      },
    } as any;

    userRepository = new UserRepository(mockPrisma);
    jest.clearAllMocks();
  });

  it('should create a new user', async () => {
    const userData: Prisma.UserCreateInput = {
      email: 'newuser@test.com',
      firstName: 'New',
      lastName: 'User',
      phone: '1234567890',
      passwordHash: 'hashed_password',
      status: UserStatus.ACTIVE,
      emailVerified: false,
    };

    const createdUser = {
      id: 'user-1',
      email: userData.email,
      firstName: userData.firstName,
      lastName: userData.lastName,
      phone: userData.phone,
      status: UserStatus.ACTIVE,
      emailVerified: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    mockPrisma.user.create.mockResolvedValue(createdUser as any);

    const result = await userRepository.create(userData);

    expect(mockPrisma.user.create).toHaveBeenCalledWith({
      data: userData,
      omit: {
        passwordHash: true,
        emailVerificationToken: true,
        emailVerificationExpiresAt: true,
      },
    });

    expect(result).toEqual(createdUser);
  });

  it('should find user by email', async () => {
    const user = {
      id: 'user-1',
      email: 'test@test.com',
      firstName: 'Test',
      lastName: 'User',
      phone: '1234567890',
      passwordHash: 'hashed_password',
      status: UserStatus.ACTIVE,
      emailVerified: true,
      emailVerificationToken: null,
      emailVerificationExpiresAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    mockPrisma.user.findUnique.mockResolvedValue(user as any);

    const result = await userRepository.findByEmail('test@test.com');

    expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
      where: { email: 'test@test.com' },
    });

    expect(result).toEqual(user);
  });

  it('should find user by ID', async () => {
    const user = {
      id: 'user-1',
      email: 'test@test.com',
      firstName: 'Test',
      lastName: 'User',
      phone: '1234567890',
      passwordHash: 'hashed_password',
      status: UserStatus.ACTIVE,
      emailVerified: true,
      emailVerificationToken: null,
      emailVerificationExpiresAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    mockPrisma.user.findUnique.mockResolvedValue(user as any);

    const result = await userRepository.findById('user-1');

    expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: 'user-1' },
    });

    expect(result).toEqual(user);
  });

  it('should update email verification status', async () => {
    const updatedUser = {
      id: 'user-1',
      email: 'test@test.com',
      firstName: 'Test',
      lastName: 'User',
      phone: '1234567890',
      passwordHash: 'hashed_password',
      status: UserStatus.ACTIVE,
      emailVerified: true,
      emailVerificationToken: null,
      emailVerificationExpiresAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    mockPrisma.user.update.mockResolvedValue(updatedUser as any);

    const result = await userRepository.updateEmailVerificationStatus('user-1', true);

    expect(mockPrisma.user.update).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      data: {
        emailVerified: true,
        emailVerificationToken: null,
        emailVerificationExpiresAt: null,
      },
    });

    expect(result).toEqual(updatedUser);
  });

  it('should return null for non-existent user', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);

    const result = await userRepository.findById('non-existent-id');

    expect(result).toBeNull();
  });

  it('should throw ConflictError when user with same email exists', async () => {
    const userData: Prisma.UserCreateInput = {
      email: 'existing@test.com',
      firstName: 'New',
      lastName: 'User',
      phone: '1234567890',
      passwordHash: 'hashed_password',
      status: UserStatus.ACTIVE,
      emailVerified: false,
    };

    const conflictError = new ConflictError('User with this email already exists');
    mockPrisma.user.create.mockRejectedValue(conflictError);

    await expect(userRepository.create(userData)).rejects.toThrow('User with this email already exists');
  });
});
