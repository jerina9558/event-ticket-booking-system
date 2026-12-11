export type UserRole = 'USER' | 'ADMIN';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  createdAt?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface EventItem {
  id: number;
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: string;
  eventDate: string;
  ticketPrice: string | number;
  totalSeats: number;
  availableSeats: number;
  imageUrl?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedEventsResponse {
  events: EventItem[];
  pagination: PaginationMeta;
}

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface BookingItem {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  ticketPriceAtBooking: string | number;
  totalPrice: string | number;
  bookingDate: string;
  status: BookingStatus;
  event: EventItem;
}

export interface AdminStats {
  totalEvents: number;
  upcomingEvents: number;
  totalBookings: number;
  confirmedBookings: number;
  cancelledBookings: number;
  totalSeatsCapacity: number;
  totalAvailableSeats: number;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  message?: string;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Array<{ path: string; message: string }>;
  };
}
