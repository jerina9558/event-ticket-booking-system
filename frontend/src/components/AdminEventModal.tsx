import { FormEvent, useEffect, useState } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { EventItem } from '../types';
import { EventPayload } from '../services/eventService';

interface AdminEventModalProps {
  isOpen: boolean;
  initialEvent: EventItem | null;
  isSubmitting: boolean;
  error: string;
  onClose: () => void;
  onSubmit: (payload: EventPayload) => Promise<void>;
}

const CATEGORIES = ['Music', 'Technology', 'Sports', 'Comedy', 'Theater', 'Arts', 'Workshops'];

function toLocalDateInput(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function toLocalTimeInput(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '18:00';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function AdminEventModal({
  isOpen,
  initialEvent,
  isSubmitting,
  error,
  onClose,
  onSubmit,
}: AdminEventModalProps) {
  const [eventCode, setEventCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState('Music');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('18:00');
  const [ticketPrice, setTicketPrice] = useState('49.99');
  const [totalSeats, setTotalSeats] = useState('100');
  const [imageUrl, setImageUrl] = useState('');
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    setLocalError('');
    if (initialEvent) {
      setEventCode(initialEvent.eventCode);
      setName(initialEvent.name);
      setDescription(initialEvent.description);
      setVenue(initialEvent.venue);
      setCategory(initialEvent.category);
      setDate(toLocalDateInput(initialEvent.eventDate));
      setTime(toLocalTimeInput(initialEvent.eventDate));
      setTicketPrice(String(initialEvent.ticketPrice));
      setTotalSeats(String(initialEvent.totalSeats));
      setImageUrl(initialEvent.imageUrl || '');
    } else {
      setEventCode('');
      setName('');
      setDescription('');
      setVenue('');
      setCategory('Music');
      setDate('');
      setTime('19:00');
      setTicketPrice('499.00');
      setTotalSeats('100');
      setImageUrl('');
    }
  }, [initialEvent, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError('');

    if (eventCode.trim().length < 2) {
      setLocalError('Event code must be at least 2 characters.');
      return;
    }
    if (name.trim().length < 2) {
      setLocalError('Event name must be at least 2 characters.');
      return;
    }
    if (description.trim().length < 5) {
      setLocalError('Description must be at least 5 characters.');
      return;
    }
    if (venue.trim().length < 2) {
      setLocalError('Venue must be at least 2 characters.');
      return;
    }
    if (!date || !time) {
      setLocalError('Please provide both event date and time.');
      return;
    }

    const parsedDate = new Date(`${date}T${time}`);
    if (Number.isNaN(parsedDate.getTime())) {
      setLocalError('Invalid event date or time.');
      return;
    }

    const priceNum = Number(ticketPrice);
    if (Number.isNaN(priceNum) || priceNum < 0) {
      setLocalError('Ticket price must be a non-negative number.');
      return;
    }

    const seatsNum = Number(totalSeats);
    if (!Number.isInteger(seatsNum) || seatsNum < 1) {
      setLocalError('Total seats must be a whole number of at least 1.');
      return;
    }

    if (imageUrl.trim() && !/^https?:\/\/.+/i.test(imageUrl.trim())) {
      setLocalError('Image URL must start with http:// or https://');
      return;
    }

    await onSubmit({
      eventCode: eventCode.trim(),
      name: name.trim(),
      description: description.trim(),
      venue: venue.trim(),
      category,
      eventDate: parsedDate.toISOString(),
      ticketPrice: priceNum,
      totalSeats: seatsNum,
      ...(imageUrl.trim() ? { imageUrl: imageUrl.trim() } : {}),
    });
  };

  const displayError = localError || error;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="my-8 w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <h2 className="font-display text-xl font-bold text-slate-900">
            {initialEvent ? 'Edit Event' : 'Create New Event'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {displayError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{displayError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="evt-code" className="block text-xs font-semibold text-slate-700">
                Event Code *
              </label>
              <input
                id="evt-code"
                type="text"
                value={eventCode}
                onChange={(e) => setEventCode(e.target.value)}
                placeholder="e.g. TECH-2026"
                required
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="evt-category" className="block text-xs font-semibold text-slate-700">
                Category *
              </label>
              <select
                id="evt-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="evt-name" className="block text-xs font-semibold text-slate-700">
              Event Name *
            </label>
            <input
              id="evt-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Global Software Engineering Summit"
              required
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="evt-venue" className="block text-xs font-semibold text-slate-700">
              Venue *
            </label>
            <input
              id="evt-venue"
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="Grand Convention Center"
              required
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="evt-date" className="block text-xs font-semibold text-slate-700">
                Event Date *
              </label>
              <input
                id="evt-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="evt-time" className="block text-xs font-semibold text-slate-700">
                Start Time *
              </label>
              <input
                id="evt-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="evt-price" className="block text-xs font-semibold text-slate-700">
                Ticket Price (INR ₹) *
              </label>
              <input
                id="evt-price"
                type="number"
                min="0"
                step="0.01"
                value={ticketPrice}
                onChange={(e) => setTicketPrice(e.target.value)}
                placeholder="e.g. 499.00"
                required
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="evt-seats" className="block text-xs font-semibold text-slate-700">
                Total Seats *
              </label>
              <input
                id="evt-seats"
                type="number"
                min="1"
                step="1"
                value={totalSeats}
                onChange={(e) => setTotalSeats(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="evt-image" className="block text-xs font-semibold text-slate-700">
              Image URL (optional)
            </label>
            <input
              id="evt-image"
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://images.unsplash.com/..."
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="evt-desc" className="block text-xs font-semibold text-slate-700">
              Description *
            </label>
            <textarea
              id="evt-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the speakers, lineup, and experience..."
              required
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {isSubmitting ? 'Saving...' : initialEvent ? 'Save Changes' : 'Create Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
