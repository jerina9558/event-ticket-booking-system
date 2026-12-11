import { Link } from 'react-router-dom';
import { Calendar, MapPin, Users, ArrowRight } from 'lucide-react';
import { EventItem } from '../types';
import { formatCurrency, formatDateTime, getEventImageUrl, isEventPast } from '../utils/format';

export function EventCard({ event }: { event: EventItem }) {
  const soldOut = event.availableSeats <= 0;
  const started = isEventPast(event.eventDate);
  const disabled = soldOut || started;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
      <div className="relative h-48 overflow-hidden bg-slate-200">
        <img
          src={getEventImageUrl(event)}
          alt={event.name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 via-transparent to-transparent" />
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-indigo-700 shadow-sm backdrop-blur-sm">
          {event.category}
        </span>
        <span className="absolute right-3 top-3 rounded-full bg-slate-900/80 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
          {formatCurrency(event.ticketPrice)}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between text-xs font-medium text-slate-500">
          <span>{event.eventCode}</span>
          {soldOut ? (
            <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-rose-700">Sold Out</span>
          ) : started ? (
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-600">Started</span>
          ) : event.availableSeats <= 10 ? (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-800">
              Only {event.availableSeats} left
            </span>
          ) : (
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-700">
              {event.availableSeats} seats left
            </span>
          )}
        </div>

        <h3 className="mt-2 line-clamp-1 font-display text-lg font-bold text-slate-900 group-hover:text-indigo-600">
          {event.name}
        </h3>

        <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">{event.description}</p>

        <div className="mt-4 space-y-1.5 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
            <span>{formatDateTime(event.eventDate)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
            <span className="line-clamp-1">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
            <span>
              {event.availableSeats} / {event.totalSeats} seats available
            </span>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-slate-100">
          {disabled ? (
            <button
              type="button"
              disabled
              className="w-full cursor-not-allowed rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-400"
            >
              {started ? 'Event Started' : 'Sold Out'}
            </button>
          ) : (
            <Link
              to={`/events/${event.id}`}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              Book Tickets
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
