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

async function createTokenForRole(email: string, role: 'USER' | 'ADMIN') {
  const passwordHash = await bcrypt.hash('Password123!', 10);
  const user = await prisma.user.create({
    data: { name: email, email, passwordHash, role },
  });
  return jwt.sign(
    { userId: user.id, email: user.email, role: user.role },
    env.JWT_SECRET,
    { expiresIn: '1h' }
  );
}

describe('Admin Seat Addition & Dashboard Stats APIs', () => {
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    await resetDatabase();
    adminToken = await createTokenForRole('admin@example.com', 'ADMIN');
    userToken = await createTokenForRole('user@example.com', 'USER');
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows ADMIN to add seats and increases both totalSeats and availableSeats', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'SEAT-001',
          name: 'Tech Expo',
          description: 'Expo',
          venue: 'Hall 1',
          category: 'Technology',
          eventDate: new Date(Date.now() + 5 * 86400000),
          ticketPrice: '500.00',
          totalSeats: 100,
          availableSeats: 40,
        },
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.data.totalSeats).toBe(150);
      expect(res.body.data.availableSeats).toBe(90);
    });

    it('rejects invalid seat quantities (0, negative, decimal, missing)', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'SEAT-002',
          name: 'Tech Expo 2',
          description: 'Expo',
          venue: 'Hall 2',
          category: 'Technology',
          eventDate: new Date(Date.now() + 5 * 86400000),
          ticketPrice: '500.00',
          totalSeats: 100,
          availableSeats: 100,
        },
      });

      for (const payload of [{ seats: 0 }, { seats: -10 }, { seats: 5.5 }, {}]) {
        const res = await request(app)
          .post(`/api/events/${event.id}/add-seats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send(payload);
        expect(res.status).toBe(400);
      }
    });

    it('forbids non-admin users from adding seats with 403', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'SEAT-003',
          name: 'Restricted Expo',
          description: 'Expo',
          venue: 'Hall 3',
          category: 'Technology',
          eventDate: new Date(Date.now() + 5 * 86400000),
          ticketPrice: '500.00',
          totalSeats: 100,
          availableSeats: 100,
        },
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 20 });

      expect(res.status).toBe(403);
    });
  });

  describe('GET /api/admin/stats', () => {
    it('returns admin overview statistics and forbids regular users', async () => {
      const forbiddenRes = await request(app)
        .get('/api/admin/stats')
        .set('Authorization', `Bearer ${userToken}`);
      expect(forbiddenRes.status).toBe(403);

      const res = await request(app)
        .get('/api/admin/stats')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({
        totalEvents: 0,
        upcomingEvents: 0,
        totalBookings: 0,
        confirmedBookings: 0,
        cancelledBookings: 0,
      });
    });
  });
});
