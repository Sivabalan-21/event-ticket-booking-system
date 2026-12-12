import { Calendar, MapPin, Ticket, XCircle } from 'lucide-react';
import { BookingItem } from '../types';
import { formatCurrency, formatEventDate, isEventInPast } from '../utils/formatters';

interface MyBookingsViewProps {
  bookings: BookingItem[];
  loading: boolean;
  onCancelBooking: (bookingId: string) => Promise<void>;
}

export function MyBookingsView({ bookings, loading, onCancelBooking }: MyBookingsViewProps) {
  const confirmedBookings = bookings.filter((b) => b.status === 'confirmed');
  const totalTickets = confirmedBookings.reduce((sum, b) => sum + b.tickets, 0);
  const totalSpent = confirmedBookings.reduce((sum, b) => sum + b.totalPrice, 0);

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-10 text-center text-slate-400">
        Loading your bookings...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Active Bookings
          </p>
          <p className="mt-1 text-2xl font-extrabold text-white">{confirmedBookings.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Confirmed Tickets
          </p>
          <p className="mt-1 text-2xl font-extrabold text-indigo-400">{totalTickets}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Total Confirmed Spend
          </p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-400">
            {formatCurrency(totalSpent)}
          </p>
        </div>
      </div>

      {bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-12 text-center">
          <Ticket className="mx-auto h-10 w-10 text-slate-600" />
          <h3 className="mt-3 text-lg font-semibold text-white">No bookings yet</h3>
          <p className="mt-1 text-sm text-slate-400">
            Head over to Upcoming Events to reserve tickets for your favorite shows.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const eventStarted = isEventInPast(booking.event.dateTime);
            const canCancel = booking.status === 'confirmed' && !eventStarted;

            return (
              <div
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/90 p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-xs text-slate-300">
                      {booking.event.eventCode}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        booking.status === 'confirmed'
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-white">{booking.event.name}</h3>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {booking.event.venue}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      Event: {formatEventDate(booking.event.dateTime)}
                    </span>
                    <span>Booked on: {formatEventDate(booking.bookedAt)}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-5 border-t border-slate-800 pt-3 sm:border-t-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-slate-400">
                      {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                    </p>
                    <p className="text-lg font-extrabold text-white">
                      {formatCurrency(booking.totalPrice)}
                    </p>
                  </div>

                  {canCancel && (
                    <button
                      type="button"
                      onClick={() => onCancelBooking(booking.id)}
                      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/20 cursor-pointer"
                    >
                      <XCircle className="h-4 w-4 shrink-0" />
                      Cancel Booking
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
