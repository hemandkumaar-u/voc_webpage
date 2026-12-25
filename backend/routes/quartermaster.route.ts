import { Router } from 'express';
import {
  createItem,
  createItemSchema,
  createLoanSchema,
  getMyLoans,
  listAllLoans,
  listItems,
  requestLoan,
  updateLoanStatus,
  updateLoanStatusSchema,
} from '../controllers/quartermaster.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { roleMiddleware } from '../middleware/role.middleware';
import { validate } from '../middleware/validate.middleware';

const router = Router();

router.use(authMiddleware);

router.get('/items', listItems);
router.post('/items', roleMiddleware('admin', 'scouter_leader'), validate(createItemSchema), createItem);

router.post('/loans', validate(createLoanSchema), requestLoan);
router.get('/my-loans', getMyLoans);
router.get('/loans', roleMiddleware('admin', 'scouter_leader'), listAllLoans);
router.patch(
  '/loans/:id/status',
  roleMiddleware('admin', 'scouter_leader'),
  validate(updateLoanStatusSchema),
  updateLoanStatus,
);

export default router;
