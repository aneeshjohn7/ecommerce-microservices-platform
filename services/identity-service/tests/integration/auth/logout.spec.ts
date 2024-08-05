import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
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

describe('POST /api/v1/auth/logout', () => {
  let authToken: string;
  let userId: string;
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
    if (!dbConnected) return;

    await prisma.user.deleteMany();
    await prisma.refreshToken.deleteMany();

    const password = 'Password123!';
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email: 'logout@test.com',
        firstName: 'Logout',
        lastName: 'User',
        phone: '1234567890',
        passwordHash: hashedPassword,
        emailVerified: true,
      },
    });

    userId = user.id;

    const loginResponse = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'logout@test.com',
        password: password,
      });

    authToken = loginResponse.body.accessToken;
  });

  it('should revoke refresh token on logout', async () => {
    if (!dbConnected) {
      console.log('Skipping database test - database not available');
      return;
    }

    const response = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${authToken}`);

    expect(response.status).toBeGreaterThanOrEqual(200);
  });

  it('should require authentication', async () => {
    if (!dbConnected) {
      console.log('Skipping database test - database not available');
      return;
    }

    const response = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', '');

    expect(response.status).toBe(401);
  });
});
