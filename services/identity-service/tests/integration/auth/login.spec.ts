import request from 'supertest';
import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from '@jest/globals';

import app from '../../../src/app';
import { config } from '../../../src/config/env';

const prisma = new PrismaClient();

describe('POST /api/v1/auth/login', () => {
  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    await prisma.refreshToken.deleteMany({});
    await prisma.userRole.deleteMany({});
    await prisma.user.deleteMany({});
    await prisma.role.deleteMany({});

    // Ensure USER role exists
    await prisma.role.create({
      data: {
        name: 'USER',
        description: 'Standard user role',
      },
    });
  });

  it('should login successfully with valid credentials', async () => {
    // Arrange: Create a verified user
    const password = 'ValidPassword123!';
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email: 'login@test.com',
        firstName: 'Login',
        lastName: 'User',
        phone: '1234567890',
        passwordHash: hashedPassword,
        status: 'ACTIVE',
        emailVerified: true,
      },
    });

    // Assign USER role
    const role = await prisma.role.findUnique({ where: { name: 'USER' } });
    if (role) {
      await prisma.userRole.create({
        data: {
          userId: user.id,
          roleId: role.id,
        },
      });
    }

    // Act
    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'login@test.com',
        password,
      });

    // Assert
    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('accessToken');
    expect(response.body).toHaveProperty('refreshToken');

    // Verify access token is valid JWT
    const decoded = jwt.verify(
      response.body.accessToken,
      config.jwtConfig.accessTokenSecret,
    ) as any;
    expect(decoded.userId).toBe(user.id);
    expect(decoded.roles).toContain('USER');

    // Verify refresh token was saved to database
    const savedRefreshToken = await prisma.refreshToken.findFirst({
      where: { userId: user.id },
    });
    expect(savedRefreshToken).not.toBeNull();
    expect(savedRefreshToken?.token).toBe(response.body.refreshToken);
  });

  it('should reject login with invalid email format', async () => {
    // Act
    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'not-an-email',
        password: 'SomePassword123!',
      });

    // Assert
    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('error');
  });

  it('should reject login with missing password', async () => {
    // Act
    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'test@test.com',
      });

    // Assert
    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('error');
  });

  it('should reject login for non-existent user', async () => {
    // Act
    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'nonexistent@test.com',
        password: 'Password123!',
      });

    // Assert
    expect(response.status).toBe(401);
    expect(response.body.error.message).toContain('Invalid email or password');
  });

  it('should reject login with wrong password', async () => {
    // Arrange: Create a user
    const password = 'CorrectPassword123!';
    const hashedPassword = await bcrypt.hash(password, 10);

    await prisma.user.create({
      data: {
        email: 'wrongpass@test.com',
        firstName: 'Wrong',
        lastName: 'Pass',
        phone: '1234567890',
        passwordHash: hashedPassword,
        status: 'ACTIVE',
        emailVerified: true,
      },
    });

    // Act
    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'wrongpass@test.com',
        password: 'WrongPassword123!',
      });

    // Assert
    expect(response.status).toBe(401);
    expect(response.body.error.message).toContain('Invalid email or password');
  });

  it('should reject login when email is not verified', async () => {
    // Arrange: Create an unverified user
    const password = 'ValidPassword123!';
    const hashedPassword = await bcrypt.hash(password, 10);

    await prisma.user.create({
      data: {
        email: 'unverified@test.com',
        firstName: 'Unverified',
        lastName: 'User',
        phone: '1234567890',
        passwordHash: hashedPassword,
        status: 'ACTIVE',
        emailVerified: false,
        emailVerificationToken: 'some-token',
        emailVerificationExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    // Act
    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'unverified@test.com',
        password,
      });

    // Assert
    expect(response.status).toBe(403);
    expect(response.body.error.message).toContain('Email not verified');
  });

  it('should reject login when user account is inactive', async () => {
    // Arrange: Create an inactive user
    const password = 'ValidPassword123!';
    const hashedPassword = await bcrypt.hash(password, 10);

    await prisma.user.create({
      data: {
        email: 'inactive@test.com',
        firstName: 'Inactive',
        lastName: 'User',
        phone: '1234567890',
        passwordHash: hashedPassword,
        status: 'INACTIVE',
        emailVerified: true,
      },
    });

    // Act
    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'inactive@test.com',
        password,
      });

    // Assert
    expect(response.status).toBe(403);
    expect(response.body.error.message).toContain('User account is not active');
  });

  it('should include user roles in login response', async () => {
    // Arrange: Create a user with multiple roles
    const password = 'ValidPassword123!';
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email: 'roles@test.com',
        firstName: 'Roles',
        lastName: 'User',
        phone: '1234567890',
        passwordHash: hashedPassword,
        status: 'ACTIVE',
        emailVerified: true,
      },
    });

    // Create ADMIN role
    await prisma.role.create({
      data: {
        name: 'ADMIN',
        description: 'Administrator role',
      },
    });

    // Assign both USER and ADMIN roles
    const userRole = await prisma.role.findUnique({ where: { name: 'USER' } });
    const adminRole = await prisma.role.findUnique({ where: { name: 'ADMIN' } });

    if (userRole) {
      await prisma.userRole.create({
        data: { userId: user.id, roleId: userRole.id },
      });
    }

    if (adminRole) {
      await prisma.userRole.create({
        data: { userId: user.id, roleId: adminRole.id },
      });
    }

    // Act
    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'roles@test.com',
        password,
      });

    // Assert
    expect(response.status).toBe(200);

    const decoded = jwt.verify(
      response.body.accessToken,
      config.jwtConfig.accessTokenSecret,
    ) as any;
    expect(decoded.roles).toContain('USER');
    expect(decoded.roles).toContain('ADMIN');
  });
});
