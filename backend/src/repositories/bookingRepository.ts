import { Booking, Event } from '@prisma/client';
import { prisma } from '../config/database';
import { BadRequestError, ForbiddenError, NotFoundError } from '../utils/errors';

export type BookingWithEvent = Booking & { event: Event };

function roundCurrency(amount: number): number {
  return Math.round(amount * 100) / 100;
}

/**
 * Data access and transactional persistence for bookings and seat mutations.
 */
export const bookingRepository = {
  async findByUserId(userId: string): Promise<BookingWithEvent[]> {
    return prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });
  },

  async addSeats(eventId: string, seats: number): Promise<Event> {
    const existing = await prisma.event.findUnique({ where: { id: eventId } });
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    return prisma.event.update({
      where: { id: eventId },
      data: { seatsAvailable: { increment: seats } },
    });
  },

  async createBookingTransaction(
    userId: string,
    eventId: string,
    tickets: number,
    now: Date
  ): Promise<BookingWithEvent> {
    return prisma.$transaction(async (tx) => {
      // Acquire write lock first with atomic conditional decrement to prevent overselling under concurrency.
      const updated = await tx.event.updateMany({
        where: {
          id: eventId,
          dateTime: { gt: now },
          seatsAvailable: { gte: tickets },
        },
        data: {
          seatsAvailable: { decrement: tickets },
        },
      });

      if (updated.count === 0) {
        const event = await tx.event.findUnique({ where: { id: eventId } });
        if (!event) {
          throw new NotFoundError('Event not found');
        }
        if (event.dateTime <= now) {
          throw new BadRequestError('Cannot book tickets for a past or already started event');
        }
        throw new BadRequestError(
          `Requested ${tickets} ticket(s), but only ${event.seatsAvailable} seat(s) available`
        );
      }

      const event = await tx.event.findUniqueOrThrow({ where: { id: eventId } });
      const totalPrice = roundCurrency(event.ticketPrice * tickets);

      return tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          totalPrice,
          status: 'confirmed',
        },
        include: { event: true },
      });
    });
  },

  async cancelBookingTransaction(
    bookingId: string,
    userId: string,
    now: Date
  ): Promise<BookingWithEvent> {
    return prisma.$transaction(async (tx) => {
      // Attempt conditional status flip first to acquire write lock and guard against double cancellation.
      const updatedBooking = await tx.booking.updateMany({
        where: {
          id: bookingId,
          userId,
          status: 'confirmed',
          event: { dateTime: { gt: now } },
        },
        data: {
          status: 'cancelled',
        },
      });

      if (updatedBooking.count === 0) {
        const booking = await tx.booking.findUnique({
          where: { id: bookingId },
          include: { event: true },
        });
        if (!booking) {
          throw new NotFoundError('Booking not found');
        }
        if (booking.userId !== userId) {
          throw new ForbiddenError('Only the user who made this booking can cancel it');
        }
        if (booking.status === 'cancelled') {
          throw new BadRequestError('Booking is already cancelled');
        }
        if (booking.event.dateTime <= now) {
          throw new BadRequestError('Cannot cancel a booking after the event has started');
        }
        throw new BadRequestError('Unable to cancel booking');
      }

      const cancelled = await tx.booking.findUniqueOrThrow({
        where: { id: bookingId },
        include: { event: true },
      });

      await tx.event.update({
        where: { id: cancelled.eventId },
        data: { seatsAvailable: { increment: cancelled.tickets } },
      });

      return tx.booking.findUniqueOrThrow({
        where: { id: bookingId },
        include: { event: true },
      });
    });
  },
};
