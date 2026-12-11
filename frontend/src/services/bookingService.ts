import { api } from './api';
import { AdminStats, ApiSuccessResponse, BookingItem, PaginatedEventsResponse } from '../types';

export const bookingService = {
  async bookTickets(eventId: number, tickets: number): Promise<BookingItem> {
    const res = await api.post<ApiSuccessResponse<BookingItem>>(`/events/${eventId}/book`, {
      tickets,
    });
    return res.data.data;
  },

  async getMyBookings(): Promise<BookingItem[]> {
    const res = await api.get<ApiSuccessResponse<{ bookings: BookingItem[] }>>('/bookings/me');
    return res.data.data.bookings;
  },

  async cancelBooking(bookingId: number): Promise<BookingItem> {
    const res = await api.post<ApiSuccessResponse<BookingItem>>(`/bookings/${bookingId}/cancel`);
    return res.data.data;
  },
};

export const adminService = {
  async getStats(): Promise<AdminStats> {
    const res = await api.get<ApiSuccessResponse<AdminStats>>('/admin/stats');
    return res.data.data;
  },

  async listAllEvents(): Promise<PaginatedEventsResponse> {
    const res = await api.get<ApiSuccessResponse<PaginatedEventsResponse>>('/admin/events', {
      params: { limit: 100, sortBy: 'eventDate', sortOrder: 'asc' },
    });
    return res.data.data;
  },
};
