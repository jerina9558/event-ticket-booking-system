import { api } from './api';
import { ApiSuccessResponse, EventItem, PaginatedEventsResponse } from '../types';

export interface EventSearchParams {
  page?: number;
  limit?: number;
  sortBy?: 'eventDate' | 'ticketPrice' | 'name' | 'availableSeats';
  sortOrder?: 'asc' | 'desc';
  q?: string;
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: string | number;
  maxPrice?: string | number;
}

export interface EventPayload {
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

export const eventService = {
  async getUpcomingEvents(params: EventSearchParams = {}): Promise<PaginatedEventsResponse> {
    const res = await api.get<ApiSuccessResponse<PaginatedEventsResponse>>('/events', { params });
    return res.data.data;
  },

  async searchEvents(params: EventSearchParams): Promise<PaginatedEventsResponse> {
    const cleaned = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const res = await api.get<ApiSuccessResponse<PaginatedEventsResponse>>('/events/search', {
      params: cleaned,
    });
    return res.data.data;
  },

  async getEventById(id: number | string): Promise<EventItem> {
    const res = await api.get<ApiSuccessResponse<EventItem>>(`/events/${id}`);
    return res.data.data;
  },

  async createEvent(payload: EventPayload): Promise<EventItem> {
    const res = await api.post<ApiSuccessResponse<EventItem>>('/events', payload);
    return res.data.data;
  },

  async updateEvent(id: number, payload: Partial<EventPayload>): Promise<EventItem> {
    const res = await api.put<ApiSuccessResponse<EventItem>>(`/events/${id}`, payload);
    return res.data.data;
  },

  async deleteEvent(id: number): Promise<void> {
    await api.delete(`/events/${id}`);
  },

  async addSeats(id: number, seats: number): Promise<EventItem> {
    const res = await api.post<ApiSuccessResponse<EventItem>>(`/events/${id}/add-seats`, { seats });
    return res.data.data;
  },
};
