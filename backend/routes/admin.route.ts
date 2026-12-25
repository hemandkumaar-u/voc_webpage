import { Router } from 'express';
import {
  getRoster,
  getStats,
  updateUserRole,
  updateUserRoleSchema,
  updateUserStatus,
  updateUserStatusSchema,
} from '../controllers/admin.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { roleMiddleware } from '../middleware/role.middleware';
import { validate } from '../middleware/validate.middleware';

const router = Router();

router.use(authMiddleware, roleMiddleware('admin', 'scouter_leader'));

router.get('/stats', getStats);
router.get('/roster', getRoster);
router.patch('/users/:id/status', validate(updateUserStatusSchema), updateUserStatus);
router.patch('/users/:id/role', validate(updateUserRoleSchema), updateUserRole);

export default router;
