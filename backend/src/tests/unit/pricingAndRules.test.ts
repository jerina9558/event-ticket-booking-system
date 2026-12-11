import { describe, it, expect } from 'vitest';
import {
  calculateBookingTotal,
  assertEventNotStarted,
  assertBookingCancellable,
} from '../../utils/bookingRules';
import { bookTicketsSchema, addSeatsSchema } from '../../validators/bookingValidator';
import { registerSchema } from '../../validators/authValidator';
import { createEventSchema } from '../../validators/eventValidator';

describe('Domain Business Rules & Validators (Unit Tests)', () => {
  describe('Monetary decimal calculation', () => {
    it('calculates exact total price without floating-point rounding drift', () => {
      expect(calculateBookingTotal('199.99', 3).toFixed(2)).toBe('599.97');
      expect(calculateBookingTotal('0.10', 3).toFixed(2)).toBe('0.30');
      expect(calculateBookingTotal('333.33', 3).toFixed(2)).toBe('999.99');
    });
  });

  describe('Event start-time & cancellation eligibility rules', () => {
    it('throws BadRequestError if event has already started or starts now', () => {
      const now = new Date('2026-12-15T18:00:00.000Z');
      const past = new Date('2026-12-15T17:59:59.000Z');
      const exactNow = new Date('2026-12-15T18:00:00.000Z');
      const future = new Date('2026-12-15T18:00:01.000Z');

      expect(() => assertEventNotStarted(past, now)).toThrow(/started/i);
      expect(() => assertEventNotStarted(exactNow, now)).toThrow(/started/i);
      expect(() => assertEventNotStarted(future, now)).not.toThrow();
    });

    it('rejects cancellation by non-owner, double cancellation, and past-event cancellation', () => {
      const future = new Date(Date.now() + 3600_000);
      const past = new Date(Date.now() - 3600_000);

      expect(() =>
        assertBookingCancellable({
          bookingUserId: 1,
          requesterUserId: 2,
          status: 'CONFIRMED',
          eventDate: future,
        })
      ).toThrow(/permission|owner/i);

      expect(() =>
        assertBookingCancellable({
          bookingUserId: 1,
          requesterUserId: 1,
          status: 'CANCELLED',
          eventDate: future,
        })
      ).toThrow(/already cancelled/i);

      expect(() =>
        assertBookingCancellable({
          bookingUserId: 1,
          requesterUserId: 1,
          status: 'CONFIRMED',
          eventDate: past,
        })
      ).toThrow(/started/i);

      expect(() =>
        assertBookingCancellable({
          bookingUserId: 1,
          requesterUserId: 1,
          status: 'CONFIRMED',
          eventDate: future,
        })
      ).not.toThrow();
    });
  });

  describe('Zod Request Validators', () => {
    it('validates ticket quantity strictly as positive integer >= 1', () => {
      expect(bookTicketsSchema.safeParse({ tickets: 1 }).success).toBe(true);
      expect(bookTicketsSchema.safeParse({ tickets: 5 }).success).toBe(true);
      expect(bookTicketsSchema.safeParse({ tickets: 0 }).success).toBe(false);
      expect(bookTicketsSchema.safeParse({ tickets: -1 }).success).toBe(false);
      expect(bookTicketsSchema.safeParse({ tickets: 1.5 }).success).toBe(false);
      expect(bookTicketsSchema.safeParse({}).success).toBe(false);
    });

    it('validates add-seats quantity strictly as positive integer >= 1', () => {
      expect(addSeatsSchema.safeParse({ seats: 50 }).success).toBe(true);
      expect(addSeatsSchema.safeParse({ seats: 0 }).success).toBe(false);
      expect(addSeatsSchema.safeParse({ seats: -5 }).success).toBe(false);
      expect(addSeatsSchema.safeParse({ seats: 2.2 }).success).toBe(false);
    });

    it('validates registration email and strong password rules', () => {
      expect(
        registerSchema.safeParse({
          name: 'Jane Doe',
          email: 'jane@example.com',
          password: 'Password123!',
        }).success
      ).toBe(true);
      expect(
        registerSchema.safeParse({
          name: 'Jane',
          email: 'bad-email',
          password: 'Password123!',
        }).success
      ).toBe(false);
      expect(
        registerSchema.safeParse({
          name: 'Jane',
          email: 'jane@example.com',
          password: 'short',
        }).success
      ).toBe(false);
    });

    it('validates event creation schema', () => {
      expect(
        createEventSchema.safeParse({
          eventCode: 'EVT-101',
          name: 'Music Fest',
          description: 'Outdoor live music festival',
          venue: 'Central Park',
          category: 'Music',
          eventDate: new Date(Date.now() + 86400000).toISOString(),
          ticketPrice: 49.99,
          totalSeats: 100,
        }).success
      ).toBe(true);

      expect(
        createEventSchema.safeParse({
          eventCode: 'EVT-101',
          name: 'Music Fest',
          description: 'Outdoor live music festival',
          venue: 'Central Park',
          category: 'Music',
          eventDate: new Date(Date.now() + 86400000).toISOString(),
          ticketPrice: -5,
          totalSeats: 0,
        }).success
      ).toBe(false);
    });
  });
});
