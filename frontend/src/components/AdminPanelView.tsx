import { FormEvent, useState } from 'react';
import { Pencil, Plus, PlusCircle, Trash2, X } from 'lucide-react';
import { EventFormData, EventItem } from '../types';
import { formatCurrency, formatEventDate, toDateTimeLocalValue } from '../utils/formatters';

interface AdminPanelViewProps {
  events: EventItem[];
  includePast: boolean;
  onToggleIncludePast: (value: boolean) => void;
  onCreateEvent: (data: EventFormData) => Promise<void>;
  onUpdateEvent: (id: string, data: EventFormData) => Promise<void>;
  onDeleteEvent: (id: string) => Promise<void>;
  onAddSeats: (id: string, seats: number) => Promise<void>;
}

const emptyForm: EventFormData = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  dateTime: '',
  ticketPrice: 0,
  seatsAvailable: 0,
};

export function AdminPanelView({
  events,
  includePast,
  onToggleIncludePast,
  onCreateEvent,
  onUpdateEvent,
  onDeleteEvent,
  onAddSeats,
}: AdminPanelViewProps) {
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formData, setFormData] = useState<EventFormData>(emptyForm);
  const [priceText, setPriceText] = useState('');
  const [seatsText, setSeatsText] = useState('');

  const [seatsModalEvent, setSeatsModalEvent] = useState<EventItem | null>(null);
  const [seatsToAdd, setSeatsToAdd] = useState('25');

  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function openCreateModal() {
    setEditingEvent(null);
    setFormData(emptyForm);
    setPriceText('');
    setSeatsText('');
    setFormError(null);
    setFormOpen(true);
  }

  function openEditModal(event: EventItem) {
    setEditingEvent(event);
    setFormData({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: toDateTimeLocalValue(event.dateTime),
      ticketPrice: event.ticketPrice,
      seatsAvailable: event.seatsAvailable,
    });
    setPriceText(String(event.ticketPrice));
    setSeatsText(String(event.seatsAvailable));
    setFormError(null);
    setFormOpen(true);
  }

  async function handleEventSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);

    try {
      const payload: EventFormData = {
        ...formData,
        dateTime: new Date(formData.dateTime).toISOString(),
        ticketPrice: Number(priceText),
        seatsAvailable: Number(seatsText),
      };

      if (editingEvent) {
        await onUpdateEvent(editingEvent.id, payload);
      } else {
        await onCreateEvent(payload);
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save event');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAddSeatsSubmit(e: FormEvent) {
    e.preventDefault();
    if (!seatsModalEvent) return;
    setFormError(null);
    setSubmitting(true);
    try {
      await onAddSeats(seatsModalEvent.id, Number(seatsToAdd));
      setSeatsModalEvent(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to add seats');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      await onDeleteEvent(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass =
    'w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
        <div>
          <h2 className="text-xl font-bold text-white">Event &amp; Inventory Administration</h2>
          <p className="text-sm text-slate-400">
            Create new events, update schedules or pricing, allocate extra seats, or remove events.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={includePast}
              onChange={(e) => onToggleIncludePast(e.target.checked)}
              className="h-4 w-4 rounded border-slate-600 bg-slate-950 text-indigo-600"
            />
            Show Past Events
          </label>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 hover:bg-indigo-500 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add Event
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/90 shadow-lg">
        <table className="min-w-full divide-y divide-slate-800 text-left text-sm">
          <thead className="bg-slate-950/70 text-xs uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-4 py-3.5">Event</th>
              <th className="px-3 py-3.5">Category</th>
              <th className="px-3 py-3.5">Date &amp; Time</th>
              <th className="px-3 py-3.5">Price</th>
              <th className="px-3 py-3.5">Seats</th>
              <th className="px-4 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {events.map((event) => (
              <tr key={event.id} className="hover:bg-slate-800/40">
                <td className="px-4 py-3.5">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-indigo-300">
                      {event.eventCode}
                    </span>
                    <p className="font-semibold text-white">{event.name}</p>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-400">{event.venue}</p>
                </td>
                <td className="whitespace-nowrap px-3 py-3.5 capitalize text-slate-300">
                  {event.category}
                </td>
                <td className="px-3 py-3.5 text-xs text-slate-300">
                  {formatEventDate(event.dateTime)}
                </td>
                <td className="whitespace-nowrap px-3 py-3.5 font-medium text-white">
                  {formatCurrency(event.ticketPrice)}
                </td>
                <td className="whitespace-nowrap px-3 py-3.5">
                  <span
                    className={`font-semibold ${
                      event.seatsAvailable === 0 ? 'text-rose-400' : 'text-emerald-400'
                    }`}
                  >
                    {event.seatsAvailable}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSeatsModalEvent(event);
                        setSeatsToAdd('25');
                        setFormError(null);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
                    >
                      <PlusCircle className="h-3.5 w-3.5" />
                      Add Seats
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(event)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(event)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                {editingEvent ? 'Update Event' : 'Create New Event'}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-200"
              >
                {formError}
              </div>
            )}

            <form onSubmit={handleEventSubmit} className="mt-4 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="evt-code" className="mb-1 block text-xs font-medium text-slate-300">
                    Event Code
                  </label>
                  <input
                    id="evt-code"
                    type="text"
                    required
                    value={formData.eventCode}
                    onChange={(e) => setFormData({ ...formData, eventCode: e.target.value })}
                    placeholder="CON-2027-99"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="evt-category" className="mb-1 block text-xs font-medium text-slate-300">
                    Event Category
                  </label>
                  <select
                    id="evt-category"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className={inputClass}
                  >
                    <option value="concert">Concert</option>
                    <option value="conference">Conference</option>
                    <option value="sports">Sports</option>
                    <option value="theatre">Theatre</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="evt-name" className="mb-1 block text-xs font-medium text-slate-300">
                  Event Name
                </label>
                <input
                  id="evt-name"
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Midnight Echoes Live"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="evt-venue" className="mb-1 block text-xs font-medium text-slate-300">
                  Venue
                </label>
                <input
                  id="evt-venue"
                  type="text"
                  required
                  value={formData.venue}
                  onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                  placeholder="Starlight Arena"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="evt-datetime" className="mb-1 block text-xs font-medium text-slate-300">
                  Date &amp; Time
                </label>
                <input
                  id="evt-datetime"
                  type="datetime-local"
                  required
                  value={formData.dateTime}
                  onChange={(e) => setFormData({ ...formData, dateTime: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="evt-price" className="mb-1 block text-xs font-medium text-slate-300">
                    Ticket Price ($)
                  </label>
                  <input
                    id="evt-price"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={priceText}
                    onChange={(e) => setPriceText(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="evt-seats" className="mb-1 block text-xs font-medium text-slate-300">
                    Available Seats
                  </label>
                  <input
                    id="evt-seats"
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={seatsText}
                    onChange={(e) => setSeatsText(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60 cursor-pointer"
                >
                  Save Event
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {seatsModalEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white">Add Seats</h3>
            <p className="mt-1 text-xs text-slate-400">
              {seatsModalEvent.name} (Currently {seatsModalEvent.seatsAvailable} seats)
            </p>

            {formError && (
              <div
                role="alert"
                className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-200"
              >
                {formError}
              </div>
            )}

            <form onSubmit={handleAddSeatsSubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="add-seats-input" className="mb-1 block text-xs font-medium text-slate-300">
                  Seats to Add
                </label>
                <input
                  id="add-seats-input"
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={seatsToAdd}
                  onChange={(e) => setSeatsToAdd(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSeatsModalEvent(null)}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500 cursor-pointer"
                >
                  Confirm Seats
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white">Delete Event</h3>
            <p className="mt-2 text-sm text-slate-300">
              Are you sure you want to delete <strong>{deleteTarget.name}</strong> (
              {deleteTarget.eventCode})?
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                Keep Event
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmDelete}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500 cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
