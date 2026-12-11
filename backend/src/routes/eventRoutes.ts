import { Router } from 'express';
import { eventController } from '../controllers/eventController';
import { bookingController } from '../controllers/bookingController';
import { authenticate, requireAdmin } from '../middleware/authMiddleware';

const router = Router();

router.get('/search', eventController.search);
router.get('/', eventController.list);
router.get('/:id', eventController.getById);

router.post('/', authenticate, requireAdmin, eventController.create);
router.put('/:id', authenticate, requireAdmin, eventController.update);
router.delete('/:id', authenticate, requireAdmin, eventController.remove);
router.post('/:id/add-seats', authenticate, requireAdmin, eventController.addSeats);

router.post('/:id/book', authenticate, bookingController.book);

export default router;
