import { Router } from 'express';
import {
  changePassword,
  changePasswordSchema,
  getMe,
  updateProfile,
  updateProfileSchema,
} from '../controllers/user.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { uploadSingleImage } from '../middleware/upload.middleware';
import { validate } from '../middleware/validate.middleware';

const router = Router();

router.use(authMiddleware);
router.get('/me', getMe);
router.patch('/profile', uploadSingleImage, validate(updateProfileSchema), updateProfile);
router.patch('/change-password', validate(changePasswordSchema), changePassword);

export default router;
