import { Router } from 'express';
import {
  approveGalleryItem,
  approveGallerySchema,
  createGallerySchema,
  deleteGalleryItem,
  listApprovedGallery,
  listPendingGallery,
  uploadGalleryItem,
} from '../controllers/gallery.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { roleMiddleware } from '../middleware/role.middleware';
import { uploadSingleMedia } from '../middleware/upload.middleware';
import { validate } from '../middleware/validate.middleware';

const router = Router();

router.get('/', listApprovedGallery);
router.get('/pending', authMiddleware, roleMiddleware('admin', 'scouter_leader'), listPendingGallery);
router.post('/', authMiddleware, uploadSingleMedia, validate(createGallerySchema), uploadGalleryItem);
router.patch(
  '/:id/approve',
  authMiddleware,
  roleMiddleware('admin', 'scouter_leader'),
  validate(approveGallerySchema),
  approveGalleryItem,
);
router.delete('/:id', authMiddleware, roleMiddleware('admin', 'scouter_leader'), deleteGalleryItem);

export default router;
