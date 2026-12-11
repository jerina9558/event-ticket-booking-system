import { BookingStatus } from '@prisma/client';
import { prisma } from '../config/prisma';

export const adminService = {
  async getDashboardStats() {
    const now = new Date();

    const [
      totalEvents,
      upcomingEvents,
      totalBookings,
      confirmedBookings,
      cancelledBookings,
      seatAggregates,
    ] = await Promise.all([
      prisma.event.count({ where: { deletedAt: null } }),
      prisma.event.count({ where: { deletedAt: null, eventDate: { gt: now } } }),
      prisma.booking.count(),
      prisma.booking.count({ where: { status: BookingStatus.CONFIRMED } }),
      prisma.booking.count({ where: { status: BookingStatus.CANCELLED } }),
      prisma.event.aggregate({
        where: { deletedAt: null },
        _sum: {
          totalSeats: true,
          availableSeats: true,
        },
      }),
    ]);

    return {
      totalEvents,
      upcomingEvents,
      totalBookings,
      confirmedBookings,
      cancelledBookings,
      totalSeatsCapacity: seatAggregates._sum.totalSeats ?? 0,
      totalAvailableSeats: seatAggregates._sum.availableSeats ?? 0,
    };
  },
};
