import { Calendar, MapPin, Ticket, Users } from 'lucide-react';
import { EventItem } from '../types';
import {
  formatCurrency,
  formatEventDate,
  getCategoryBadgeClass,
  isEventInPast,
} from '../utils/formatters';

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

export function EventCard({ event, onBook }: EventCardProps) {
  const soldOut = event.seatsAvailable <= 0;
  const started = isEventInPast(event.dateTime);
  const disabled = soldOut || started;

  let buttonLabel = 'Book Tickets';
  if (started) {
    buttonLabel = 'Event Started';
  } else if (soldOut) {
    buttonLabel = 'Sold Out';
  }

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-lg transition hover:border-indigo-500/40 hover:shadow-indigo-500/10">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${getCategoryBadgeClass(
              event.category
            )}`}
          >
            {event.category}
          </span>
          <span className="rounded-md bg-slate-800/90 px-2 py-0.5 font-mono text-xs text-slate-300">
            {event.eventCode}
          </span>
        </div>

        <h3 className="mt-3 text-lg font-bold text-white transition group-hover:text-indigo-300">
          {event.name}
        </h3>

        <dl className="mt-3 space-y-2 text-sm text-slate-300">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
            <dd className="truncate">{event.venue}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
            <dd>{formatEventDate(event.dateTime)}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-slate-400" />
            <dd>
              {soldOut ? (
                <span className="font-medium text-rose-400">0 seats remaining</span>
              ) : (
                <span className={event.seatsAvailable <= 10 ? 'font-medium text-amber-300' : ''}>
                  {event.seatsAvailable} seats available
                </span>
              )}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4">
        <div>
          <span className="text-xs text-slate-400">Ticket Price</span>
          <p className="text-xl font-extrabold text-white">
            {formatCurrency(event.ticketPrice)}
          </p>
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onBook(event)}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            disabled
              ? 'cursor-not-allowed border border-slate-700 bg-slate-800/60 text-slate-500'
              : 'cursor-pointer bg-indigo-600 text-white shadow-md shadow-indigo-500/25 hover:bg-indigo-500'
          }`}
        >
          <Ticket className="h-4 w-4" />
          {buttonLabel}
        </button>
      </div>
    </article>
  );
}
