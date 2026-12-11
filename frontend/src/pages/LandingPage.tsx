import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Sparkles,
  ShieldCheck,
  Zap,
  Music,
  Cpu,
  Trophy,
  Smile,
  Theater,
  Palette,
  Wrench,
  ArrowRight,
} from 'lucide-react';
import { eventService } from '../services/eventService';
import { EventItem } from '../types';
import { EventCard } from '../components/EventCard';
import { SkeletonCard } from '../components/SkeletonCard';
import { useAuth } from '../context/AuthContext';

const CATEGORIES = [
  { name: 'Music', icon: Music, color: 'bg-violet-50 text-violet-700 border-violet-200' },
  { name: 'Technology', icon: Cpu, color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { name: 'Sports', icon: Trophy, color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { name: 'Comedy', icon: Smile, color: 'bg-amber-50 text-amber-700 border-amber-200' },
  { name: 'Theater', icon: Theater, color: 'bg-rose-50 text-rose-700 border-rose-200' },
  { name: 'Arts', icon: Palette, color: 'bg-sky-50 text-sky-700 border-sky-200' },
  { name: 'Workshops', icon: Wrench, color: 'bg-teal-50 text-teal-700 border-teal-200' },
];

export function LandingPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    eventService
      .getUpcomingEvents({ limit: 6, sortBy: 'eventDate', sortOrder: 'asc' })
      .then((res) => {
        if (active) setEvents(res.events);
      })
      .catch(() => {
        if (active) setEvents([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/events?q=${encodeURIComponent(trimmed)}` : '/events');
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(99,102,241,0.28),transparent_55%)]" />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-4 py-1.5 text-xs font-semibold text-indigo-200">
              <Sparkles className="h-3.5 w-3.5" />
              Real-Time Seat Availability &amp; Instant Confirmation
            </div>

            <h1 className="mt-6 font-display text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
              Discover Unforgettable Live Events Near You
            </h1>

            <p className="mt-5 text-base text-slate-300 sm:text-lg">
              From sold-out arena concerts and tech summits to intimate theater nights. Book with
              guaranteed seats, transparent pricing, and effortless cancellations.
            </p>

            <form
              onSubmit={handleSearchSubmit}
              className="mx-auto mt-8 flex max-w-2xl flex-col gap-3 rounded-2xl bg-white/10 p-2 backdrop-blur-md sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-300" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by event name, venue, or category..."
                  aria-label="Search events"
                  className="w-full rounded-xl bg-white px-11 py-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-indigo-500 px-6 py-3.5 text-sm font-semibold text-white shadow-lg transition hover:bg-indigo-400"
              >
                Search Events
              </button>
            </form>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link
                to="/events"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-slate-100"
              >
                Browse All Events
                <ArrowRight className="h-4 w-4" />
              </Link>
              {!isAuthenticated && (
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  Create Free Account
                </Link>
              )}
            </div>
          </div>

          <div className="mx-auto mt-14 grid max-w-4xl grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
              <ShieldCheck className="h-6 w-6 shrink-0 text-indigo-300" />
              <div>
                <p className="text-sm font-semibold">Zero Overselling</p>
                <p className="text-xs text-slate-300">Transactional seat locking</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
              <Zap className="h-6 w-6 shrink-0 text-indigo-300" />
              <div>
                <p className="text-sm font-semibold">Instant E-Confirmation</p>
                <p className="text-xs text-slate-300">Locked booking price guarantee</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
              <Sparkles className="h-6 w-6 shrink-0 text-indigo-300" />
              <div>
                <p className="text-sm font-semibold">Flexible Refunds</p>
                <p className="text-xs text-slate-300">Cancel anytime before start</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">Browse by Category</h2>
            <p className="mt-1 text-sm text-slate-600">Find experiences tailored to your interests</p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <Link
                key={cat.name}
                to={`/events?category=${encodeURIComponent(cat.name)}`}
                className={`flex flex-col items-center justify-center gap-2 rounded-2xl border p-4 text-center transition hover:-translate-y-0.5 hover:shadow-md ${cat.color}`}
              >
                <Icon className="h-6 w-6" />
                <span className="text-xs font-semibold">{cat.name}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured / Upcoming Events */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">Upcoming Events</h2>
            <p className="mt-1 text-sm text-slate-600">
              Hand-picked upcoming concerts, summits, and live shows
            </p>
          </div>
          <Link
            to="/events"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            View all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <SkeletonCard key={n} />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <p className="font-display text-lg font-semibold text-slate-900">
              No upcoming events scheduled right now
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Check back soon for new concerts, conferences, and live experiences.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
