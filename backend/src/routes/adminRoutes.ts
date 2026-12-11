import { Router } from 'express';
import { adminController } from '../controllers/adminController';
import { authenticate, requireAdmin } from '../middleware/authMiddleware';

const router = Router();

router.use(authenticate, requireAdmin);
router.get('/stats', adminController.getStats);
router.get('/events', adminController.listAllEvents);

export default router;
