import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { AppRoutes } from '../App';
import { EventCard } from '../components/EventCard';
import { authService } from '../services/authService';
import { eventService } from '../services/eventService';
import { bookingService, adminService } from '../services/bookingService';
import { EventItem, BookingItem } from '../types';

vi.mock('../services/authService', () => ({
  authService: {
    register: vi.fn(),
    login: vi.fn(),
  },
}));

vi.mock('../services/eventService', () => ({
  eventService: {
    getUpcomingEvents: vi.fn(),
    searchEvents: vi.fn(),
    getEventById: vi.fn(),
    createEvent: vi.fn(),
    updateEvent: vi.fn(),
    deleteEvent: vi.fn(),
    addSeats: vi.fn(),
  },
}));

vi.mock('../services/bookingService', () => ({
  bookingService: {
    bookTickets: vi.fn(),
    getMyBookings: vi.fn(),
    cancelBooking: vi.fn(),
  },
  adminService: {
    getStats: vi.fn(),
    listAllEvents: vi.fn(),
  },
}));

function renderWithRoute(initialRoute: string) {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </AuthProvider>
    </MemoryRouter>
  );
}

const futureIso = new Date(Date.now() + 7 * 86400000).toISOString();
const pastIso = new Date(Date.now() - 2 * 86400000).toISOString();

const sampleEvent: EventItem = {
  id: 10,
  eventCode: 'TECH-10',
  name: 'Cloud Architecture Summit',
  description: 'Deep dive into distributed systems.',
  venue: 'Metro Convention Center',
  category: 'Technology',
  eventDate: futureIso,
  ticketPrice: '1200.00',
  totalSeats: 100,
  availableSeats: 25,
};

function makeValidJwt(payload: object): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = btoa(
    JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + 3600 })
  );
  return `${header}.${body}.signature`;
}

