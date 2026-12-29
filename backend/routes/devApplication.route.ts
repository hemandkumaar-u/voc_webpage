import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  deleteDevApplication,
  listDevApplications,
  submitDevApplication,
  submitDevApplicationSchema,
  updateDevApplicationStatus,
  updateDevApplicationStatusSchema,
} from '../controllers/devApplication.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { roleMiddleware } from '../middleware/role.middleware';
import { verifyTurnstile } from '../middleware/turnstile.middleware';
import { validate } from '../middleware/validate.middleware';

const router = Router();

const devApplicationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many dev team applications submitted from this IP. Please try again later.',
    data: null,
  },
});

router.post(
  '/',
  devApplicationLimiter,
  verifyTurnstile,
  validate(submitDevApplicationSchema),
  submitDevApplication,
);

router.use(authMiddleware, roleMiddleware('admin', 'scouter_leader'));
router.get('/', listDevApplications);
router.patch('/:id/status', validate(updateDevApplicationStatusSchema), updateDevApplicationStatus);
router.delete('/:id', roleMiddleware('admin'), deleteDevApplication);

export default router;
