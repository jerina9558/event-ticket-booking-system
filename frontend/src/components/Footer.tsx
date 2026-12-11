import { Link } from 'react-router-dom';
import { Ticket } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link to="/" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                <Ticket className="h-4 w-4" />
              </div>
              <span className="font-display text-lg font-bold text-slate-900">
                Event<span className="text-indigo-600">Pulse</span>
              </span>
            </Link>
            <p className="mt-3 max-w-md text-sm text-slate-600">
              A reliable, real-time event discovery and ticket booking platform engineered with
              transactional seat guarantees and instant confirmation.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Explore
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/events" className="hover:text-indigo-600">
                  Upcoming Events
                </Link>
              </li>
              <li>
                <Link to="/events?category=Music" className="hover:text-indigo-600">
                  Concerts &amp; Music
                </Link>
              </li>
              <li>
                <Link to="/events?category=Technology" className="hover:text-indigo-600">
                  Tech Conferences
                </Link>
              </li>
              <li>
                <Link to="/events?category=Sports" className="hover:text-indigo-600">
                  Sports &amp; Wellness
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Account
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/login" className="hover:text-indigo-600">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-indigo-600">
                  Create Account
                </Link>
              </li>
              <li>
                <Link to="/bookings" className="hover:text-indigo-600">
                  My Bookings
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-100 pt-6 text-center text-xs text-slate-500">
          &copy; {new Date().getFullYear()} EventPulse Ticket Booking System. Built for the Incubyte
          TDD Assessment.
        </div>
      </div>
    </footer>
  );
}
