import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiClient } from './api/client';
import { AdminPanelView } from './components/AdminPanelView';
import { AuthView } from './components/AuthView';
import { BookingModal } from './components/BookingModal';
import { EventCard } from './components/EventCard';
import { EventFilters } from './components/EventFilters';
import { MyBookingsView } from './components/MyBookingsView';
import { ActiveTab, Navbar } from './components/Navbar';
import {
  AuthResponse,
  BookingItem,
  EventFormData,
  EventItem,
  EventSearchParams,
  User,
} from './types';

const TOKEN_STORAGE_KEY = 'auth_token';

interface ToastState {
  type: 'success' | 'error';
  message: string;
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>('events');

  const [events, setEvents] = useState<EventItem[]>([]);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [includePastAdmin, setIncludePastAdmin] = useState(false);

  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);

  const [bookingEvent, setBookingEvent] = useState<EventItem | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message });
  }, []);

  const loadEvents = useCallback(async (includePast = false) => {
    setEventsLoading(true);
    try {
      const data = await apiClient.getEvents(includePast);
      setEvents(data);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to load events');
    } finally {
      setEventsLoading(false);
    }
  }, [showToast]);

  const loadBookings = useCallback(async () => {
    setBookingsLoading(true);
    try {
      const data = await apiClient.getMyBookings();
      setBookings(data);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to load bookings');
    } finally {
      setBookingsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    const savedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!savedToken) {
      setInitializing(false);
      return;
    }

    apiClient.setAuthToken(savedToken);
    apiClient
      .getMe()
      .then((me) => {
        setUser(me);
        return loadEvents(false);
      })
      .catch(() => {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        apiClient.setAuthToken(null);
      })
      .finally(() => {
        setInitializing(false);
      });
  }, [loadEvents]);

  async function handleAuthSuccess(auth: AuthResponse) {
    localStorage.setItem(TOKEN_STORAGE_KEY, auth.token);
    apiClient.setAuthToken(auth.token);
    setUser(auth.user);
    setActiveTab('events');
    await loadEvents(false);
  }

  function handleLogout() {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    apiClient.setAuthToken(null);
    setUser(null);
    setEvents([]);
    setBookings([]);
    setToast(null);
  }

  async function handleTabChange(tab: ActiveTab) {
    setActiveTab(tab);
    if (tab === 'bookings') {
      await loadBookings();
    } else if (tab === 'admin') {
      await loadEvents(includePastAdmin);
    } else {
      await loadEvents(false);
    }
  }

  async function handleSearch(filters: EventSearchParams) {
    setEventsLoading(true);
    try {
      const data = await apiClient.searchEvents(filters);
      setEvents(data);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Search failed');
    } finally {
      setEventsLoading(false);
    }
  }

  async function handleBookConfirm(eventId: string, tickets: number) {
    await apiClient.bookEvent(eventId, tickets);
    setBookingEvent(null);
    showToast('success', `Booking confirmed for ${tickets} ticket(s)!`);
    await loadEvents(false);
  }

  async function handleCancelBooking(bookingId: string) {
    try {
      const updated = await apiClient.cancelBooking(bookingId);
      setBookings((prev) => prev.map((b) => (b.id === bookingId ? updated : b)));
      showToast('success', 'Booking cancelled and seats returned.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to cancel booking');
    }
  }

  async function handleCreateEvent(data: EventFormData) {
    const created = await apiClient.createEvent(data);
    setEvents((prev) => [...prev, created]);
    showToast('success', `Created event "${created.name}".`);
  }

  async function handleUpdateEvent(id: string, data: EventFormData) {
    const updated = await apiClient.updateEvent(id, data);
    setEvents((prev) => prev.map((evt) => (evt.id === id ? updated : evt)));
    showToast('success', `Updated event "${updated.name}".`);
  }

  async function handleDeleteEvent(id: string) {
    await apiClient.deleteEvent(id);
    setEvents((prev) => prev.filter((evt) => evt.id !== id));
    showToast('success', 'Event deleted successfully.');
  }

  async function handleAddSeats(id: string, seats: number) {
    const updated = await apiClient.addSeats(id, seats);
    setEvents((prev) => prev.map((evt) => (evt.id === id ? updated : evt)));
    showToast('success', `Added ${seats} seats to "${updated.name}".`);
  }

  async function handleToggleIncludePast(nextValue: boolean) {
    setIncludePastAdmin(nextValue);
    await loadEvents(nextValue);
  }

  if (initializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-300">
        Loading StagePass...
      </div>
    );
  }

  if (!user) {
    return <AuthView onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar
        user={user}
        activeTab={activeTab}
        onSelectTab={handleTabChange}
        onLogout={handleLogout}
      />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {toast && (
          <div
            role="status"
            className={`mb-6 flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
              toast.type === 'success'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              {toast.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              ) : (
                <AlertCircle className="h-4 w-4 text-rose-400" />
              )}
              {toast.message}
            </span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-xs underline opacity-80 hover:opacity-100 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeTab === 'events' && (
          <section className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-3xl font-extrabold tracking-tight text-white">
                  Upcoming Events
                </h1>
                <p className="mt-1 text-sm text-slate-400">
                  Discover concerts, conferences, sports matches, and theatre performances.
                </p>
              </div>
              <span className="rounded-full border border-slate-800 bg-slate-900 px-3 py-1 text-xs font-medium text-slate-300">
                {events.length} {events.length === 1 ? 'event' : 'events'} found
              </span>
            </div>

            <EventFilters onSearch={handleSearch} onReset={() => loadEvents(false)} />

            {eventsLoading ? (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-12 text-center text-slate-400">
                Loading upcoming events...
              </div>
            ) : events.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-12 text-center">
                <CalendarDays className="mx-auto h-10 w-10 text-slate-600" />
                <h3 className="mt-3 text-lg font-semibold text-white">No matching events</h3>
                <p className="mt-1 text-sm text-slate-400">
                  Try adjusting your search criteria or resetting filters.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {events.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    onBook={(evt) => setBookingEvent(evt)}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'bookings' && (
          <section className="space-y-6">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-white">My Bookings</h1>
              <p className="mt-1 text-sm text-slate-400">
                Review your reserved tickets and cancel eligible bookings before an event begins.
              </p>
            </div>
            <MyBookingsView
              bookings={bookings}
              loading={bookingsLoading}
              onCancelBooking={handleCancelBooking}
            />
          </section>
        )}

        {activeTab === 'admin' && user.role === 'ADMIN' && (
          <AdminPanelView
            events={events}
            includePast={includePastAdmin}
            onToggleIncludePast={handleToggleIncludePast}
            onCreateEvent={handleCreateEvent}
            onUpdateEvent={handleUpdateEvent}
            onDeleteEvent={handleDeleteEvent}
            onAddSeats={handleAddSeats}
          />
        )}
      </main>

      {bookingEvent && (
        <BookingModal
          event={bookingEvent}
          onClose={() => setBookingEvent(null)}
          onConfirm={handleBookConfirm}
        />
      )}
    </div>
  );
}
