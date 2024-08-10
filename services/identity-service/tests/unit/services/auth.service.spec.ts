import { AuthService } from '../../../src/services/auth.service';
import { UserRepository } from '../../../src/repositories/user.repository';
import { RoleRepository } from '../../../src/repositories/role.repository';
import { UserRoleRepository } from '../../../src/repositories/userRole.repository';
import { RefreshTokenRepository } from '../../../src/repositories/refreshToken.repository';
import bcrypt from 'bcrypt';
import { UserStatus } from '@prisma/client';
import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { TEST_USERS, TEST_CREDENTIALS, createTestUserWithHashedPassword } from '../../fixtures/auth.fixture';

// Mock bcrypt
jest.mock('bcrypt', () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

// Mock JWT utils
jest.mock('../../../src/utils/jwt', () => ({
  generateAccessToken: jest.fn(),
  generateRefreshToken: jest.fn(),
}));

describe('AuthService.register', () => {
  type UserRepositoryMock = {
    create: jest.MockedFunction<UserRepository['create']>;
  };

  let authService: AuthService;
  let userRepository: UserRepositoryMock;
  let roleRepository: any;
  let userRoleRepository: any;
  let refreshTokenRepository: any;

  beforeEach(() => {
    userRepository = {
      create: jest.fn(),
    };
    roleRepository = {};
    userRoleRepository = {};
    refreshTokenRepository = {};

    authService = new AuthService(
      userRepository as unknown as UserRepository,
      roleRepository,
      userRoleRepository,
      refreshTokenRepository,
    );

    jest.clearAllMocks();
  });

  it('should register a new user successfully', async () => {
    const registerData = {
      firstName: 'Aneesh',
      lastName: 'John',
      email: 'aneesh@test.com',
      password: 'password123',
      phone: '1234567890',
    };

    // Arrange: mock bcrypt.hash()
    const hashedPassword = 'hashed_password';

    const hashMock = bcrypt.hash as unknown as jest.MockedFunction<
      (password: string, saltRounds: number) => Promise<string>
    >;

    hashMock.mockResolvedValue(hashedPassword);

    // Arrange: mock repository response
    const createdUser = {
      id: '1',
      email: registerData.email,
      firstName: registerData.firstName,
      lastName: registerData.lastName,
      phone: registerData.phone,
      status: UserStatus.ACTIVE,
      emailVerified: false,
      emailVerificationToken: null,
      emailVerificationExpiresAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    userRepository.create.mockResolvedValue(createdUser);

    // Act
    const result = await authService.register(registerData);

    // Assert: bcrypt was called correctly
    expect(hashMock).toHaveBeenCalledWith(
      registerData.password,
      expect.any(Number),
    );

    // Assert: repository was called correctly
    expect(userRepository.create).toHaveBeenCalledWith(expect.objectContaining({
      email: registerData.email,
      firstName: registerData.firstName,
      lastName: registerData.lastName,
      phone: registerData.phone,
      passwordHash: hashedPassword,
      status: UserStatus.ACTIVE,
      emailVerified: false,
      emailVerificationToken: expect.any(String),
      emailVerificationExpiresAt: expect.any(Date),
    }));

    // Assert: service returns repository result
    expect(result).toEqual(createdUser);
  });
});

describe('AuthService.verifyEmail', () => {
  type UserRepositoryMock = {
    findByEmailVerificationToken: jest.MockedFunction<
      UserRepository['findByEmailVerificationToken']
    >;

    updateEmailVerificationStatus: jest.MockedFunction<
      UserRepository['updateEmailVerificationStatus']
    >;
  };
  let userRepository: UserRepositoryMock;
  let authService: AuthService;
  let roleRepository: any;
  let userRoleRepository: any;
  let refreshTokenRepository: any;

  beforeEach(() => {
    userRepository = {
      findByEmailVerificationToken: jest.fn(),
      updateEmailVerificationStatus: jest.fn(),
    };
    roleRepository = {};
    userRoleRepository = {};
    refreshTokenRepository = {};

    authService = new AuthService(
      userRepository as unknown as UserRepository,
      roleRepository,
      userRoleRepository,
      refreshTokenRepository,
    );
  });

    it('should verify email with a valid token', async () => {
      // Arrange
      const user = {
        id: 'user-123',
        emailVerificationExpiresAt: new Date(Date.now() + 60_000),
      };

      userRepository.findByEmailVerificationToken.mockResolvedValue(
        user as any,
      );

      // Act
      await authService.verifyEmail('valid-token');

      // Assert
      expect(userRepository.findByEmailVerificationToken).toHaveBeenCalledWith(
        'valid-token',
      );

      expect(userRepository.updateEmailVerificationStatus).toHaveBeenCalledWith(
        'user-123',
        true,
      );
    });

    it('should throw an error when token is invalid', async () => {
      // Arrange
      userRepository.findByEmailVerificationToken.mockResolvedValue(null);

      // Act & Assert
      await expect(authService.verifyEmail('invalid-token')).rejects.toThrow(
        'Invalid token',
      );

      expect(
        userRepository.updateEmailVerificationStatus,
      ).not.toHaveBeenCalled();
    });

    it('should throw an error when token has expired', async () => {
      // Arrange
      const user = {
        id: 'user-123',
        emailVerificationExpiresAt: new Date(Date.now() - 60_000),
      };

      userRepository.findByEmailVerificationToken.mockResolvedValue(
        user as any,
      );

      // Act & Assert
      await expect(authService.verifyEmail('expired-token')).rejects.toThrow(
        'Token has expired',
      );

      expect(
        userRepository.updateEmailVerificationStatus,
      ).not.toHaveBeenCalled();
    });

    it('should verify email when expiration date is null', async () => {
      // Arrange
      const user = {
        id: 'user-123',
        emailVerificationExpiresAt: null,
      };

      userRepository.findByEmailVerificationToken.mockResolvedValue(
        user as any,
      );

      // Act
      await authService.verifyEmail('valid-token');

      // Assert
      expect(userRepository.updateEmailVerificationStatus).toHaveBeenCalledWith(
        'user-123',
        true,
      );
    });
  });

describe('AuthService.login', () => {
  type Mocks = {
    userRepository: {
      findByEmail: jest.MockedFunction<UserRepository['findByEmail']>;
    };
    userRoleRepository: {
      findRolesByUserId: jest.MockedFunction<UserRoleRepository['findRolesByUserId']>;
    };
    refreshTokenRepository: {
      saveRefreshToken: jest.MockedFunction<RefreshTokenRepository['saveRefreshToken']>;
    };
  };

  let authService: AuthService;
  let mocks: Mocks;

  beforeEach(() => {
    mocks = {
      userRepository: { findByEmail: jest.fn() },
      userRoleRepository: { findRolesByUserId: jest.fn() },
      refreshTokenRepository: { saveRefreshToken: jest.fn() },
    };

    authService = new AuthService(
      mocks.userRepository as unknown as UserRepository,
      {} as RoleRepository,
      mocks.userRoleRepository as unknown as UserRoleRepository,
      mocks.refreshTokenRepository as unknown as RefreshTokenRepository,
    );

    jest.clearAllMocks();
  });

  it('should login successfully with valid credentials', async () => {
    // Arrange
    const hashedPassword = await bcrypt.hash(TEST_CREDENTIALS.valid.password, 10);
    const user = { ...TEST_USERS.validUser, passwordHash: hashedPassword };
    const userRoles = [
      { role: { id: 'role-1', name: 'USER', description: 'User' } },
    ];

    mocks.userRepository.findByEmail.mockResolvedValue(user as any);
    mocks.userRoleRepository.findRolesByUserId.mockResolvedValue(userRoles as any);

    (bcrypt.compare as any).mockResolvedValue(true);

    const mockAccessToken = 'mock_access_token';
    const mockRefreshToken = 'mock_refresh_token';
    const { generateAccessToken, generateRefreshToken } = require('../../../src/utils/jwt');
    generateAccessToken.mockReturnValue(mockAccessToken);
    generateRefreshToken.mockReturnValue(mockRefreshToken);

    // Act
    const result = await authService.login(
      TEST_CREDENTIALS.valid.email,
      TEST_CREDENTIALS.valid.password,
    );

    // Assert
    expect(mocks.userRepository.findByEmail).toHaveBeenCalledWith(TEST_CREDENTIALS.valid.email);
    expect(bcrypt.compare).toHaveBeenCalledWith(TEST_CREDENTIALS.valid.password, hashedPassword);
    expect(result).toEqual({
      accessToken: mockAccessToken,
      refreshToken: mockRefreshToken,
    });
    expect(mocks.refreshTokenRepository.saveRefreshToken).toHaveBeenCalledWith(
      user.id,
      mockRefreshToken,
    );
  });

  it('should throw error when user does not exist', async () => {
    // Arrange
    mocks.userRepository.findByEmail.mockResolvedValue(null);

    // Act & Assert
    await expect(
      authService.login(TEST_CREDENTIALS.nonExistentUser.email, TEST_CREDENTIALS.nonExistentUser.password),
    ).rejects.toThrow('Invalid email or password');

    expect(mocks.userRepository.findByEmail).toHaveBeenCalledWith(TEST_CREDENTIALS.nonExistentUser.email);
  });

  it('should throw error when password is incorrect', async () => {
    // Arrange
    const user = TEST_USERS.validUser;
    mocks.userRepository.findByEmail.mockResolvedValue(user as any);

    (bcrypt.compare as any).mockResolvedValue(false);

    // Act & Assert
    await expect(
      authService.login(TEST_CREDENTIALS.valid.email, TEST_CREDENTIALS.wrongPassword.password),
    ).rejects.toThrow('Invalid email or password');
  });

  it('should throw error when user account is inactive', async () => {
    // Arrange
    const inactiveUser = { ...TEST_USERS.inactiveUser };
    mocks.userRepository.findByEmail.mockResolvedValue(inactiveUser as any);

    (bcrypt.compare as any).mockResolvedValue(true);

    // Act & Assert
    await expect(
      authService.login(inactiveUser.email, inactiveUser.password),
    ).rejects.toThrow('User account is not active');
  });

  it('should throw error when email is not verified', async () => {
    // Arrange
    const unverifiedUser = TEST_USERS.unverifiedUser;
    mocks.userRepository.findByEmail.mockResolvedValue(unverifiedUser as any);

    (bcrypt.compare as any).mockResolvedValue(true);

    // Act & Assert
    await expect(
      authService.login(unverifiedUser.email, unverifiedUser.password),
    ).rejects.toThrow('Email not verified');
  });

  it('should include user roles in generated tokens', async () => {
    // Arrange
    const user = TEST_USERS.validUser;
    mocks.userRepository.findByEmail.mockResolvedValue(user as any);

    const userRoles = [
      { role: { id: 'role-1', name: 'USER', description: 'User' } },
      { role: { id: 'role-2', name: 'ADMIN', description: 'Admin' } },
    ];
    mocks.userRoleRepository.findRolesByUserId.mockResolvedValue(userRoles as any);

    (bcrypt.compare as any).mockResolvedValue(true);

    const mockAccessToken = 'mock_access_token_with_roles';
    const mockRefreshToken = 'mock_refresh_token_with_roles';
    const { generateAccessToken, generateRefreshToken } = require('../../../src/utils/jwt');
    generateAccessToken.mockReturnValue(mockAccessToken);
    generateRefreshToken.mockReturnValue(mockRefreshToken);

    // Act
    await authService.login(user.email, user.password);

    // Assert
    expect(generateAccessToken).toHaveBeenCalledWith({
      userId: user.id,
      roles: ['USER', 'ADMIN'],
    });
    expect(generateRefreshToken).toHaveBeenCalledWith({
      userId: user.id,
      roles: ['USER', 'ADMIN'],
    });
  });

  it('should save refresh token to database', async () => {
    // Arrange
    const user = TEST_USERS.validUser;
    mocks.userRepository.findByEmail.mockResolvedValue(user as any);
    mocks.userRoleRepository.findRolesByUserId.mockResolvedValue([
      { role: { id: 'role-1', name: 'USER', description: 'User' } },
    ] as any);

    (bcrypt.compare as any).mockResolvedValue(true);

    const mockRefreshToken = 'mock_refresh_token_to_save';
    const { generateAccessToken, generateRefreshToken } = require('../../../src/utils/jwt');
    generateAccessToken.mockReturnValue('mock_access');
    generateRefreshToken.mockReturnValue(mockRefreshToken);

    // Act
    await authService.login(user.email, user.password);

    // Assert
    expect(mocks.refreshTokenRepository.saveRefreshToken).toHaveBeenCalledWith(
      user.id,
      mockRefreshToken,
    );
  });
});

