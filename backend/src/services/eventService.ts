import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/errors';

export interface CreateEventInput {
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: string;
  eventDate: string;
  ticketPrice: number;
  totalSeats: number;
  imageUrl?: string;
}

export type UpdateEventInput = Partial<CreateEventInput>;

export interface ListEventsQuery {
  page: number;
  limit: number;
  sortBy: 'eventDate' | 'ticketPrice' | 'name' | 'availableSeats';
  sortOrder: 'asc' | 'desc';
  includePast?: boolean;
}

export interface SearchEventsQuery extends ListEventsQuery {
  q?: string;
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
}

export const eventService = {
  async createEvent(input: CreateEventInput) {
    const code = input.eventCode.trim();
    const existing = await prisma.event.findUnique({
      where: { eventCode: code },
    });

    if (existing) {
      throw new ConflictError(`An event with code "${code}" already exists`);
    }

    return prisma.event.create({
      data: {
        eventCode: code,
        name: input.name.trim(),
        description: input.description.trim(),
        venue: input.venue.trim(),
        category: input.category.trim(),
        eventDate: new Date(input.eventDate),
        ticketPrice: new Prisma.Decimal(input.ticketPrice.toFixed(2)),
        totalSeats: input.totalSeats,
        availableSeats: input.totalSeats,
        imageUrl: input.imageUrl ?? null,
      },
    });
  },

  async updateEvent(id: number, input: UpdateEventInput) {
    const existing = await prisma.event.findFirst({
      where: { id, deletedAt: null },
    });

    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    if (input.eventCode !== undefined) {
      const nextCode = input.eventCode.trim();
      if (nextCode !== existing.eventCode) {
        const conflict = await prisma.event.findUnique({
          where: { eventCode: nextCode },
        });
        if (conflict) {
          throw new ConflictError(`An event with code "${nextCode}" already exists`);
        }
      }
    }

    let nextAvailableSeats = existing.availableSeats;
    if (input.totalSeats !== undefined) {
      const bookedSeats = existing.totalSeats - existing.availableSeats;
      if (input.totalSeats < bookedSeats) {
        throw new BadRequestError(
          `Total seats cannot be reduced below already booked seats (${bookedSeats})`
        );
      }
      nextAvailableSeats = input.totalSeats - bookedSeats;
    }

    return prisma.event.update({
      where: { id },
      data: {
        ...(input.eventCode !== undefined ? { eventCode: input.eventCode.trim() } : {}),
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.description !== undefined ? { description: input.description.trim() } : {}),
        ...(input.venue !== undefined ? { venue: input.venue.trim() } : {}),
        ...(input.category !== undefined ? { category: input.category.trim() } : {}),
        ...(input.eventDate !== undefined ? { eventDate: new Date(input.eventDate) } : {}),
        ...(input.ticketPrice !== undefined
          ? { ticketPrice: new Prisma.Decimal(input.ticketPrice.toFixed(2)) }
          : {}),
        ...(input.totalSeats !== undefined
          ? { totalSeats: input.totalSeats, availableSeats: nextAvailableSeats }
          : {}),
        ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl ?? null } : {}),
      },
    });
  },

  async deleteEvent(id: number) {
    const existing = await prisma.event.findFirst({
      where: { id, deletedAt: null },
    });

    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    const bookingCount = await prisma.booking.count({
      where: { eventId: id },
    });

    if (bookingCount > 0) {
      // Soft-delete so historical bookings retain full event details without FK corruption
      await prisma.event.update({
        where: { id },
        data: { deletedAt: new Date() },
      });
      return { id, archived: true };
    }

    await prisma.event.delete({
      where: { id },
    });
    return { id, archived: false };
  },

  async getUpcomingEvents(query: ListEventsQuery) {
    const now = new Date();
    const where: Prisma.EventWhereInput = {
      deletedAt: null,
      ...(query.includePast ? {} : { eventDate: { gt: now } }),
    };

    const skip = (query.page - 1) * query.limit;

    const [events, total] = await Promise.all([
      prisma.event.findMany({
        where,
        orderBy: { [query.sortBy]: query.sortOrder },
        skip,
        take: query.limit,
      }),
      prisma.event.count({ where }),
    ]);

    return {
      events,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  async searchEvents(query: SearchEventsQuery) {
    const now = new Date();
    const dateFilter: Prisma.DateTimeFilter = query.includePast ? {} : { gt: now };

    if (query.startDate) {
      dateFilter.gte = new Date(query.startDate);
    }
    if (query.endDate) {
      dateFilter.lte = new Date(query.endDate);
    }

    const priceFilter: Prisma.DecimalFilter = {};
    if (query.minPrice !== undefined) {
      priceFilter.gte = new Prisma.Decimal(query.minPrice.toFixed(2));
    }
    if (query.maxPrice !== undefined) {
      priceFilter.lte = new Prisma.Decimal(query.maxPrice.toFixed(2));
    }

    const andConditions: Prisma.EventWhereInput[] = [
      { deletedAt: null },
      { eventDate: dateFilter },
    ];

    if (query.q) {
      andConditions.push({
        OR: [
          { name: { contains: query.q } },
          { venue: { contains: query.q } },
          { category: { contains: query.q } },
          { eventCode: { contains: query.q } },
        ],
      });
    }

    if (query.name) {
      andConditions.push({ name: { contains: query.name } });
    }
    if (query.venue) {
      andConditions.push({ venue: { contains: query.venue } });
    }
    if (query.category) {
      andConditions.push({ category: { equals: query.category } });
    }
    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      andConditions.push({ ticketPrice: priceFilter });
    }

    const where: Prisma.EventWhereInput = { AND: andConditions };
    const skip = (query.page - 1) * query.limit;

    const [events, total] = await Promise.all([
      prisma.event.findMany({
        where,
        orderBy: { [query.sortBy]: query.sortOrder },
        skip,
        take: query.limit,
      }),
      prisma.event.count({ where }),
    ]);

    return {
      events,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  async getEventById(id: number) {
    const event = await prisma.event.findFirst({
      where: { id, deletedAt: null },
    });

    if (!event) {
      throw new NotFoundError('Event not found');
    }

    return event;
  },

  async addSeats(id: number, seats: number) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.event.findFirst({
        where: { id, deletedAt: null },
      });

      if (!existing) {
        throw new NotFoundError('Event not found');
      }

      return tx.event.update({
        where: { id },
        data: {
          totalSeats: { increment: seats },
          availableSeats: { increment: seats },
        },
      });
    });
  },
};
