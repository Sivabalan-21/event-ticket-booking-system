import { FormEvent, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { EventItem } from '../types';
import { formatCurrency, formatEventDate } from '../utils/formatters';

interface BookingModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (eventId: string, tickets: number) => Promise<void>;
}

export function BookingModal({ event, onClose, onConfirm }: BookingModalProps) {
  const [ticketsInput, setTicketsInput] = useState('1');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parsedTickets = Number(ticketsInput);
  const validCount =
    Number.isInteger(parsedTickets) && parsedTickets >= 1 ? parsedTickets : 0;
  const totalPrice = event.ticketPrice * validCount;

  function adjustTickets(delta: number) {
    const base = validCount || 1;
    const next = Math.min(event.seatsAvailable, Math.max(1, base + delta));
    setTicketsInput(String(next));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!Number.isInteger(parsedTickets) || parsedTickets < 1 || parsedTickets > event.seatsAvailable) {
      setError(`Choose a whole number between 1 and ${event.seatsAvailable}`);
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onConfirm(event.id, parsedTickets);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete booking');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-xs text-indigo-400">{event.eventCode}</p>
            <h2 id="booking-modal-title" className="text-xl font-bold text-white">
              {event.name}
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              {event.venue} &bull; {formatEventDate(event.dateTime)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-200"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div>
            <label
              htmlFor="booking-ticket-count"
              className="mb-2 block text-sm font-medium text-slate-300"
            >
              Number of Tickets (max {event.seatsAvailable})
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Decrease tickets"
                onClick={() => adjustTickets(-1)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                <Minus className="h-4 w-4" />
              </button>
              <input
                id="booking-ticket-count"
                type="number"
                min={1}
                max={event.seatsAvailable}
                step={1}
                value={ticketsInput}
                onChange={(e) => setTicketsInput(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-center text-base font-bold text-white focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="button"
                aria-label="Increase tickets"
                onClick={() => adjustTickets(1)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-4">
            <div className="flex items-center justify-between text-sm text-slate-400">
              <span>Unit Price</span>
              <span>{formatCurrency(event.ticketPrice)}</span>
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-slate-800 pt-2">
              <span className="text-sm font-medium text-slate-200">Total Price</span>
              <span className="text-xl font-extrabold text-indigo-400">
                {formatCurrency(totalPrice)}
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 cursor-pointer"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 hover:bg-indigo-500 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
