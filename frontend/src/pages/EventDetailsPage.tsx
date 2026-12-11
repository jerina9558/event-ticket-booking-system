import { FormEvent, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Ticket,
  Users,
  Minus,
  Plus,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';
import { eventService } from '../services/eventService';
import { bookingService } from '../services/bookingService';
import { EventItem } from '../types';
import { formatCurrency, formatDateTime, getEventImageUrl, isEventPast } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractApiErrorMessage } from '../services/api';

export function EventDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tickets, setTickets] = useState<number>(1);
  const [bookingError, setBookingError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    eventService
      .getEventById(id)
      .then((data) => {
        setEvent(data);
        setError('');
      })
      .catch((err) => {
        setError(extractApiErrorMessage(err, 'Event not found'));
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-80 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900">Event Unavailable</h1>
        <p className="mt-2 text-sm text-slate-600">{error || 'This event could not be found.'}</p>
        <Link
          to="/events"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Events
        </Link>
      </div>
    );
  }

  const soldOut = event.availableSeats <= 0;
  const started = isEventPast(event.eventDate);
  const bookingDisabled = soldOut || started;
  const unitPrice = Number(event.ticketPrice);
  const estimatedTotal = Number.isInteger(tickets) && tickets > 0 ? unitPrice * tickets : 0;

  const handleBook = async (e: FormEvent) => {
    e.preventDefault();
    setBookingError('');

    if (!isAuthenticated) {
      navigate('/login', { state: { from: location.pathname } });
      return;
    }

    if (!Number.isInteger(tickets) || tickets < 1) {
      setBookingError('Please select a whole number of at least 1 ticket.');
      return;
    }

    if (tickets > event.availableSeats) {
      setBookingError(`Only ${event.availableSeats} seat(s) are currently available.`);
      return;
    }

    setSubmitting(true);
    try {
      const booking = await bookingService.bookTickets(event.id, tickets);
      showToast('Tickets booked successfully!', 'success');
      navigate('/booking-confirmation', { state: { booking } });
    } catch (err) {
      setBookingError(extractApiErrorMessage(err, 'Unable to complete booking.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/events"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to all events
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="relative h-72 sm:h-96">
              <img
                src={getEventImageUrl(event)}
                alt={event.name}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/70 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 text-white">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-indigo-600 px-3 py-1 text-xs font-semibold">
                    {event.category}
                  </span>
                  <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-medium backdrop-blur-sm">
                    {event.eventCode}
                  </span>
                </div>
                <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">
                  {event.name}
                </h1>
              </div>
            </div>

            <div className="p-6 sm:p-8">
              <h2 className="font-display text-lg font-bold text-slate-900">About This Event</h2>
              <p className="mt-3 whitespace-pre-line leading-relaxed text-slate-600">
                {event.description}
              </p>

              <div className="mt-8 grid grid-cols-1 gap-4 border-t border-slate-100 pt-6 sm:grid-cols-3">
                <div className="flex items-start gap-3">
                  <Calendar className="mt-0.5 h-5 w-5 text-indigo-600" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Date &amp; Time
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-slate-900">
                      {formatDateTime(event.eventDate)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-5 w-5 text-indigo-600" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Venue
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-slate-900">{event.venue}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Users className="mt-0.5 h-5 w-5 text-indigo-600" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Availability
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-slate-900">
                      {event.availableSeats} of {event.totalSeats} seats left
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Booking Panel */}
        <div className="lg:col-span-1">
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-baseline justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Ticket Price (INR)
                </p>
                <p className="mt-1 font-display text-3xl font-extrabold text-slate-900">
                  {formatCurrency(event.ticketPrice)}
                </p>
              </div>
              <span className="text-xs font-medium text-slate-500">per ticket</span>
            </div>

            {bookingError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{bookingError}</span>
              </div>
            )}

            <form onSubmit={handleBook} noValidate className="mt-5 space-y-5">
              <div>
                <label
                  htmlFor="ticket-quantity"
                  className="block text-sm font-medium text-slate-700"
                >
                  Number of Tickets
                </label>
                <div className="mt-2 flex items-center gap-3">
                  <button
                    type="button"
                    disabled={bookingDisabled || tickets <= 1}
                    onClick={() => setTickets((t) => Math.max(1, t - 1))}
                    aria-label="Decrease tickets"
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    id="ticket-quantity"
                    type="number"
                    min={1}
                    max={Math.max(1, event.availableSeats)}
                    step={1}
                    disabled={bookingDisabled}
                    value={tickets}
                    onChange={(e) => setTickets(Number(e.target.value))}
                    className="h-10 w-full rounded-xl border border-slate-300 text-center text-sm font-semibold focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={bookingDisabled || tickets >= event.availableSeats}
                    onClick={() => setTickets((t) => Math.min(event.availableSeats, t + 1))}
                    aria-label="Increase tickets"
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-2 rounded-xl bg-slate-50 p-4 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>
                    {formatCurrency(event.ticketPrice)} &times;{' '}
                    {Number.isInteger(tickets) && tickets > 0 ? tickets : 0}
                  </span>
                  <span>{formatCurrency(estimatedTotal)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-slate-900">
                  <span>Total Amount</span>
                  <span>{formatCurrency(estimatedTotal)}</span>
                </div>
              </div>

              {bookingDisabled ? (
                <button
                  type="button"
                  disabled
                  className="w-full cursor-not-allowed rounded-xl bg-slate-200 py-3 text-sm font-semibold text-slate-500"
                >
                  {started ? 'Event Has Already Started' : 'Sold Out'}
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
                >
                  <Ticket className="h-4 w-4" />
                  {submitting
                    ? 'Confirming Seats...'
                    : isAuthenticated
                      ? 'Confirm Booking'
                      : 'Sign In to Book'}
                </button>
              )}

              <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Atomic seat reservation &amp; instant confirmation
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
