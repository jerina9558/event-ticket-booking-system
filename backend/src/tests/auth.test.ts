import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { createApp } from '../app';
import { prisma } from '../config/prisma';
import { env } from '../config/env';
import { resetDatabase, setupTestDatabaseLifecycle } from './helpers/db';

const app = createApp();
setupTestDatabaseLifecycle();

describe('Authentication & Authorization APIs', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user with USER role, hashed password, and returns a JWT token', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeTruthy();
      expect(res.body.data.user).toMatchObject({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'USER',
      });
      expect(res.body.data.user.passwordHash).toBeUndefined();

      const dbUser = await prisma.user.findUnique({ where: { email: 'alice@example.com' } });
      expect(dbUser).not.toBeNull();
      expect(dbUser?.passwordHash).not.toBe('Password123!');
      expect(await bcrypt.compare('Password123!', dbUser!.passwordHash)).toBe(true);
    });

    it('prevents privilege escalation when role=ADMIN is supplied during registration', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Sneaky User',
        email: 'sneaky@example.com',
        password: 'Password123!',
        role: 'ADMIN',
      });

      expect(res.status).toBe(201);
      expect(res.body.data.user.role).toBe('USER');
    });

    it('rejects duplicate email registration with 409', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        password: 'Password123!',
      });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Two',
        email: 'alice@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });

    it('rejects invalid email format with 400', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'not-an-email',
        password: 'Password123!',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('rejects weak password with 400', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'alice@example.com',
        password: '123',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      const passwordHash = await bcrypt.hash('StrongPass1!', 10);
      await prisma.user.create({
        data: {
          name: 'Bob Builder',
          email: 'bob@example.com',
          passwordHash,
          role: 'USER',
        },
      });
    });

    it('logs in successfully with valid credentials and returns JWT', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com',
        password: 'StrongPass1!',
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeTruthy();
      expect(res.body.data.user.email).toBe('bob@example.com');
      expect(res.body.data.user.passwordHash).toBeUndefined();
    });

    it('rejects incorrect password with 401', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com',
        password: 'WrongPassword1!',
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('rejects non-existent email with 401', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'StrongPass1!',
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('Authentication & Role Authorization Middleware', () => {
    it('rejects protected route without Authorization header with 401', async () => {
      const res = await request(app).get('/api/bookings/me');
      expect(res.status).toBe(401);
    });

    it('rejects invalid JWT token with 401', async () => {
      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', 'Bearer invalid.jwt.token');

      expect(res.status).toBe(401);
    });

    it('rejects expired JWT token with 401', async () => {
      const expiredToken = jwt.sign(
        { userId: 1, email: 'user@example.com', role: 'USER' },
        env.JWT_SECRET,
        { expiresIn: -10 }
      );

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${expiredToken}`);

      expect(res.status).toBe(401);
    });

    it('forbids normal USER from accessing admin-only endpoints with 403', async () => {
      const passwordHash = await bcrypt.hash('UserPass1!', 10);
      const user = await prisma.user.create({
        data: {
          name: 'Regular User',
          email: 'user@example.com',
          passwordHash,
          role: 'USER',
        },
      });

      const token = jwt.sign(
        { userId: user.id, email: user.email, role: user.role },
        env.JWT_SECRET,
        { expiresIn: '1h' }
      );

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send({
          eventCode: 'EVT-001',
          name: 'Test Concert',
          description: 'Live concert',
          venue: 'Main Hall',
          category: 'Music',
          eventDate: new Date(Date.now() + 86400000).toISOString(),
          ticketPrice: 49.99,
          totalSeats: 100,
        });

      expect(res.status).toBe(403);
    });
  });
});
