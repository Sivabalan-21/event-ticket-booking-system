import { Event, Prisma } from '@prisma/client';
import { prisma } from '../config/database';

export interface CreateEventRecord {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: Date;
  ticketPrice: number;
  seatsAvailable: number;
}

export type UpdateEventRecord = Partial<CreateEventRecord>;

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: Date;
  endDate?: Date;
  minPrice?: number;
  maxPrice?: number;
  includePast?: boolean;
  now: Date;
}

/**
 * Data access layer for Event entities.
 */
export const eventRepository = {
  async findUpcoming(now: Date): Promise<Event[]> {
    return prisma.event.findMany({
      where: { dateTime: { gt: now } },
      orderBy: { dateTime: 'asc' },
    });
  },

  async findAll(): Promise<Event[]> {
    return prisma.event.findMany({
      orderBy: { dateTime: 'asc' },
    });
  },

  async findById(id: string): Promise<Event | null> {
    return prisma.event.findUnique({ where: { id } });
  },

  async findByEventCode(eventCode: string): Promise<Event | null> {
    return prisma.event.findUnique({ where: { eventCode } });
  },

  async create(data: CreateEventRecord): Promise<Event> {
    return prisma.event.create({ data });
  },

  async update(id: string, data: UpdateEventRecord): Promise<Event> {
    return prisma.event.update({ where: { id }, data });
  },

  async delete(id: string): Promise<void> {
    await prisma.event.delete({ where: { id } });
  },

  async search(filters: EventSearchFilters): Promise<Event[]> {
    const where: Prisma.EventWhereInput = {};
    const dateFilter: Prisma.DateTimeFilter = {};

    if (!filters.includePast) {
      dateFilter.gt = filters.now;
    }
    if (filters.startDate) {
      dateFilter.gte =
        !filters.includePast && filters.startDate < filters.now
          ? filters.now
          : filters.startDate;
    }
    if (filters.endDate) {
      dateFilter.lte = filters.endDate;
    }
    if (Object.keys(dateFilter).length > 0) {
      where.dateTime = dateFilter;
    }

    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      where.ticketPrice = {
        ...(filters.minPrice !== undefined ? { gte: filters.minPrice } : {}),
        ...(filters.maxPrice !== undefined ? { lte: filters.maxPrice } : {}),
      };
    }

    const candidates = await prisma.event.findMany({
      where,
      orderBy: { dateTime: 'asc' },
    });

    const nameTerm = filters.name?.toLowerCase();
    const venueTerm = filters.venue?.toLowerCase();
    const categoryTerm = filters.category?.toLowerCase();

    return candidates.filter((event) => {
      if (nameTerm && !event.name.toLowerCase().includes(nameTerm)) {
        return false;
      }
      if (venueTerm && !event.venue.toLowerCase().includes(venueTerm)) {
        return false;
      }
      if (categoryTerm && event.category.toLowerCase() !== categoryTerm) {
        return false;
      }
      return true;
    });
  },
};
