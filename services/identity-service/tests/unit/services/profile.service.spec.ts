import { ProfileService, UserProfile } from '../../../src/services/profile.service';
import { UserRepository } from '../../../src/repositories/user.repository';
import { RoleRepository } from '../../../src/repositories/role.repository';
import { UserRoleRepository } from '../../../src/repositories/userRole.repository';
import { CacheService } from '../../../src/services/cache.service';
import { UserStatus } from '@prisma/client';
import { jest, describe, it, expect, beforeEach } from '@jest/globals';

describe('ProfileService', () => {
  let profileService: ProfileService;
  let userRepository: jest.Mocked<UserRepository>;
  let roleRepository: jest.Mocked<RoleRepository>;
  let userRoleRepository: jest.Mocked<UserRoleRepository>;
  let cacheService: jest.Mocked<CacheService>;

  const mockUser = {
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

  const mockUserProfile: UserProfile = {
    id: 'user-1',
    firstName: 'John',
    lastName: 'Doe',
    email: 'test@test.com',
    phone: '1234567890',
    roles: ['USER'],
  };

  const mockUserRoles = [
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

  beforeEach(() => {
    userRepository = {
      findById: jest.fn(),
    } as unknown as jest.Mocked<UserRepository>;

    roleRepository = {} as jest.Mocked<RoleRepository>;

    userRoleRepository = {
      findRolesByUserId: jest.fn(),
    } as unknown as jest.Mocked<UserRoleRepository>;

    cacheService = {
      get: jest.fn(),
      set: jest.fn(),
      delete: jest.fn(),
      flush: jest.fn(),
      exists: jest.fn(),
    } as unknown as jest.Mocked<CacheService>;

    profileService = new ProfileService(
      userRepository,
      roleRepository,
      userRoleRepository,
      cacheService,
    );

    jest.clearAllMocks();
  });

  describe('getUserProfile - Cache Integration', () => {
    it('should return user profile from cache when available', async () => {
      cacheService.get.mockResolvedValue(mockUserProfile);

      const result = await profileService.getUserProfile('user-1');

      expect(result).toEqual(mockUserProfile);
      expect(cacheService.get).toHaveBeenCalledWith('user-profile:user-1');
      expect(userRepository.findById).not.toHaveBeenCalled();
      expect(userRoleRepository.findRolesByUserId).not.toHaveBeenCalled();
    });

    it('should fetch from repository and cache when not in cache', async () => {
      cacheService.get.mockResolvedValue(null);
      userRepository.findById.mockResolvedValue(mockUser as any);
      userRoleRepository.findRolesByUserId.mockResolvedValue(mockUserRoles as any);

      const result = await profileService.getUserProfile('user-1');

      expect(result).toEqual(mockUserProfile);
      expect(cacheService.get).toHaveBeenCalledWith('user-profile:user-1');
      expect(userRepository.findById).toHaveBeenCalledWith('user-1');
      expect(userRoleRepository.findRolesByUserId).toHaveBeenCalledWith('user-1');
      expect(cacheService.set).toHaveBeenCalledWith('user-profile:user-1', mockUserProfile, 3600);
    });

    it('should use correct cache key format', async () => {
      cacheService.get.mockResolvedValue(null);
      userRepository.findById.mockResolvedValue(mockUser as any);
      userRoleRepository.findRolesByUserId.mockResolvedValue(mockUserRoles as any);

      await profileService.getUserProfile('user-456');

      expect(cacheService.get).toHaveBeenCalledWith('user-profile:user-456');
      expect(cacheService.set).toHaveBeenCalledWith(
        'user-profile:user-456',
        expect.objectContaining({ id: 'user-1' }),
        3600
      );
    });

    it('should use 1-hour TTL for cache (3600 seconds)', async () => {
      cacheService.get.mockResolvedValue(null);
      userRepository.findById.mockResolvedValue(mockUser as any);
      userRoleRepository.findRolesByUserId.mockResolvedValue(mockUserRoles as any);

      await profileService.getUserProfile('user-1');

      expect(cacheService.set).toHaveBeenCalledWith(
        'user-profile:user-1',
        mockUserProfile,
        3600
      );
    });

    it('should handle multiple consecutive calls with caching', async () => {
      cacheService.get.mockResolvedValue(mockUserProfile);

      const result1 = await profileService.getUserProfile('user-1');
      const result2 = await profileService.getUserProfile('user-1');

      expect(result1).toEqual(mockUserProfile);
      expect(result2).toEqual(mockUserProfile);
      expect(userRepository.findById).not.toHaveBeenCalled();
      expect(cacheService.get).toHaveBeenCalledTimes(2);
    });
  });

  describe('getUserProfile - Core Functionality', () => {
    it('should return user profile with roles', async () => {
      cacheService.get.mockResolvedValue(null);
      userRepository.findById.mockResolvedValue(mockUser as any);
      userRoleRepository.findRolesByUserId.mockResolvedValue(mockUserRoles as any);

      const result = await profileService.getUserProfile('user-1');

      expect(userRepository.findById).toHaveBeenCalledWith('user-1');
      expect(userRoleRepository.findRolesByUserId).toHaveBeenCalledWith('user-1');
      expect(result).toEqual(mockUserProfile);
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

      cacheService.get.mockResolvedValue(null);
      userRepository.findById.mockResolvedValue(user as any);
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
      cacheService.get.mockResolvedValue(null);
      userRepository.findById.mockResolvedValue(null);

      await expect(profileService.getUserProfile('non-existent-id')).rejects.toThrow(
        'User not found',
      );
    });

    it('should exclude sensitive fields', async () => {
      cacheService.get.mockResolvedValue(null);
      userRepository.findById.mockResolvedValue(mockUser as any);
      userRoleRepository.findRolesByUserId.mockResolvedValue([]);

      const result = await profileService.getUserProfile('user-1');

      expect(result).not.toHaveProperty('passwordHash');
      expect(result).not.toHaveProperty('emailVerificationToken');
      expect(result).not.toHaveProperty('emailVerificationExpiresAt');
    });

    it('should include user metadata', async () => {
      cacheService.get.mockResolvedValue(null);
      userRepository.findById.mockResolvedValue(mockUser as any);
      userRoleRepository.findRolesByUserId.mockResolvedValue([]);

      const result = await profileService.getUserProfile('user-1');

      expect(result.id).toBe('user-1');
      expect(result.email).toBe('test@test.com');
      expect(result.firstName).toBe('John');
      expect(result.lastName).toBe('Doe');
    });

    it('should handle multiple roles correctly', async () => {
      cacheService.get.mockResolvedValue(null);
      userRepository.findById.mockResolvedValue(mockUser as any);
      const multipleRoles = [
        {
          userId: 'user-1',
          roleId: 'role-1',
          role: { id: 'role-1', name: 'USER', description: 'User', createdAt: new Date(), updatedAt: new Date() },
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          userId: 'user-1',
          roleId: 'role-2',
          role: { id: 'role-2', name: 'ADMIN', description: 'Admin', createdAt: new Date(), updatedAt: new Date() },
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];
      userRoleRepository.findRolesByUserId.mockResolvedValue(multipleRoles as any);

      const result = await profileService.getUserProfile('user-1');

      expect(result.roles).toEqual(['USER', 'ADMIN']);
    });
  });

  describe('invalidateProfileCache', () => {
    it('should delete user profile from cache', async () => {
      cacheService.delete.mockResolvedValue(undefined);

      await profileService.invalidateProfileCache('user-1');

      expect(cacheService.delete).toHaveBeenCalledWith('user-profile:user-1');
    });

    it('should use correct cache key format for invalidation', async () => {
      cacheService.delete.mockResolvedValue(undefined);

      await profileService.invalidateProfileCache('user-456');

      expect(cacheService.delete).toHaveBeenCalledWith('user-profile:user-456');
    });
  });
});

