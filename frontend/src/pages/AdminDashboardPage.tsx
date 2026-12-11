import { useCallback, useEffect, useState } from 'react';
import {
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  Plus,
  Pencil,
  Trash2,
  PlusCircle,
  Ticket,
  Users,
  XCircle,
  Search,
} from 'lucide-react';
import { extractApiErrorMessage } from '../services/api';
import { adminService } from '../services/bookingService';
import { eventService, EventPayload } from '../services/eventService';
import { AdminStats, EventItem } from '../types';
import { formatCurrency, formatDateTime, isEventPast } from '../utils/format';
import { AdminEventModal } from '../components/AdminEventModal';
import { AddSeatsModal } from '../components/AddSeatsModal';
import { ConfirmModal } from '../components/ConfirmModal';
import { useToast } from '../context/ToastContext';

export function AdminDashboardPage() {
  const { showToast } = useToast();

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchFilter, setSearchFilter] = useState('');

  // Modal states
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [eventModalError, setEventModalError] = useState('');
  const [savingEvent, setSavingEvent] = useState(false);

  const [seatsTarget, setSeatsTarget] = useState<EventItem | null>(null);
  const [seatsModalError, setSeatsModalError] = useState('');
  const [addingSeats, setAddingSeats] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [statsData, eventsRes] = await Promise.all([
        adminService.getStats(),
        adminService.listAllEvents(),
      ]);
      setStats(statsData);
      setEvents(eventsRes.events);
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Failed to load admin dashboard.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleSaveEvent = async (payload: EventPayload) => {
    setSavingEvent(true);
    setEventModalError('');
    try {
      if (editingEvent) {
        await eventService.updateEvent(editingEvent.id, payload);
        showToast('Event updated successfully!', 'success');
      } else {
        await eventService.createEvent(payload);
        showToast('New event created successfully!', 'success');
      }
      setEventModalOpen(false);
      setEditingEvent(null);
      await loadDashboard();
    } catch (err) {
      setEventModalError(extractApiErrorMessage(err, 'Failed to save event.'));
    } finally {
      setSavingEvent(false);
    }
  };

  const handleAddSeats = async (seats: number) => {
    if (!seatsTarget) return;
    setAddingSeats(true);
    setSeatsModalError('');
    try {
      await eventService.addSeats(seatsTarget.id, seats);
      showToast(`Added ${seats} seat(s) to ${seatsTarget.name}.`, 'success');
      setSeatsTarget(null);
      await loadDashboard();
    } catch (err) {
      setSeatsModalError(extractApiErrorMessage(err, 'Failed to add seats.'));
    } finally {
      setAddingSeats(false);
    }
  };

  const handleDeleteEvent = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await eventService.deleteEvent(deleteTarget.id);
      showToast(`"${deleteTarget.name}" removed safely.`, 'success');
      setDeleteTarget(null);
      await loadDashboard();
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Failed to delete event.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const filteredEvents = events.filter((e) => {
    const q = searchFilter.trim().toLowerCase();
    if (!q) return true;
    return (
      e.name.toLowerCase().includes(q) ||
      e.eventCode.toLowerCase().includes(q) ||
      e.venue.toLowerCase().includes(q) ||
      e.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">Admin Console</h1>
          <p className="mt-1 text-sm text-slate-600">
            Monitor booking activity, seat utilization, and manage platform events
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingEvent(null);
            setEventModalError('');
            setEventModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Create Event
        </button>
      </div>

      {/* KPI Overview */}
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase">Total Events</span>
            <CalendarDays className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-slate-900">
            {loading ? '—' : stats?.totalEvents ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase">Upcoming</span>
            <CalendarCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-slate-900">
            {loading ? '—' : stats?.upcomingEvents ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase">Total Bookings</span>
            <Ticket className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-slate-900">
            {loading ? '—' : stats?.totalBookings ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase">Confirmed</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-emerald-700">
            {loading ? '—' : stats?.confirmedBookings ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase">Cancelled</span>
            <XCircle className="h-4 w-4 text-rose-600" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-rose-700">
            {loading ? '—' : stats?.cancelledBookings ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase">Seats Available</span>
            <Users className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-slate-900">
            {loading
              ? '—'
              : `${stats?.totalAvailableSeats ?? 0}/${stats?.totalSeatsCapacity ?? 0}`}
          </p>
        </div>
      </div>

      {/* Event Management Table */}
      <section className="mt-10 rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">Event Management</h2>
            <p className="text-xs text-slate-500">
              Create, update, release additional seats, or safely remove events
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="Filter events..."
              className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-8 space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-14 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            No events match your filter. Click &ldquo;Create Event&rdquo; to add one.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-5 py-3.5">Event</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Date &amp; Venue</th>
                  <th className="px-5 py-3.5">Price</th>
                  <th className="px-5 py-3.5">Seats</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEvents.map((event) => {
                  const past = isEventPast(event.eventDate);
                  return (
                    <tr key={event.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">{event.name}</p>
                        <p className="font-mono text-xs text-slate-500">{event.eventCode}</p>
                      </td>
                      <td className="px-5 py-4">
                        <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
                          {event.category}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-600">
                        <p className="font-medium text-slate-800">
                          {formatDateTime(event.eventDate)}
                          {past && (
                            <span className="ml-2 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                              PAST
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5">{event.venue}</p>
                      </td>
                      <td className="px-5 py-4 font-semibold text-slate-900">
                        {formatCurrency(event.ticketPrice)}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`text-xs font-semibold ${
                            event.availableSeats === 0 ? 'text-rose-600' : 'text-emerald-700'
                          }`}
                        >
                          {event.availableSeats}
                        </span>
                        <span className="text-xs text-slate-500"> / {event.totalSeats}</span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSeatsModalError('');
                              setSeatsTarget(event);
                            }}
                            title="Add seats"
                            className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                          >
                            <PlusCircle className="h-3.5 w-3.5" />
                            Seats
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingEvent(event);
                              setEventModalError('');
                              setEventModalOpen(true);
                            }}
                            title="Edit event"
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(event)}
                            title="Delete event"
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <AdminEventModal
        isOpen={eventModalOpen}
        initialEvent={editingEvent}
        isSubmitting={savingEvent}
        error={eventModalError}
        onClose={() => {
          setEventModalOpen(false);
          setEditingEvent(null);
        }}
        onSubmit={handleSaveEvent}
      />

      <AddSeatsModal
        event={seatsTarget}
        isSubmitting={addingSeats}
        error={seatsModalError}
        onClose={() => setSeatsTarget(null)}
        onSubmit={handleAddSeats}
      />

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Event?"
        message={
          deleteTarget
            ? `Are you sure you want to remove "${deleteTarget.name}" (${deleteTarget.eventCode})? Existing booking history will remain preserved.`
            : ''
        }
        confirmLabel="Delete Event"
        isSubmitting={deleting}
        onConfirm={handleDeleteEvent}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
