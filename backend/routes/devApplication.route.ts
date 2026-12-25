import { Router } from 'express';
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
import { validate } from '../middleware/validate.middleware';

const router = Router();

router.post('/', validate(submitDevApplicationSchema), submitDevApplication);

router.use(authMiddleware, roleMiddleware('admin', 'scouter_leader'));
router.get('/', listDevApplications);
router.patch('/:id/status', validate(updateDevApplicationStatusSchema), updateDevApplicationStatus);
router.delete('/:id', roleMiddleware('admin'), deleteDevApplication);

export default router;
