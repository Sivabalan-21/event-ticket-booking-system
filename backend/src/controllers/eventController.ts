import { NextFunction, Request, Response } from 'express';
import { eventService } from '../services/eventService';

export const eventController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const includePast = req.query.includePast === 'true' && req.user?.role === 'ADMIN';
      const events = await eventService.listUpcomingEvents(includePast);
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  },

  async search(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const events = await eventService.searchEvents(req.query);
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const event = await eventService.createEvent(req.body ?? {});
      res.status(201).json({ event });
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const event = await eventService.updateEvent(req.params.id, req.body ?? {});
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await eventService.deleteEvent(req.params.id);
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (err) {
      next(err);
    }
  },
};
