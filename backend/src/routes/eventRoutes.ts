import { Router } from 'express';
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

export const eventRoutes = router;
