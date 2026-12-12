import { NextFunction, Request, Response } from 'express';
import { bookingService } from '../services/bookingService';

export const bookingController = {
  async book(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const booking = await bookingService.bookTickets(
        req.user!.id,
        req.params.id,
        req.body?.tickets
      );
      res.status(201).json({ booking });
    } catch (err) {
      next(err);
    }
  },

  async addSeats(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const event = await bookingService.addSeats(req.params.id, req.body?.seats);
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  },

  async myBookings(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const bookings = await bookingService.getMyBookings(req.user!.id);
      res.status(200).json({ bookings });
    } catch (err) {
      next(err);
    }
  },

  async cancel(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const booking = await bookingService.cancelBooking(req.user!.id, req.params.id);
      res.status(200).json({ booking });
    } catch (err) {
      next(err);
    }
  },
};
