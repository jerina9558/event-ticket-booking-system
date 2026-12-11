import Decimal from 'decimal.js';
import { BookingStatus } from '@prisma/client';
import { BadRequestError, ConflictError, ForbiddenError } from './errors';

export function calculateBookingTotal(
  ticketPrice: Decimal.Value,
  tickets: number
): Decimal {
  return new Decimal(ticketPrice.toString()).mul(tickets).toDecimalPlaces(2);
}

export function assertEventNotStarted(eventDate: Date, now: Date = new Date()): void {
  if (eventDate.getTime() <= now.getTime()) {
    throw new BadRequestError('Event has already started and cannot be booked or cancelled');
  }
}

export function assertBookingCancellable(params: {
  bookingUserId: number;
  requesterUserId: number;
  status: BookingStatus | 'CONFIRMED' | 'CANCELLED';
  eventDate: Date;
  now?: Date;
}): void {
  const { bookingUserId, requesterUserId, status, eventDate, now = new Date() } = params;

  if (bookingUserId !== requesterUserId) {
    throw new ForbiddenError('You do not have permission to cancel this booking');
  }

  if (status === 'CANCELLED') {
    throw new ConflictError('Booking is already cancelled');
  }

  if (eventDate.getTime() <= now.getTime()) {
    throw new BadRequestError('Cannot cancel booking after the event has already started');
  }
}
