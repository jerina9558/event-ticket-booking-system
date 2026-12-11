import { z } from 'zod';

const optionalImageUrl = z
  .string()
  .trim()
  .refine(
    (val) => val === '' || /^https?:\/\/.+/i.test(val),
    'Image URL must start with http:// or https://'
  )
  .optional()
  .transform((val) => (val === '' ? undefined : val));

export const createEventSchema = z.object({
  eventCode: z
    .string()
    .trim()
    .min(2, 'Event code must be at least 2 characters')
    .max(50, 'Event code must be at most 50 characters'),
  name: z
    .string()
    .trim()
    .min(2, 'Event name must be at least 2 characters')
    .max(200, 'Event name must be at most 200 characters'),
  description: z.string().trim().min(5, 'Description must be at least 5 characters'),
  venue: z
    .string()
    .trim()
    .min(2, 'Venue must be at least 2 characters')
    .max(200, 'Venue must be at most 200 characters'),
  category: z
    .string()
    .trim()
    .min(2, 'Category must be at least 2 characters')
    .max(100, 'Category must be at most 100 characters'),
  eventDate: z
    .string()
    .refine((val) => !Number.isNaN(Date.parse(val)), 'Please provide a valid event date and time'),
  ticketPrice: z
    .number({ invalid_type_error: 'Ticket price must be a number' })
    .finite()
    .nonnegative('Ticket price cannot be negative'),
  totalSeats: z
    .number({ invalid_type_error: 'Total seats must be a number' })
    .int('Total seats must be a whole number')
    .min(1, 'Total seats must be at least 1'),
  imageUrl: optionalImageUrl,
});

export const updateEventSchema = createEventSchema.partial().refine(
  (obj) => Object.keys(obj).length > 0,
  { message: 'At least one field must be provided for update' }
);

export const eventListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
  sortBy: z.enum(['eventDate', 'ticketPrice', 'name', 'availableSeats']).default('eventDate'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
  includePast: z.coerce.boolean().optional().default(false),
});

export const eventSearchQuerySchema = eventListQuerySchema.extend({
  q: z.string().trim().optional(),
  name: z.string().trim().optional(),
  venue: z.string().trim().optional(),
  category: z.string().trim().optional(),
  startDate: z
    .string()
    .refine((val) => !val || !Number.isNaN(Date.parse(val)), 'Invalid startDate')
    .optional(),
  endDate: z
    .string()
    .refine((val) => !val || !Number.isNaN(Date.parse(val)), 'Invalid endDate')
    .optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
});
