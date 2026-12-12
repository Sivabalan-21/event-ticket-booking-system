import { Router } from 'express';
import { bookingController } from '../controllers/bookingController';
import { authenticate } from '../middleware/authMiddleware';

const router = Router();

router.use(authenticate);

router.get('/me', bookingController.myBookings);
router.post('/:id/cancel', bookingController.cancel);

export const bookingRoutes = router;