describe('EventPulse Frontend Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  describe('Registration & Login Forms', () => {
    it('validates password mismatch and submits valid registration', async () => {
      const user = userEvent.setup();
      vi.mocked(authService.register).mockResolvedValue({
        token: makeValidJwt({ userId: 1, email: 'alex@test.com', role: 'USER' }),
        user: { id: 1, name: 'Alex Rivera', email: 'alex@test.com', role: 'USER' },
      });
      vi.mocked(eventService.getUpcomingEvents).mockResolvedValue({
        events: [sampleEvent],
        pagination: { page: 1, limit: 9, total: 1, totalPages: 1 },
      });

      renderWithRoute('/register');

      await user.type(screen.getByLabelText(/full name/i), 'Alex Rivera');
      await user.type(screen.getByLabelText(/email address/i), 'alex@test.com');
      await user.type(screen.getByLabelText(/^password$/i, { selector: 'input' }), 'StrongPass1!');
      await user.type(screen.getByLabelText(/confirm password/i, { selector: 'input' }), 'Mismatch1!');
      await user.click(screen.getByRole('button', { name: /create account/i }));

      expect(await screen.findByRole('alert')).toHaveTextContent(/passwords do not match/i);
      expect(authService.register).not.toHaveBeenCalled();

      await user.clear(screen.getByLabelText(/confirm password/i, { selector: 'input' }));
      await user.type(screen.getByLabelText(/confirm password/i, { selector: 'input' }), 'StrongPass1!');
      await user.click(screen.getByRole('button', { name: /create account/i }));

      await waitFor(() => {
        expect(authService.register).toHaveBeenCalledWith({
          name: 'Alex Rivera',
          email: 'alex@test.com',
          password: 'StrongPass1!',
        });
      });
    });

    it('renders login validation and handles authentication error', async () => {
      const user = userEvent.setup();
      vi.mocked(authService.login).mockRejectedValue(new Error('Invalid email or password'));

      renderWithRoute('/login');

      await user.type(screen.getByLabelText(/email address/i), 'bad@test.com');
      await user.type(screen.getByLabelText(/^password$/i, { selector: 'input' }), 'Wrong123!');
      await user.click(screen.getByRole('button', { name: /sign in/i }));

      expect(await screen.findByRole('alert')).toHaveTextContent(/invalid email or password/i);
    });
  });

  describe('Event Listing, Search, Filters & Card States', () => {
    it('loads upcoming events and queries search endpoint when filters change', async () => {
      const user = userEvent.setup();
      vi.mocked(eventService.getUpcomingEvents).mockResolvedValue({
        events: [sampleEvent],
        pagination: { page: 1, limit: 9, total: 1, totalPages: 1 },
      });
      vi.mocked(eventService.searchEvents).mockResolvedValue({
        events: [sampleEvent],
        pagination: { page: 1, limit: 9, total: 1, totalPages: 1 },
      });

      renderWithRoute('/events');

      expect(await screen.findByText('Cloud Architecture Summit')).toBeInTheDocument();

      await user.type(screen.getByLabelText(/event name \/ keyword/i), 'Cloud');

      await waitFor(() => {
        expect(eventService.searchEvents).toHaveBeenCalledWith(
          expect.objectContaining({ q: 'Cloud' })
        );
      });
    });

    it('disables Book button for sold-out and past events', () => {
      const soldOutEvent: EventItem = { ...sampleEvent, id: 11, availableSeats: 0 };
      const pastEvent: EventItem = { ...sampleEvent, id: 12, eventDate: pastIso };

      render(
        <MemoryRouter>
          <EventCard event={sampleEvent} />
          <EventCard event={soldOutEvent} />
          <EventCard event={pastEvent} />
        </MemoryRouter>
      );

      expect(screen.getByRole('link', { name: /book tickets/i })).toHaveAttribute(
        'href',
        '/events/10'
      );
      expect(screen.getAllByText(/₹1,200\.00/i).length).toBeGreaterThan(0);
      expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
      expect(screen.getByRole('button', { name: /event started/i })).toBeDisabled();
    });
  });

  describe('Event Booking Flow & Validation', () => {
    it('calculates total price and rejects booking quantities above available seats', async () => {
      const user = userEvent.setup();
      const token = makeValidJwt({ userId: 2, email: 'buyer@test.com', role: 'USER' });
      localStorage.setItem('eventpulse_token', token);
      localStorage.setItem(
        'eventpulse_user',
        JSON.stringify({ id: 2, name: 'Buyer', email: 'buyer@test.com', role: 'USER' })
      );

      const limitedEvent: EventItem = { ...sampleEvent, availableSeats: 3, ticketPrice: '500.00' };
      vi.mocked(eventService.getEventById).mockResolvedValue(limitedEvent);
      vi.mocked(bookingService.bookTickets).mockResolvedValue({
        id: 501,
        userId: 2,
        eventId: 10,
        tickets: 2,
        ticketPriceAtBooking: '500.00',
        totalPrice: '1000.00',
        bookingDate: new Date().toISOString(),
        status: 'CONFIRMED',
        event: limitedEvent,
      });

      renderWithRoute('/events/10');

      expect(await screen.findByText('Cloud Architecture Summit')).toBeInTheDocument();
      expect(screen.getAllByText(/₹500\.00/).length).toBeGreaterThan(0);
      const qtyInput = screen.getByLabelText(/number of tickets/i);

      await user.clear(qtyInput);
      await user.type(qtyInput, '4');
      await user.click(screen.getByRole('button', { name: /confirm booking/i }));

      expect(await screen.findByRole('alert')).toHaveTextContent(/only 3 seat/i);
      expect(bookingService.bookTickets).not.toHaveBeenCalled();

      await user.clear(qtyInput);
      await user.type(qtyInput, '2');
      await user.click(screen.getByRole('button', { name: /confirm booking/i }));

      await waitFor(() => {
        expect(bookingService.bookTickets).toHaveBeenCalledWith(10, 2);
      });
      expect(await screen.findByText(/booking confirmed!/i)).toBeInTheDocument();
      expect(screen.getByText('#501')).toBeInTheDocument();
      expect(screen.getByText(/₹1,000\.00/)).toBeInTheDocument();
    });
  });

  describe('My Bookings & Cancellation Interaction', () => {
    it('displays user bookings and cancels an eligible booking through confirmation modal', async () => {
      const user = userEvent.setup();
      const token = makeValidJwt({ userId: 2, email: 'buyer@test.com', role: 'USER' });
      localStorage.setItem('eventpulse_token', token);
      localStorage.setItem(
        'eventpulse_user',
        JSON.stringify({ id: 2, name: 'Buyer', email: 'buyer@test.com', role: 'USER' })
      );

      const confirmedBooking: BookingItem = {
        id: 77,
        userId: 2,
        eventId: 10,
        tickets: 2,
        ticketPriceAtBooking: '1200.00',
        totalPrice: '2400.00',
        bookingDate: new Date().toISOString(),
        status: 'CONFIRMED',
        event: sampleEvent,
      };

      vi.mocked(bookingService.getMyBookings)
        .mockResolvedValueOnce([confirmedBooking])
        .mockResolvedValueOnce([{ ...confirmedBooking, status: 'CANCELLED' }]);
      vi.mocked(bookingService.cancelBooking).mockResolvedValue({
        ...confirmedBooking,
        status: 'CANCELLED',
      });

      renderWithRoute('/bookings');

      expect(await screen.findByText(/booking #77/i)).toBeInTheDocument();
      expect(screen.getByText(/₹2,400\.00/)).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: /cancel booking/i }));
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: /yes, cancel booking/i }));

      await waitFor(() => {
        expect(bookingService.cancelBooking).toHaveBeenCalledWith(77);
      });
      expect(await screen.findByText('CANCELLED')).toBeInTheDocument();
    });
  });

  describe('Admin Route Protection', () => {
    it('redirects non-admin users away from /admin and grants access to ADMIN users', async () => {
      const userToken = makeValidJwt({ userId: 5, email: 'u@test.com', role: 'USER' });
      localStorage.setItem('eventpulse_token', userToken);
      localStorage.setItem(
        'eventpulse_user',
        JSON.stringify({ id: 5, name: 'Regular', email: 'u@test.com', role: 'USER' })
      );
      vi.mocked(eventService.getUpcomingEvents).mockResolvedValue({
        events: [],
        pagination: { page: 1, limit: 9, total: 0, totalPages: 1 },
      });

      const { unmount } = renderWithRoute('/admin');
      expect(await screen.findByText(/explore upcoming events/i)).toBeInTheDocument();
      unmount();

      const adminToken = makeValidJwt({ userId: 1, email: 'admin@test.com', role: 'ADMIN' });
      localStorage.setItem('eventpulse_token', adminToken);
      localStorage.setItem(
        'eventpulse_user',
        JSON.stringify({ id: 1, name: 'Admin', email: 'admin@test.com', role: 'ADMIN' })
      );
      vi.mocked(adminService.getStats).mockResolvedValue({
        totalEvents: 3,
        upcomingEvents: 2,
        totalBookings: 5,
        confirmedBookings: 4,
        cancelledBookings: 1,
        totalSeatsCapacity: 300,
        totalAvailableSeats: 250,
      });
      vi.mocked(adminService.listAllEvents).mockResolvedValue({
        events: [sampleEvent],
        pagination: { page: 1, limit: 100, total: 1, totalPages: 1 },
      });

      renderWithRoute('/admin');
      expect(await screen.findByRole('heading', { name: /admin console/i })).toBeInTheDocument();
    });
  });
});
