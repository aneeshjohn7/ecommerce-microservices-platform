import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from '@jest/globals';
import app from '../../../src/app';

const prisma = new PrismaClient();

describe('POST /api/v1/auth/verify-email', () => {
  let dbConnected = false;

  beforeAll(async () => {
    try {
      await prisma.$connect();
      dbConnected = true;
    } catch (error) {
      console.log('Database not available for integration tests');
      dbConnected = false;
    }
  });

  afterAll(async () => {
    if (dbConnected) {
      await prisma.$disconnect();
    }
  });

  beforeEach(async () => {
    if (dbConnected) {
      await prisma.user.deleteMany();
    }
  });

  it('should verify email with valid token', async () => {
    if (!dbConnected) {
      console.log('Skipping database test - database not available');
      return;
    }

    const user = await prisma.user.create({
      data: {
        email: 'verify@test.com',
        firstName: 'Verify',
        lastName: 'User',
        phone: '1234567890',
        passwordHash: 'hashed_password',
        emailVerified: false,
        emailVerificationToken: 'valid-token-123',
        emailVerificationExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    const response = await request(app)
      .get('/api/v1/auth/verify-email')
      .query({ token: 'valid-token-123' });

    expect(response.status).toBe(200);

    const verifiedUser = await prisma.user.findUnique({
      where: { id: user.id },
    });

    expect(verifiedUser?.emailVerified).toBe(true);
    expect(verifiedUser?.emailVerificationToken).toBeNull();
  });

  it('should reject expired token', async () => {
    if (!dbConnected) {
      console.log('Skipping database test - database not available');
      return;
    }

    await prisma.user.create({
      data: {
        email: 'expired@test.com',
        firstName: 'Expired',
        lastName: 'User',
        phone: '1234567890',
        passwordHash: 'hashed_password',
        emailVerified: false,
        emailVerificationToken: 'expired-token',
        emailVerificationExpiresAt: new Date(Date.now() - 1000),
      },
    });

    const response = await request(app)
      .get('/api/v1/auth/verify-email')
      .query({ token: 'expired-token' });

    expect(response.status).toBeGreaterThanOrEqual(400);
  });

  it('should reject invalid token', async () => {
    if (!dbConnected) {
      console.log('Skipping database test - database not available');
      return;
    }

    const response = await request(app)
      .get('/api/v1/auth/verify-email')
      .query({ token: 'invalid-nonexistent-token' });

    expect(response.status).toBeGreaterThanOrEqual(400);
  });

  it('should allow login after email verification', async () => {
    if (!dbConnected) {
      console.log('Skipping database test - database not available');
      return;
    }

    const password = 'Password123!';
    const hashedPassword = await require('bcrypt').hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email: 'loginafter@test.com',
        firstName: 'LoginAfter',
        lastName: 'User',
        phone: '1234567890',
        passwordHash: hashedPassword,
        emailVerified: false,
        emailVerificationToken: 'verify-token-456',
        emailVerificationExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    const verifyResponse = await request(app)
      .get('/api/v1/auth/verify-email')
      .query({ token: 'verify-token-456' });

    expect(verifyResponse.status).toBe(200);

    const loginResponse = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'loginafter@test.com',
        password: password,
      });

    expect(loginResponse.status).toBe(200);
  });
});
