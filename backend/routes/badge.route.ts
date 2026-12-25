import { Router } from 'express';
import {
  createBadgeRequestSchema,
  getHonors,
  getMyProgress,
  listBadgeRequests,
  requestBadge,
  reviewBadgeRequest,
  reviewBadgeRequestSchema,
} from '../controllers/badge.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { roleMiddleware } from '../middleware/role.middleware';
import { uploadSingleMedia } from '../middleware/upload.middleware';
import { validate } from '../middleware/validate.middleware';

const router = Router();

router.get('/honors', getHonors);

router.post('/request', authMiddleware, uploadSingleMedia, validate(createBadgeRequestSchema), requestBadge);
router.get('/my-progress', authMiddleware, getMyProgress);

router.get('/requests', authMiddleware, roleMiddleware('admin', 'scouter_leader'), listBadgeRequests);
router.patch(
  '/requests/:id',
  authMiddleware,
  roleMiddleware('admin', 'scouter_leader'),
  validate(reviewBadgeRequestSchema),
  reviewBadgeRequest,
);

export default router;
