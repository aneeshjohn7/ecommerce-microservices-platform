/**
 * Test fixtures for authentication testing
 * Provides reusable test data for all auth-related tests
 */

import { UserStatus } from '@prisma/client';
import bcrypt from 'bcrypt';

export const TEST_USERS = {
  validUser: {
    id: 'user-1',
    email: 'valid@test.com',
    firstName: 'Valid',
    lastName: 'User',
    phone: '1234567890',
    password: 'ValidPassword123!',
    passwordHash: '', // Set by setup
    status: UserStatus.ACTIVE,
    emailVerified: true,
    emailVerificationToken: null,
    emailVerificationExpiresAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  },

  unverifiedUser: {
    id: 'user-2',
    email: 'unverified@test.com',
    firstName: 'Unverified',
    lastName: 'User',
    phone: '0987654321',
    password: 'UnverifiedPassword123!',
    passwordHash: '',
    status: UserStatus.ACTIVE,
    emailVerified: false,
    emailVerificationToken: 'token-unverified',
    emailVerificationExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    createdAt: new Date(),
    updatedAt: new Date(),
  },

  inactiveUser: {
    id: 'user-3',
    email: 'inactive@test.com',
    firstName: 'Inactive',
    lastName: 'User',
    phone: '5555555555',
    password: 'InactivePassword123!',
    passwordHash: '',
    status: UserStatus.INACTIVE,
    emailVerified: true,
    emailVerificationToken: null,
    emailVerificationExpiresAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
};

export const TEST_CREDENTIALS = {
  valid: {
    email: TEST_USERS.validUser.email,
    password: TEST_USERS.validUser.password,
  },
  wrongPassword: {
    email: TEST_USERS.validUser.email,
    password: 'WrongPassword123!',
  },
  nonExistentUser: {
    email: 'nonexistent@test.com',
    password: 'SomePassword123!',
  },
};

export const TEST_TOKENS = {
  validAccessToken:
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJ1c2VyLTEiLCJyb2xlcyI6WyJVU0VSIl0sImlhdCI6MTcwMDY0MDAwMCwiZXhwIjoxNzAwNjQzNjAwfQ.test_signature',
  expiredToken:
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJ1c2VyLTEiLCJyb2xlcyI6WyJVU0VSIl0sImlhdCI6MTcwMDY0MDAwMCwiZXhwIjoxNzAwNjQwMDAwfQ.test_signature',
  malformedToken: 'not.a.token',
  invalidSignature:
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJ1c2VyLTEiLCJyb2xlcyI6WyJVU0VSIl0sImlhdCI6MTcwMDY0MDAwMCwiZXhwIjoxNzAwNjQzNjAwfQ.wrong_signature',
};

export const TEST_ROLES = {
  user: {
    id: 'role-1',
    name: 'USER',
    description: 'Standard user role',
  },
  admin: {
    id: 'role-2',
    name: 'ADMIN',
    description: 'Administrator role',
  },
};

/**
 * Helper: Create a user with hashed password
 */
export async function createTestUserWithHashedPassword(
  user: (typeof TEST_USERS)[keyof typeof TEST_USERS],
) {
  const hash = await bcrypt.hash(user.password, 10);
  return {
    ...user,
    passwordHash: hash,
  };
}

/**
 * Helper: Create JWT payload
 */
export function createJwtPayload(userId: string, roles: string[] = ['USER']) {
  return {
    userId,
    roles,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 3600, // 1 hour
  };
}
