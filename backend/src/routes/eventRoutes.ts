import { Router } from 'express';
import { bookingController } from '../controllers/bookingController';
import { eventController } from '../controllers/eventController';
import { authenticate, requireAdmin } from '../middleware/authMiddleware';

const router = Router();

router.use(authenticate);

// Register /search before /:id parameterized routes.
router.get('/search', eventController.search);
router.get('/', eventController.list);
router.post('/', requireAdmin, eventController.create);
router.put('/:id', requireAdmin, eventController.update);
router.delete('/:id', requireAdmin, eventController.remove);
router.post('/:id/book', bookingController.book);
router.post('/:id/add-seats', requireAdmin, bookingController.addSeats);

export const eventRoutes = router;
