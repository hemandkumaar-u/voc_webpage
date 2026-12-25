import { Router } from 'express';
import {
  getAllContent,
  getPageContent,
  uploadContentImage,
  upsertContentSchema,
  upsertPageContent,
} from '../controllers/content.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { roleMiddleware } from '../middleware/role.middleware';
import { uploadSingleImage } from '../middleware/upload.middleware';
import { validate } from '../middleware/validate.middleware';

const router = Router();

router.get('/', getAllContent);
router.post('/upload', authMiddleware, roleMiddleware('admin'), uploadSingleImage, uploadContentImage);
router.get('/:pageKey', getPageContent);
router.put('/:pageKey', authMiddleware, roleMiddleware('admin'), validate(upsertContentSchema), upsertPageContent);

export default router;
