import { Event } from '@prisma/client';
import { bookingRepository, BookingWithEvent } from '../repositories/bookingRepository';
import { BadRequestError } from '../utils/errors';

function parsePositiveWholeNumber(value: unknown, fieldLabel: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    throw new BadRequestError(`${fieldLabel} must be a whole number of at least 1`);
  }
  return value;
}

/**
 * Business logic for ticket bookings, seat additions, and cancellations.
 */
export const bookingService = {
  async bookTickets(userId: string, eventId: string, rawTickets: unknown): Promise<BookingWithEvent> {
    const tickets = parsePositiveWholeNumber(rawTickets, 'tickets');
    return bookingRepository.createBookingTransaction(userId, eventId, tickets, new Date());
  },

  async addSeats(eventId: string, rawSeats: unknown): Promise<Event> {
    const seats = parsePositiveWholeNumber(rawSeats, 'seats');
    return bookingRepository.addSeats(eventId, seats);
  },

  async getMyBookings(userId: string): Promise<BookingWithEvent[]> {
    return bookingRepository.findByUserId(userId);
  },

  async cancelBooking(userId: string, bookingId: string): Promise<BookingWithEvent> {
    return bookingRepository.cancelBookingTransaction(bookingId, userId, new Date());
  },
};
