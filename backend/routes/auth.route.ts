import { Router } from 'express';
import {
  googleLogin,
  googleLoginSchema,
  googleOAuthCallback,
  listSessions,
  login,
  loginSchema,
  logout,
  logoutAll,
  register,
  registerSchema,
  revokeSession,
  startGoogleOAuth,
} from '../controllers/auth.controller';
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

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.get('/google', startGoogleOAuth);
router.get('/google/callback', googleOAuthCallback);
router.post('/google', validate(googleLoginSchema), googleLogin);
router.post('/logout', authMiddleware, logout);
router.post('/logout-all', authMiddleware, logoutAll);
router.get('/sessions', authMiddleware, listSessions);
router.delete('/sessions/:sessionId', authMiddleware, revokeSession);
router.get('/me', authMiddleware, getMe);
router.patch('/profile', authMiddleware, uploadSingleImage, validate(updateProfileSchema), updateProfile);
router.patch('/change-password', authMiddleware, validate(changePasswordSchema), changePassword);

export default router;
