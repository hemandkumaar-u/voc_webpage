import { Router } from 'express';
import {
  createAnnouncement,
  createAnnouncementSchema,
  deleteAnnouncement,
  listActiveAnnouncements,
  listAllAnnouncements,
  updateAnnouncement,
  updateAnnouncementSchema,
} from '../controllers/announcement.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { roleMiddleware } from '../middleware/role.middleware';
import { validate } from '../middleware/validate.middleware';

const router = Router();

router.get('/active', listActiveAnnouncements);

router.use(authMiddleware, roleMiddleware('admin', 'scouter_leader'));
router.get('/', listAllAnnouncements);
router.post('/', validate(createAnnouncementSchema), createAnnouncement);
router.patch('/:id', validate(updateAnnouncementSchema), updateAnnouncement);
router.delete('/:id', deleteAnnouncement);

export default router;
