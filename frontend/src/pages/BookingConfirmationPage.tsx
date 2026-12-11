import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, Calendar, MapPin, Ticket, ArrowRight } from 'lucide-react';
import { BookingItem } from '../types';
import { formatCurrency, formatDateTime } from '../utils/format';

export function BookingConfirmationPage() {
  const location = useLocation();
  const booking = (location.state as { booking?: BookingItem } | null)?.booking;

  if (!booking) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900">Booking Summary</h1>
        <p className="mt-2 text-sm text-slate-600">
          View all your confirmed and past reservations in My Bookings.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to="/bookings"
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white"
          >
            Go to My Bookings
          </Link>
          <Link
            to="/events"
            className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700"
          >
            Browse Events
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <span className="mt-4 inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            {booking.status}
          </span>
          <h1 className="mt-3 font-display text-3xl font-extrabold text-slate-900">
            Booking Confirmed!
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Your seats have been reserved. Keep your booking reference handy.
          </p>
        </div>

        <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-6">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Booking ID
            </span>
            <span className="font-mono text-base font-bold text-indigo-700">#{booking.id}</span>
          </div>

          <div className="mt-4 space-y-3 text-sm">
            <div>
              <p className="font-display text-lg font-bold text-slate-900">{booking.event.name}</p>
              <p className="text-xs text-slate-500">{booking.event.eventCode}</p>
            </div>

            <div className="flex items-center gap-2 text-slate-700">
              <Calendar className="h-4 w-4 text-indigo-600" />
              <span>{formatDateTime(booking.event.eventDate)}</span>
            </div>

            <div className="flex items-center gap-2 text-slate-700">
              <MapPin className="h-4 w-4 text-indigo-600" />
              <span>{booking.event.venue}</span>
            </div>

            <div className="flex items-center gap-2 text-slate-700">
              <Ticket className="h-4 w-4 text-indigo-600" />
              <span>
                {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''} &times;{' '}
                {formatCurrency(booking.ticketPriceAtBooking)}
              </span>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-4">
            <span className="text-sm font-semibold text-slate-700">Total Amount Paid</span>
            <span className="font-display text-2xl font-extrabold text-slate-900">
              {formatCurrency(booking.totalPrice)}
            </span>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            to="/bookings"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            View My Bookings
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/events"
            className="inline-flex flex-1 items-center justify-center rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Explore More Events
          </Link>
        </div>
      </div>
    </div>
  );
}
