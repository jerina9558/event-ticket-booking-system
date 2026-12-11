import { z } from 'zod';

export const bookTicketsSchema = z.object({
  tickets: z
    .number({
      required_error: 'Ticket quantity is required',
      invalid_type_error: 'Ticket quantity must be a whole number',
    })
    .int('Ticket quantity must be a whole number')
    .min(1, 'At least 1 ticket must be booked'),
});

export const addSeatsSchema = z.object({
  seats: z
    .number({
      required_error: 'Seat count is required',
      invalid_type_error: 'Seat count must be a whole number',
    })
    .int('Seat count must be a whole number')
    .min(1, 'Must add at least 1 seat'),
});

export const idParamSchema = z.object({
  id: z.coerce
    .number({ invalid_type_error: 'ID must be a valid positive integer' })
    .int('ID must be a whole number')
    .positive('ID must be a positive integer'),
});
