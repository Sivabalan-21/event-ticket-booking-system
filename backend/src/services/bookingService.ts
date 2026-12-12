import { Event } from '@prisma/client';
import { bookingRepository, BookingWithEvent } from '../repositories/bookingRepository';
import { parseWholeNumber } from '../utils/validation';

/**
 * Business logic for ticket bookings, seat additions, and cancellations.
 */
export const bookingService = {
  async bookTickets(userId: string, eventId: string, rawTickets: unknown): Promise<BookingWithEvent> {
    const tickets = parseWholeNumber(rawTickets, 'tickets', 1);
    return bookingRepository.createBookingTransaction(userId, eventId, tickets, new Date());
  },

  async addSeats(eventId: string, rawSeats: unknown): Promise<Event> {
    const seats = parseWholeNumber(rawSeats, 'seats', 1);
    return bookingRepository.addSeats(eventId, seats);
  },

  async getMyBookings(userId: string): Promise<BookingWithEvent[]> {
    return bookingRepository.findByUserId(userId);
  },

  async cancelBooking(userId: string, bookingId: string): Promise<BookingWithEvent> {
    return bookingRepository.cancelBookingTransaction(bookingId, userId, new Date());
  },
};
