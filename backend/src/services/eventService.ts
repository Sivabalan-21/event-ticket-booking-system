import { Event } from '@prisma/client';
import {
  CreateEventRecord,
  eventRepository,
  EventSearchFilters,
  UpdateEventRecord,
} from '../repositories/eventRepository';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/errors';

export interface EventInputPayload {
  eventCode?: unknown;
  name?: unknown;
  venue?: unknown;
  category?: unknown;
  dateTime?: unknown;
  ticketPrice?: unknown;
  seatsAvailable?: unknown;
}

export interface SearchQueryInput {
  name?: unknown;
  venue?: unknown;
  category?: unknown;
  startDate?: unknown;
  endDate?: unknown;
  minPrice?: unknown;
  maxPrice?: unknown;
  includePast?: unknown;
}

function parseRequiredString(value: unknown, fieldLabel: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new BadRequestError(`${fieldLabel} must be a non-empty string`);
  }
  return value.trim();
}

function parseDateValue(value: unknown, fieldLabel: string, endOfDayIfDateOnly = false): Date {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new BadRequestError(`${fieldLabel} must be a valid ISO date/time string`);
  }
  const trimmed = value.trim();
  const normalized =
    endOfDayIfDateOnly && /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
      ? `${trimmed}T23:59:59.999Z`
      : trimmed;

  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestError(`${fieldLabel} must be a valid date/time`);
  }
  return parsed;
}

function parseNonNegativeNumber(value: unknown, fieldLabel: string): number {
  const num = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  if (typeof num !== 'number' || !Number.isFinite(num) || num < 0) {
    throw new BadRequestError(`${fieldLabel} must be a non-negative number`);
  }
  return num;
}

function parseNonNegativeInteger(value: unknown, fieldLabel: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new BadRequestError(`${fieldLabel} must be a non-negative whole number`);
  }
  return value;
}

/**
 * Business logic for creating, listing, searching, updating, and deleting events.
 */
export const eventService = {
  async listUpcomingEvents(includePast = false): Promise<Event[]> {
    if (includePast) {
      return eventRepository.findAll();
    }
    return eventRepository.findUpcoming(new Date());
  },

  async searchEvents(query: SearchQueryInput): Promise<Event[]> {
    const filters: EventSearchFilters = {
      now: new Date(),
      includePast: query.includePast === 'true',
    };

    if (typeof query.name === 'string' && query.name.trim()) {
      filters.name = query.name.trim();
    }
    if (typeof query.venue === 'string' && query.venue.trim()) {
      filters.venue = query.venue.trim();
    }
    if (typeof query.category === 'string' && query.category.trim()) {
      filters.category = query.category.trim();
    }
    if (query.startDate !== undefined && query.startDate !== '') {
      filters.startDate = parseDateValue(query.startDate, 'startDate');
    }
    if (query.endDate !== undefined && query.endDate !== '') {
      filters.endDate = parseDateValue(query.endDate, 'endDate', true);
    }
    if (query.minPrice !== undefined && query.minPrice !== '') {
      filters.minPrice = parseNonNegativeNumber(query.minPrice, 'minPrice');
    }
    if (query.maxPrice !== undefined && query.maxPrice !== '') {
      filters.maxPrice = parseNonNegativeNumber(query.maxPrice, 'maxPrice');
    }

    return eventRepository.search(filters);
  },

  async createEvent(input: EventInputPayload): Promise<Event> {
    const payload: CreateEventRecord = {
      eventCode: parseRequiredString(input.eventCode, 'eventCode'),
      name: parseRequiredString(input.name, 'name'),
      venue: parseRequiredString(input.venue, 'venue'),
      category: parseRequiredString(input.category, 'category'),
      dateTime: parseDateValue(input.dateTime, 'dateTime'),
      ticketPrice: parseNonNegativeNumber(input.ticketPrice, 'ticketPrice'),
      seatsAvailable: parseNonNegativeInteger(input.seatsAvailable, 'seatsAvailable'),
    };

    const existing = await eventRepository.findByEventCode(payload.eventCode);
    if (existing) {
      throw new ConflictError(`Event code "${payload.eventCode}" already exists`);
    }

    return eventRepository.create(payload);
  },

  async updateEvent(id: string, input: EventInputPayload): Promise<Event> {
    const existingEvent = await eventRepository.findById(id);
    if (!existingEvent) {
      throw new NotFoundError('Event not found');
    }

    const updates: UpdateEventRecord = {};

    if (input.eventCode !== undefined) {
      const nextCode = parseRequiredString(input.eventCode, 'eventCode');
      if (nextCode !== existingEvent.eventCode) {
        const collision = await eventRepository.findByEventCode(nextCode);
        if (collision && collision.id !== id) {
          throw new ConflictError(`Event code "${nextCode}" already exists`);
        }
      }
      updates.eventCode = nextCode;
    }

    if (input.name !== undefined) {
      updates.name = parseRequiredString(input.name, 'name');
    }
    if (input.venue !== undefined) {
      updates.venue = parseRequiredString(input.venue, 'venue');
    }
    if (input.category !== undefined) {
      updates.category = parseRequiredString(input.category, 'category');
    }
    if (input.dateTime !== undefined) {
      updates.dateTime = parseDateValue(input.dateTime, 'dateTime');
    }
    if (input.ticketPrice !== undefined) {
      updates.ticketPrice = parseNonNegativeNumber(input.ticketPrice, 'ticketPrice');
    }
    if (input.seatsAvailable !== undefined) {
      updates.seatsAvailable = parseNonNegativeInteger(input.seatsAvailable, 'seatsAvailable');
    }

    return eventRepository.update(id, updates);
  },

  async deleteEvent(id: string): Promise<void> {
    const existingEvent = await eventRepository.findById(id);
    if (!existingEvent) {
      throw new NotFoundError('Event not found');
    }

    await eventRepository.delete(id);
  },
};
