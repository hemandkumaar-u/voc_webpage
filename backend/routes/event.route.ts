import { Router } from 'express';
import {
  createEvent,
  createEventSchema,
  deleteEvent,
  getEventById,
  listEvents,
  registerForEvent,
  unregisterFromEvent,
  updateEvent,
  updateEventSchema,
} from '../controllers/event.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { roleMiddleware } from '../middleware/role.middleware';
import { uploadSingleImage } from '../middleware/upload.middleware';
import { validate } from '../middleware/validate.middleware';

const router = Router();

router.get('/', listEvents);
router.get('/:id', getEventById);

router.post('/:id/register', authMiddleware, registerForEvent);
router.delete('/:id/register', authMiddleware, unregisterFromEvent);

router.post(
  '/',
  authMiddleware,
  roleMiddleware('admin', 'scouter_leader'),
  uploadSingleImage,
  validate(createEventSchema),
  createEvent,
);
router.patch(
  '/:id',
  authMiddleware,
  roleMiddleware('admin', 'scouter_leader'),
  uploadSingleImage,
  validate(updateEventSchema),
  updateEvent,
);
router.delete('/:id', authMiddleware, roleMiddleware('admin', 'scouter_leader'), deleteEvent);

export default router;
