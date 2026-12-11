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

async function seedUser(email: string, role: 'USER' | 'ADMIN' = 'USER') {
  const passwordHash = await bcrypt.hash('Password123!', 10);
  const user = await prisma.user.create({
    data: { name: email.split('@')[0], email, passwordHash, role },
  });
  const token = jwt.sign(
    { userId: user.id, email: user.email, role: user.role },
    env.JWT_SECRET,
    { expiresIn: '1h' }
  );
  return { user, token };
}

function futureDate(days: number): Date {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

describe('Ticket Booking, Concurrency, and Cancellation APIs', () => {
  let userToken: string;
  let userId: number;
  let otherUserToken: string;
  let adminToken: string;

  beforeEach(async () => {
    await resetDatabase();
    ({ user: { id: userId }, token: userToken } = await seedUser('buyer1@example.com', 'USER'));
    ({ token: otherUserToken } = await seedUser('buyer2@example.com', 'USER'));
    ({ token: adminToken } = await seedUser('admin@example.com', 'ADMIN'));
  });

  describe('POST /api/events/:id/book', () => {
    it('books 1 ticket successfully and decrements available seats', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'BK-001',
          name: 'Jazz Evening',
          description: 'Smooth jazz',
          venue: 'Blue Note',
          category: 'Music',
          eventDate: futureDate(5),
          ticketPrice: '499.00',
          totalSeats: 20,
          availableSeats: 20,
        },
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.tickets).toBe(1);
      expect(res.body.data.status).toBe('CONFIRMED');
      expect(Number(res.body.data.ticketPriceAtBooking)).toBe(499.0);
      expect(Number(res.body.data.totalPrice)).toBe(499.0);

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.availableSeats).toBe(19);
    });

    it('books multiple tickets with exact decimal calculation and preserves historical price', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'BK-DEC',
          name: 'Symphony Gala',
          description: 'Orchestra night',
          venue: 'Opera House',
          category: 'Music',
          eventDate: futureDate(7),
          ticketPrice: '333.33',
          totalSeats: 50,
          availableSeats: 50,
        },
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });

      expect(bookRes.status).toBe(201);
      expect(Number(bookRes.body.data.totalPrice)).toBe(999.99);

      // Admin later changes ticket price
      await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 999.0 });

      const myBookingsRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(myBookingsRes.status).toBe(200);
      expect(myBookingsRes.body.data.bookings).toHaveLength(1);
      expect(Number(myBookingsRes.body.data.bookings[0].ticketPriceAtBooking)).toBe(333.33);
      expect(Number(myBookingsRes.body.data.bookings[0].totalPrice)).toBe(999.99);
    });

    it('rejects zero, negative, decimal, missing, and over-capacity ticket quantities without altering seats', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'BK-VAL',
          name: 'Comedy Club',
          description: 'Standup special',
          venue: 'Laugh Factory',
          category: 'Comedy',
          eventDate: futureDate(4),
          ticketPrice: '25.00',
          totalSeats: 5,
          availableSeats: 5,
        },
      });

      for (const payload of [
        { tickets: 0 },
        { tickets: -2 },
        { tickets: 1.5 },
        {},
        { tickets: 6 },
      ]) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send(payload);

        expect([400, 409]).toContain(res.status);
        expect(res.body.success).toBe(false);
      }

      const untouched = await prisma.event.findUnique({ where: { id: event.id } });
      expect(untouched?.availableSeats).toBe(5);
    });

    it('rejects booking on sold-out and past events', async () => {
      const soldOut = await prisma.event.create({
        data: {
          eventCode: 'BK-SOLD',
          name: 'Sold Out Show',
          description: 'Full house',
          venue: 'Arena',
          category: 'Music',
          eventDate: futureDate(5),
          ticketPrice: '50.00',
          totalSeats: 10,
          availableSeats: 0,
        },
      });

      const soldRes = await request(app)
        .post(`/api/events/${soldOut.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });
      expect([400, 409]).toContain(soldRes.status);

      const pastEvent = await prisma.event.create({
        data: {
          eventCode: 'BK-PAST',
          name: 'Started Event',
          description: 'Started 5 mins ago',
          venue: 'Arena',
          category: 'Music',
          eventDate: new Date(Date.now() - 5 * 60 * 1000),
          ticketPrice: '50.00',
          totalSeats: 10,
          availableSeats: 10,
        },
      });

      const pastRes = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });
      expect(pastRes.status).toBe(400);
    });

    it('prevents overselling when two concurrent requests compete for limited remaining seats', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'BK-CONC',
          name: 'Hot Ticket Concert',
          description: 'Only 3 seats left',
          venue: 'Main Stage',
          category: 'Music',
          eventDate: futureDate(6),
          ticketPrice: '75.00',
          totalSeats: 10,
          availableSeats: 3,
        },
      });

      const [res1, res2] = await Promise.all([
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: 2 }),
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${otherUserToken}`)
          .send({ tickets: 2 }),
      ]);

      const statuses = [res1.status, res2.status].sort();
      expect(statuses).toEqual([201, 409]);

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.availableSeats).toBe(1);
    });

    it('never oversells when 4 concurrent users compete for 5 remaining seats', async () => {
      const { token: token3 } = await seedUser('buyer3@example.com', 'USER');
      const { token: token4 } = await seedUser('buyer4@example.com', 'USER');

      const event = await prisma.event.create({
        data: {
          eventCode: 'BK-CONC-5',
          name: 'Limited 5-Seat Workshop',
          description: 'Only 5 seats remaining',
          venue: 'Studio B',
          category: 'Workshops',
          eventDate: futureDate(6),
          ticketPrice: '50.00',
          totalSeats: 10,
          availableSeats: 5,
        },
      });

      const responses = await Promise.all([
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: 2 }),
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${otherUserToken}`)
          .send({ tickets: 2 }),
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${token3}`)
          .send({ tickets: 2 }),
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${token4}`)
          .send({ tickets: 2 }),
      ]);

      const successes = responses.filter((r) => r.status === 201);
      const conflicts = responses.filter((r) => r.status === 409);

      expect(successes).toHaveLength(2);
      expect(conflicts).toHaveLength(2);

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.availableSeats).toBe(1);

      const dbBookings = await prisma.booking.findMany({
        where: { eventId: event.id, status: 'CONFIRMED' },
      });
      expect(dbBookings).toHaveLength(2);
      const totalBookedTickets = dbBookings.reduce((sum, b) => sum + b.tickets, 0);
      expect(totalBookedTickets).toBe(4);
    });
  });

  describe('GET /api/bookings/me & POST /api/bookings/:id/cancel', () => {
    it('returns only the authenticated user bookings', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'BK-ME',
          name: 'Private Screening',
          description: 'Indie film',
          venue: 'Cinema 1',
          category: 'Arts',
          eventDate: futureDate(3),
          ticketPrice: '15.00',
          totalSeats: 20,
          availableSeats: 20,
        },
      });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${otherUserToken}`)
        .send({ tickets: 1 });

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.bookings).toHaveLength(1);
      expect(res.body.data.bookings[0].userId).toBe(userId);
      expect(res.body.data.bookings[0].tickets).toBe(2);
    });

    it('cancels an eligible booking, restores seats, and rejects double cancellation', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'CAN-001',
          name: 'Cancellable Event',
          description: 'Upcoming',
          venue: 'Arena',
          category: 'Sports',
          eventDate: futureDate(5),
          ticketPrice: '40.00',
          totalSeats: 30,
          availableSeats: 30,
        },
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.data.id;

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.data.status).toBe('CANCELLED');

      const afterFirstCancel = await prisma.event.findUnique({ where: { id: event.id } });
      expect(afterFirstCancel?.availableSeats).toBe(30);

      // Second cancellation must fail without restoring seats twice
      const secondCancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect([400, 409]).toContain(secondCancelRes.status);
      const afterSecondCancel = await prisma.event.findUnique({ where: { id: event.id } });
      expect(afterSecondCancel?.availableSeats).toBe(30);
    });

    it('prevents restoring seats twice when concurrent cancellation requests arrive simultaneously', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'CAN-CONC',
          name: 'Concurrent Cancel Event',
          description: 'Upcoming',
          venue: 'Arena',
          category: 'Sports',
          eventDate: futureDate(5),
          ticketPrice: '40.00',
          totalSeats: 30,
          availableSeats: 30,
        },
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });
      const bookingId = bookRes.body.data.id;

      const [c1, c2] = await Promise.all([
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${userToken}`),
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${userToken}`),
      ]);

      const statuses = [c1.status, c2.status].sort();
      expect(statuses).toEqual([200, 409]);

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.availableSeats).toBe(30);
    });

    it('forbids another user from cancelling someone else booking', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'CAN-OWN',
          name: 'Owner Only Event',
          description: 'Upcoming',
          venue: 'Arena',
          category: 'Music',
          eventDate: futureDate(5),
          ticketPrice: '40.00',
          totalSeats: 30,
          availableSeats: 30,
        },
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });
      const bookingId = bookRes.body.data.id;

      const otherCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${otherUserToken}`);

      expect(otherCancel.status).toBe(403);
      const dbEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(dbEvent?.availableSeats).toBe(28);
    });

    it('rejects cancellation after the event has started', async () => {
      const pastEvent = await prisma.event.create({
        data: {
          eventCode: 'CAN-PAST',
          name: 'Already Started',
          description: 'Started',
          venue: 'Arena',
          category: 'Music',
          eventDate: new Date(Date.now() - 60 * 1000),
          ticketPrice: '40.00',
          totalSeats: 30,
          availableSeats: 28,
        },
      });

      const booking = await prisma.booking.create({
        data: {
          userId,
          eventId: pastEvent.id,
          tickets: 2,
          ticketPriceAtBooking: '40.00',
          totalPrice: '80.00',
          status: 'CONFIRMED',
        },
      });

      const cancelRes = await request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(400);
      const dbEvent = await prisma.event.findUnique({ where: { id: pastEvent.id } });
      expect(dbEvent?.availableSeats).toBe(28);
    });
  });
});
