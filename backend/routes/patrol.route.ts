import { Router } from 'express';
import {
  createPatrol,
  createPatrolSchema,
  deletePatrol,
  getPatrolById,
  getTroopLeadership,
  listPatrols,
  troopLeadershipSchema,
  updatePatrol,
  updatePatrolSchema,
  updateTroopLeadership,
} from '../controllers/patrol.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { roleMiddleware } from '../middleware/role.middleware';
import { validate } from '../middleware/validate.middleware';

const router = Router();

router.get('/', listPatrols);
router.get('/troop-leadership', getTroopLeadership);
router.put(
  '/troop-leadership',
  authMiddleware,
  roleMiddleware('admin', 'scouter_leader'),
  validate(troopLeadershipSchema),
  updateTroopLeadership,
);
router.get('/:id', getPatrolById);

router.post(
  '/',
  authMiddleware,
  roleMiddleware('admin', 'scouter_leader'),
  validate(createPatrolSchema),
  createPatrol,
);
router.patch(
  '/:id',
  authMiddleware,
  roleMiddleware('admin', 'scouter_leader'),
  validate(updatePatrolSchema),
  updatePatrol,
);
router.delete('/:id', authMiddleware, roleMiddleware('admin', 'scouter_leader'), deletePatrol);

export default router;
