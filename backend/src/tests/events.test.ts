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

async function createAdminAndToken() {
  const passwordHash = await bcrypt.hash('AdminPass1!', 10);
  const admin = await prisma.user.create({
    data: {
      name: 'Admin User',
      email: `admin-${Date.now()}@example.com`,
      passwordHash,
      role: 'ADMIN',
    },
  });
  const token = jwt.sign(
    { userId: admin.id, email: admin.email, role: admin.role },
    env.JWT_SECRET,
    { expiresIn: '1h' }
  );
  return { admin, token };
}

async function createRegularUserAndToken() {
  const passwordHash = await bcrypt.hash('UserPass1!', 10);
  const user = await prisma.user.create({
    data: {
      name: 'Normal User',
      email: `user-${Date.now()}@example.com`,
      passwordHash,
      role: 'USER',
    },
  });
  const token = jwt.sign(
    { userId: user.id, email: user.email, role: user.role },
    env.JWT_SECRET,
    { expiresIn: '1h' }
  );
  return { user, token };
}

function futureDate(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

function pastDate(hoursAgo: number): string {
  return new Date(Date.now() - hoursAgo * 60 * 60 * 1000).toISOString();
}

describe('Event Management & Search APIs', () => {
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    await resetDatabase();
    ({ token: adminToken } = await createAdminAndToken());
    ({ token: userToken } = await createRegularUserAndToken());
  });

  describe('POST /api/events', () => {
    it('allows ADMIN to create a new event', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'TECH-2026',
          name: 'Global Tech Summit',
          description: 'Annual software engineering conference.',
          venue: 'Grand Convention Center',
          category: 'Technology',
          eventDate: futureDate(10),
          ticketPrice: 1499.5,
          totalSeats: 200,
          imageUrl: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.eventCode).toBe('TECH-2026');
      expect(res.body.data.availableSeats).toBe(200);
      expect(Number(res.body.data.ticketPrice)).toBe(1499.5);
    });

    it('rejects duplicate eventCode with 409 without modifying existing record', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'DUP-001',
          name: 'Original Event',
          description: 'Original description',
          venue: 'Hall A',
          category: 'Music',
          eventDate: futureDate(5),
          ticketPrice: 50,
          totalSeats: 100,
        });

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'DUP-001',
          name: 'Conflicting Event',
          description: 'Should fail',
          venue: 'Hall B',
          category: 'Sports',
          eventDate: futureDate(7),
          ticketPrice: 80,
          totalSeats: 50,
        });

      expect(res.status).toBe(409);
      const existing = await prisma.event.findUnique({ where: { eventCode: 'DUP-001' } });
      expect(existing?.name).toBe('Original Event');
    });

    it('rejects event creation by non-admin user with 403', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'USER-EVT',
          name: 'Unauthorized Event',
          description: 'Should fail',
          venue: 'Hall A',
          category: 'Music',
          eventDate: futureDate(5),
          ticketPrice: 25,
          totalSeats: 50,
        });

      expect(res.status).toBe(403);
    });

    it('rejects invalid event payload (negative price or zero seats) with 400', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-EVT',
          name: 'Invalid Event',
          description: 'Bad data',
          venue: 'Hall A',
          category: 'Music',
          eventDate: futureDate(5),
          ticketPrice: -10,
          totalSeats: 0,
        });

      expect(res.status).toBe(400);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('allows ADMIN to update an event', async () => {
      const created = await prisma.event.create({
        data: {
          eventCode: 'UPD-001',
          name: 'Old Name',
          description: 'Old Desc',
          venue: 'Old Venue',
          category: 'Music',
          eventDate: new Date(futureDate(10)),
          ticketPrice: '40.00',
          totalSeats: 100,
          availableSeats: 100,
        },
      });

      const res = await request(app)
        .put(`/api/events/${created.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'UPD-001',
          name: 'Updated Name',
          venue: 'New Arena',
          ticketPrice: 55.25,
        });

      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe('Updated Name');
      expect(res.body.data.venue).toBe('New Arena');
      expect(Number(res.body.data.ticketPrice)).toBe(55.25);
    });

    it('rejects duplicate eventCode during update with 409', async () => {
      await prisma.event.create({
        data: {
          eventCode: 'CODE-A',
          name: 'Event A',
          description: 'Desc A',
          venue: 'Venue A',
          category: 'Music',
          eventDate: new Date(futureDate(5)),
          ticketPrice: '30.00',
          totalSeats: 50,
          availableSeats: 50,
        },
      });

      const eventB = await prisma.event.create({
        data: {
          eventCode: 'CODE-B',
          name: 'Event B',
          description: 'Desc B',
          venue: 'Venue B',
          category: 'Arts',
          eventDate: new Date(futureDate(6)),
          ticketPrice: '40.00',
          totalSeats: 50,
          availableSeats: 50,
        },
      });

      const res = await request(app)
        .put(`/api/events/${eventB.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'CODE-A' });

      expect(res.status).toBe(409);
      const unchangedB = await prisma.event.findUnique({ where: { id: eventB.id } });
      expect(unchangedB?.eventCode).toBe('CODE-B');
    });

    it('returns 400 for malformed event ID and 404 for non-existent event ID', async () => {
      const badIdRes = await request(app)
        .put('/api/events/not-a-number')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Valid Event Name' });
      expect(badIdRes.status).toBe(400);

      const missingRes = await request(app)
        .put('/api/events/999999')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Valid Event Name' });
      expect(missingRes.status).toBe(404);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('deletes an event without bookings and removes it from listings', async () => {
      const evt = await prisma.event.create({
        data: {
          eventCode: 'DEL-001',
          name: 'Deletable Event',
          description: 'Will be deleted',
          venue: 'Hall Z',
          category: 'Comedy',
          eventDate: new Date(futureDate(8)),
          ticketPrice: '20.00',
          totalSeats: 40,
          availableSeats: 40,
        },
      });

      const res = await request(app)
        .delete(`/api/events/${evt.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      const listRes = await request(app).get('/api/events');
      expect(listRes.body.data.events.find((e: { id: number }) => e.id === evt.id)).toBeUndefined();
    });

    it('safely deletes an event with existing bookings without corrupting booking history', async () => {
      const { user, token } = await createRegularUserAndToken();
      const evt = await prisma.event.create({
        data: {
          eventCode: 'DEL-HIST',
          name: 'Booked Event',
          description: 'Has bookings',
          venue: 'City Theater',
          category: 'Theater',
          eventDate: new Date(futureDate(12)),
          ticketPrice: '60.00',
          totalSeats: 50,
          availableSeats: 48,
        },
      });

      await prisma.booking.create({
        data: {
          userId: user.id,
          eventId: evt.id,
          tickets: 2,
          ticketPriceAtBooking: '60.00',
          totalPrice: '120.00',
          status: 'CONFIRMED',
        },
      });

      const delRes = await request(app)
        .delete(`/api/events/${evt.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delRes.status).toBe(200);

      // Should no longer appear in active upcoming events
      const listRes = await request(app).get('/api/events');
      expect(listRes.body.data.events.find((e: { id: number }) => e.id === evt.id)).toBeUndefined();

      // Booking history must remain intact
      const bookingsRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${token}`);
      expect(bookingsRes.status).toBe(200);
      expect(bookingsRes.body.data.bookings).toHaveLength(1);
      expect(bookingsRes.body.data.bookings[0].event.name).toBe('Booked Event');
    });
  });

  describe('GET /api/events & GET /api/events/search', () => {
    beforeEach(async () => {
      await prisma.event.createMany({
        data: [
          {
            eventCode: 'PAST-001',
            name: 'Past Concert',
            description: 'Already happened',
            venue: 'Old Stadium',
            category: 'Music',
            eventDate: new Date(pastDate(5)),
            ticketPrice: '250.00',
            totalSeats: 100,
            availableSeats: 50,
          },
          {
            eventCode: 'MUS-001',
            name: 'Indie Rock Night',
            description: 'Live indie bands',
            venue: 'Echo Arena',
            category: 'Music',
            eventDate: new Date(futureDate(3)),
            ticketPrice: '450.00',
            totalSeats: 150,
            availableSeats: 150,
          },
          {
            eventCode: 'TECH-001',
            name: 'AI Developers Conf',
            description: 'Hands-on AI workshops',
            venue: 'Silicon Hall',
            category: 'Technology',
            eventDate: new Date(futureDate(10)),
            ticketPrice: '1999.00',
            totalSeats: 300,
            availableSeats: 300,
          },
          {
            eventCode: 'SPO-001',
            name: 'City Marathon Expo',
            description: 'Running and wellness',
            venue: 'Echo Arena',
            category: 'Sports',
            eventDate: new Date(futureDate(20)),
            ticketPrice: '300.00',
            totalSeats: 500,
            availableSeats: 500,
          },
        ],
      });
    });

    it('returns only upcoming events with pagination and sorting', async () => {
      const res = await request(app).get('/api/events?page=1&limit=2&sortBy=ticketPrice&sortOrder=asc');

      expect(res.status).toBe(200);
      expect(res.body.data.events).toHaveLength(2);
      expect(res.body.data.pagination.total).toBe(3);
      expect(res.body.data.events[0].eventCode).toBe('SPO-001');
      expect(res.body.data.events[1].eventCode).toBe('MUS-001');
    });

    it('searches by event name and venue', async () => {
      const nameRes = await request(app).get('/api/events/search?name=Indie');
      expect(nameRes.status).toBe(200);
      expect(nameRes.body.data.events).toHaveLength(1);
      expect(nameRes.body.data.events[0].eventCode).toBe('MUS-001');

      const venueRes = await request(app).get('/api/events/search?venue=Echo');
      expect(venueRes.status).toBe(200);
      expect(venueRes.body.data.events).toHaveLength(2);
    });

    it('filters by category, date range, price range, and combined filters', async () => {
      const catRes = await request(app).get('/api/events/search?category=Technology');
      expect(catRes.status).toBe(200);
      expect(catRes.body.data.events).toHaveLength(1);

      const priceRes = await request(app).get('/api/events/search?minPrice=400&maxPrice=1000');
      expect(priceRes.status).toBe(200);
      expect(priceRes.body.data.events).toHaveLength(1);
      expect(priceRes.body.data.events[0].eventCode).toBe('MUS-001');

      const dateRes = await request(app).get(
        `/api/events/search?startDate=${encodeURIComponent(futureDate(5))}&endDate=${encodeURIComponent(futureDate(15))}`
      );
      expect(dateRes.status).toBe(200);
      expect(dateRes.body.data.events).toHaveLength(1);
      expect(dateRes.body.data.events[0].eventCode).toBe('TECH-001');

      const combinedRes = await request(app).get(
        '/api/events/search?venue=Echo&category=Sports&maxPrice=350'
      );
      expect(combinedRes.status).toBe(200);
      expect(combinedRes.body.data.events).toHaveLength(1);
      expect(combinedRes.body.data.events[0].eventCode).toBe('SPO-001');
    });
  });
});
