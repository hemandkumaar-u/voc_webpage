import { Router } from 'express';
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
import { uploadApplicationFiles } from '../middleware/upload.middleware';
import { validate } from '../middleware/validate.middleware';

const router = Router();

router.post('/', uploadApplicationFiles, validate(createApplicationSchema), submitApplication);

router.use(authMiddleware, roleMiddleware('admin', 'scouter_leader'));
router.get('/', listApplications);
router.get('/:id', getApplicationById);
router.patch('/:id/status', validate(updateApplicationStatusSchema), updateApplicationStatus);

export default router;
