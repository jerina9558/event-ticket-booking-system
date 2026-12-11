import { BookingStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import {
  assertBookingCancellable,
  assertEventNotStarted,
  calculateBookingTotal,
} from '../utils/bookingRules';
import { ConflictError, NotFoundError } from '../utils/errors';

interface LockedEventRow {
  id: number;
  eventDate: Date;
  ticketPrice: Prisma.Decimal;
  availableSeats: number;
  deletedAt: Date | null;
}

interface LockedBookingRow {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  status: BookingStatus;
}

export const bookingService = {
  async bookTickets(userId: number, eventId: number, tickets: number) {
    return prisma.$transaction(async (tx) => {
      // Acquire row-level exclusive lock so concurrent booking requests serialize on this event
      const rows = await tx.$queryRaw<LockedEventRow[]>`
        SELECT id, eventDate, ticketPrice, availableSeats, deletedAt
        FROM events
        WHERE id = ${eventId}
        FOR UPDATE
      `;

      const event = rows[0];
      if (!event || event.deletedAt !== null) {
        throw new NotFoundError('Event not found');
      }

      assertEventNotStarted(new Date(event.eventDate));

      if (event.availableSeats === 0) {
        throw new ConflictError('This event is sold out');
      }

      if (tickets > event.availableSeats) {
        throw new ConflictError(
          `Only ${event.availableSeats} seat(s) available for this event`
        );
      }

      const unitPrice = new Prisma.Decimal(event.ticketPrice.toString()).toDecimalPlaces(2);
      const totalPrice = new Prisma.Decimal(
        calculateBookingTotal(unitPrice.toString(), tickets).toFixed(2)
      );

      const updatedCount = await tx.$executeRaw`
        UPDATE events
        SET availableSeats = availableSeats - ${tickets}, updatedAt = NOW()
        WHERE id = ${eventId} AND availableSeats >= ${tickets} AND deletedAt IS NULL
      `;

      if (updatedCount !== 1) {
        throw new ConflictError('Insufficient seats available for this booking');
      }

      const booking = await tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          ticketPriceAtBooking: unitPrice,
          totalPrice,
          status: BookingStatus.CONFIRMED,
        },
        include: {
          event: true,
        },
      });

      return booking;
    });
  },

  async getUserBookings(userId: number) {
    const bookings = await prisma.booking.findMany({
      where: { userId },
      include: {
        event: true,
      },
      orderBy: {
        bookingDate: 'desc',
      },
    });

    return { bookings };
  },

  async cancelBooking(userId: number, bookingId: number) {
    return prisma.$transaction(async (tx) => {
      const bookingRows = await tx.$queryRaw<LockedBookingRow[]>`
        SELECT id, userId, eventId, tickets, status
        FROM bookings
        WHERE id = ${bookingId}
        FOR UPDATE
      `;

      const booking = bookingRows[0];
      if (!booking) {
        throw new NotFoundError('Booking not found');
      }

      const event = await tx.event.findUnique({
        where: { id: booking.eventId },
      });

      if (!event) {
        throw new NotFoundError('Associated event not found');
      }

      assertBookingCancellable({
        bookingUserId: booking.userId,
        requesterUserId: userId,
        status: booking.status,
        eventDate: event.eventDate,
      });

      await tx.event.update({
        where: { id: booking.eventId },
        data: {
          availableSeats: { increment: booking.tickets },
        },
      });

      return tx.booking.update({
        where: { id: bookingId },
        data: {
          status: BookingStatus.CANCELLED,
        },
        include: {
          event: true,
        },
      });
    });
  },
};
