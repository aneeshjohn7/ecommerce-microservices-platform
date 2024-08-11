import { ProfileService } from '../../../src/services/profile.service';
import { UserRepository } from '../../../src/repositories/user.repository';
import { RoleRepository } from '../../../src/repositories/role.repository';
import { UserRoleRepository } from '../../../src/repositories/userRole.repository';
import { UserStatus } from '@prisma/client';
import { jest, describe, it, expect, beforeEach } from '@jest/globals';

describe('ProfileService', () => {
  let profileService: ProfileService;
  let userRepository: jest.Mocked<UserRepository>;
  let roleRepository: jest.Mocked<RoleRepository>;
  let userRoleRepository: jest.Mocked<UserRoleRepository>;

  beforeEach(() => {
    userRepository = {
      findById: jest.fn(),
    } as unknown as jest.Mocked<UserRepository>;

    roleRepository = {} as jest.Mocked<RoleRepository>;

    userRoleRepository = {
      findRolesByUserId: jest.fn(),
    } as unknown as jest.Mocked<UserRoleRepository>;

    profileService = new ProfileService(
      userRepository,
      roleRepository,
      userRoleRepository,
    );

    jest.clearAllMocks();
  });

  it('should return user profile with roles', async () => {
    const user = {
      id: 'user-1',
      email: 'test@test.com',
      firstName: 'John',
      lastName: 'Doe',
      phone: '1234567890',
      passwordHash: 'hashed_password',
      status: UserStatus.ACTIVE,
      emailVerified: true,
      emailVerificationToken: null,
      emailVerificationExpiresAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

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

    userRepository.findById.mockResolvedValue(user);
    userRoleRepository.findRolesByUserId.mockResolvedValue(userRoles as any);

    const result = await profileService.getUserProfile('user-1');

    expect(userRepository.findById).toHaveBeenCalledWith('user-1');
    expect(userRoleRepository.findRolesByUserId).toHaveBeenCalledWith('user-1');
    expect(result).toEqual({
      id: 'user-1',
      firstName: 'John',
      lastName: 'Doe',
      email: 'test@test.com',
      phone: '1234567890',
      roles: ['USER'],
    });
  });

  it('should format profile response correctly', async () => {
    const user = {
      id: 'user-2',
      email: 'admin@test.com',
      firstName: 'Admin',
      lastName: 'User',
      phone: '9876543210',
      passwordHash: 'hashed_password',
      status: UserStatus.ACTIVE,
      emailVerified: true,
      emailVerificationToken: null,
      emailVerificationExpiresAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const userRoles = [
      {
        userId: 'user-2',
        roleId: 'role-1',
        role: {
          id: 'role-1',
          name: 'ADMIN',
          description: 'Administrator role',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    userRepository.findById.mockResolvedValue(user);
    userRoleRepository.findRolesByUserId.mockResolvedValue(userRoles as any);

    const result = await profileService.getUserProfile('user-2');

    expect(result).toHaveProperty('id');
    expect(result).toHaveProperty('firstName');
    expect(result).toHaveProperty('lastName');
    expect(result).toHaveProperty('email');
    expect(result).toHaveProperty('phone');
    expect(result).toHaveProperty('roles');
  });

  it('should throw error for non-existent user', async () => {
    userRepository.findById.mockResolvedValue(null);

    await expect(profileService.getUserProfile('non-existent-id')).rejects.toThrow(
      'User not found',
    );
  });

  it('should exclude sensitive fields', async () => {
    const user = {
      id: 'user-1',
      email: 'test@test.com',
      firstName: 'John',
      lastName: 'Doe',
      phone: '1234567890',
      passwordHash: 'hashed_password',
      status: UserStatus.ACTIVE,
      emailVerified: true,
      emailVerificationToken: 'token-123',
      emailVerificationExpiresAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    userRepository.findById.mockResolvedValue(user);
    userRoleRepository.findRolesByUserId.mockResolvedValue([]);

    const result = await profileService.getUserProfile('user-1');

    expect(result).not.toHaveProperty('passwordHash');
    expect(result).not.toHaveProperty('emailVerificationToken');
    expect(result).not.toHaveProperty('emailVerificationExpiresAt');
  });

  it('should include user metadata', async () => {
    const user = {
      id: 'user-1',
      email: 'test@test.com',
      firstName: 'John',
      lastName: 'Doe',
      phone: '1234567890',
      passwordHash: 'hashed_password',
      status: UserStatus.ACTIVE,
      emailVerified: true,
      emailVerificationToken: null,
      emailVerificationExpiresAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    userRepository.findById.mockResolvedValue(user);
    userRoleRepository.findRolesByUserId.mockResolvedValue([]);

    const result = await profileService.getUserProfile('user-1');

    expect(result.id).toBe('user-1');
    expect(result.email).toBe('test@test.com');
    expect(result.firstName).toBe('John');
    expect(result.lastName).toBe('Doe');
  });
});
