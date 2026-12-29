import { Router } from 'express';
import rateLimit from 'express-rate-limit';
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
import { authMiddleware, verifySameOrigin } from '../middleware/auth.middleware';
import { verifyTurnstile } from '../middleware/turnstile.middleware';
import { uploadSingleImage } from '../middleware/upload.middleware';
import { validate } from '../middleware/validate.middleware';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts, please try again later.',
    data: null,
  },
});

router.post('/register', authLimiter, verifyTurnstile, validate(registerSchema), register);
router.post('/login', authLimiter, verifyTurnstile, validate(loginSchema), login);
router.get('/google', authLimiter, startGoogleOAuth);
router.get('/google/callback', authLimiter, googleOAuthCallback);
router.post('/google', authLimiter, validate(googleLoginSchema), googleLogin);
router.post('/logout', verifySameOrigin, authMiddleware, logout);
router.post('/logout-all', verifySameOrigin, authMiddleware, logoutAll);
router.get('/sessions', authMiddleware, listSessions);
router.delete('/sessions/:sessionId', verifySameOrigin, authMiddleware, revokeSession);
router.get('/me', authMiddleware, getMe);
router.patch(
  '/profile',
  verifySameOrigin,
  authMiddleware,
  uploadSingleImage,
  validate(updateProfileSchema),
  updateProfile,
);
router.patch(
  '/change-password',
  verifySameOrigin,
  authMiddleware,
  validate(changePasswordSchema),
  changePassword,
);

export default router;
