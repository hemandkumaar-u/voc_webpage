import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  createApplicationSchema,
  getApplicationById,
  listApplications,
  submitApplication,
  updateApplicationStatus,
  updateApplicationStatusSchema,
} from '../controllers/application.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { roleMiddleware } from '../middleware/role.middleware';
import { verifyTurnstile } from '../middleware/turnstile.middleware';
import { uploadApplicationFiles } from '../middleware/upload.middleware';
import { validate } from '../middleware/validate.middleware';

const router = Router();

const applicationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many applications submitted from this IP. Please try again later.',
    data: null,
  },
});

router.post(
  '/',
  applicationLimiter,
  uploadApplicationFiles,
  verifyTurnstile,
  validate(createApplicationSchema),
  submitApplication,
);

router.use(authMiddleware, roleMiddleware('admin', 'scouter_leader'));
router.get('/', listApplications);
router.get('/:id', getApplicationById);
router.patch('/:id/status', validate(updateApplicationStatusSchema), updateApplicationStatus);

export default router;
