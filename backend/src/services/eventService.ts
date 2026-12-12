import { Event } from '@prisma/client';
import {
  CreateEventRecord,
  eventRepository,
  EventSearchFilters,
  UpdateEventRecord,
} from '../repositories/eventRepository';
import { ConflictError, NotFoundError } from '../utils/errors';
import {
  parseDateValue,
  parseNonNegativeNumber,
  parseRequiredString,
  parseWholeNumber,
} from '../utils/validation';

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
      seatsAvailable: parseWholeNumber(input.seatsAvailable, 'seatsAvailable', 0),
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
      updates.seatsAvailable = parseWholeNumber(input.seatsAvailable, 'seatsAvailable', 0);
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
