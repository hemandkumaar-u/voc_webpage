import crypto from 'crypto';
import { Request, Response } from 'express';
import { OAuth2Client } from 'google-auth-library';
import { z } from 'zod';
import { env } from '../config/env.config';
import { generateScoutId } from '../helper/idGenerator.helper';
import { SESSION_COOKIE_NAME } from '../middleware/auth.middleware';
import {
  normalizeRole,
  normalizeUnit,
  SectionType,
  UserRole,
} from '../middleware/role.middleware';
import { Session, User } from '../models/user.model';
import { ApiError } from '../utils/apiError.util';
import { sendResponse } from '../utils/apiResponse.util';
import { asyncHandler } from '../utils/asyncHandler.util';
import { parseDurationMs, signAccessToken } from '../utils/jwt.util';

const SELF_REGISTER_ROLES: ReadonlySet<UserRole> = new Set([
  'cub_bulbul',
  'scout_guide',
  'rover_ranger',
]);

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(6).max(128),
  role: z.string().trim().optional(),
  phone: z.string().trim().min(7).max(20).optional(),
  dob: z.coerce.date().optional(),
  gender: z.enum(['male', 'female', 'other']).optional(),
  isRailwayWard: z.boolean().optional(),
  employeeId: z.string().trim().max(50).optional(),
  department: z.string().trim().max(100).optional(),
  guardianName: z.string().trim().max(120).optional(),
  guardianPhone: z.string().trim().max(20).optional(),
  address: z.string().trim().max(300).optional(),
});

export const loginSchema = z
  .object({
    scoutId: z.string().trim().optional(),
    email: z.string().trim().toLowerCase().email().optional(),
    identifier: z.string().trim().optional(),
    password: z.string().min(1),
    role: z.string().trim().optional(),
  })
  .refine((data) => Boolean(data.scoutId || data.email || data.identifier), {
    message: 'Either scoutId, email, or identifier is required',
  });

export const googleLoginSchema = z.object({
  credential: z.string().min(1, 'Google credential token is required'),
  role: z.string().trim().optional(),
});

const googleClient = new OAuth2Client();
const OAUTH_STATE_COOKIE = 'voc_oauth_state';

function createOAuthClient(): OAuth2Client {
  return new OAuth2Client(
    env.GOOGLE_CLIENT_ID,
    env.GOOGLE_CLIENT_SECRET,
    env.GOOGLE_REDIRECT_URI,
  );
}

function readCookieValue(cookieHeader: string | undefined, name: string): string | null {
  if (!cookieHeader) {
    return null;
  }
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) {
      continue;
    }
    const key = part.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

async function resolveOrCreateGoogleUser(
  payload: { sub: string; email?: string; email_verified?: boolean; name?: string; picture?: string },
  role?: string,
) {
  if (!payload.email || !payload.email_verified) {
    throw ApiError.unauthorized('Google account email could not be verified');
  }

  const email = payload.email.toLowerCase();
  const googleId = payload.sub;
  let user = await User.findOne({ googleId: { $eq: String(googleId) } });
  if (!user) {
    user = await User.findOne({ email: { $eq: String(email) } });
    if (user && user.googleId && user.googleId !== googleId) {
      throw ApiError.forbidden('This email is already linked to a different Google account');
    }
  }

  if (user) {
    if (!user.isActive) {
      throw ApiError.forbidden('Your account has been deactivated. Contact a Scout Leader.');
    }
    if (role) {
      const requestedRole = normalizeRole(role);
      if (requestedRole && user.role !== requestedRole) {
        throw ApiError.forbidden('Selected role does not match this account');
      }
    }
    if (!user.googleId) {
      user.googleId = googleId;
    }
    if (!user.avatarUrl && payload.picture) {
      user.avatarUrl = payload.picture;
    }
    user.lastLoginAt = new Date();
    await user.save();
    return user;
  }

  const rawRole = role ?? 'scout_guide';
  const normalizedRole = normalizeRole(rawRole);
  const assignedRole: UserRole =
    normalizedRole && SELF_REGISTER_ROLES.has(normalizedRole) ? normalizedRole : 'scout_guide';
  const unit = normalizeUnit(role);
  const scoutId = await generateScoutId(assignedRole);
  const randomPassword = crypto.randomBytes(24).toString('base64url');

  return User.create({
    scoutId,
    name: payload.name || email.split('@')[0],
    email,
    password: randomPassword,
    googleId,
    authProvider: 'google',
    role: assignedRole,
    unit,
    section: assignedRole as SectionType,
    avatarUrl: payload.picture,
    lastLoginAt: new Date(),
  });
}

function sanitizeUser(user: {
  _id: unknown;
  scoutId: string;
  name: string;
  email: string;
  role: UserRole;
  unit?: string;
  section?: SectionType;
  phone?: string;
  dob?: Date;
  gender?: string;
  avatarUrl?: string;
  patrol?: unknown;
  rank?: string;
  attendancePercent: number;
  isRailwayWard: boolean;
  employeeId?: string;
  department?: string;
  guardianName?: string;
  guardianPhone?: string;
  address?: string;
  isActive: boolean;
  lastLoginAt?: Date;
  createdAt?: Date;
}) {
  return {
    id: String(user._id),
    scoutId: user.scoutId,
    name: user.name,
    email: user.email,
    role: user.role,
    unit: user.unit,
    section: user.section,
    phone: user.phone,
    dob: user.dob,
    gender: user.gender,
    avatarUrl: user.avatarUrl,
    patrol: user.patrol,
    rank: user.rank,
    attendancePercent: user.attendancePercent,
    isRailwayWard: user.isRailwayWard,
    employeeId: user.employeeId,
    department: user.department,
    guardianName: user.guardianName,
    guardianPhone: user.guardianPhone,
    address: user.address,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
  };
}

async function createSessionAndToken(
  req: Request,
  res: Response,
  user: { _id: { toString(): string }; scoutId: string; email: string; role: UserRole },
  provider: 'local' | 'google',
): Promise<{ token: string; sessionId: string; expiresAt: Date }> {
  const sessionId = crypto.randomUUID();
  const maxAgeMs = parseDurationMs(env.JWT_EXPIRES_IN);
  const expiresAt = new Date(Date.now() + maxAgeMs);

  await Session.create({
    sessionId,
    user: user._id.toString(),
    provider,
    userAgent: req.headers['user-agent']?.slice(0, 240),
    ipAddress: req.ip,
    isActive: true,
    lastActiveAt: new Date(),
    expiresAt,
  });

  const token = signAccessToken({
    userId: user._id.toString(),
    scoutId: user.scoutId,
    email: user.email,
    role: user.role,
    sessionId,
  });

  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    maxAge: maxAgeMs,
    path: '/',
  });

  return { token, sessionId, expiresAt };
}

function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/',
  });
}

export const register = asyncHandler(async (req: Request, res: Response) => {
  const input = req.body as z.infer<typeof registerSchema>;

  const existing = await User.findOne({ email: { $eq: String(input.email).toLowerCase() } });
  if (existing) {
    throw ApiError.conflict('An account with this email already exists');
  }

  const rawRole = input.role ?? 'scout_guide';
  const normalizedRole = normalizeRole(rawRole);
  if (!normalizedRole) {
    throw ApiError.badRequest(`Invalid role: ${rawRole}`);
  }
  if (!SELF_REGISTER_ROLES.has(normalizedRole)) {
    throw ApiError.forbidden('Self-registration is only permitted for member roles');
  }

  const unit = normalizeUnit(input.role);
  const scoutId = await generateScoutId(normalizedRole);
  const section: SectionType = normalizedRole as SectionType;

  const user = await User.create({
    scoutId,
    name: input.name,
    email: input.email,
    password: input.password,
    role: normalizedRole,
    unit,
    section,
    phone: input.phone,
    dob: input.dob,
    gender: input.gender,
    isRailwayWard: Boolean(input.isRailwayWard),
    employeeId: input.employeeId,
    department: input.department,
    guardianName: input.guardianName,
    guardianPhone: input.guardianPhone,
    address: input.address,
  });

  const session = await createSessionAndToken(req, res, user, 'local');

  sendResponse(res, 201, 'Account registered successfully', {
    token: session.token,
    session: { id: session.sessionId, expiresAt: session.expiresAt },
    user: sanitizeUser(user),
  });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { scoutId, email, identifier, password, role } = req.body as z.infer<typeof loginSchema>;

  const lookupQuery = email
    ? { email: { $eq: String(email).toLowerCase() } }
    : scoutId
      ? { scoutId: { $eq: String(scoutId).toUpperCase() } }
      : identifier!.includes('@')
        ? { email: { $eq: String(identifier!).toLowerCase() } }
        : { scoutId: { $eq: String(identifier!).toUpperCase() } };

  const user = await User.findOne(lookupQuery).select('+password');
  if (!user) {
    throw ApiError.unauthorized('Invalid credentials');
  }

  if (!user.isActive) {
    throw ApiError.forbidden('Your account has been deactivated. Contact a Scout Leader.');
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw ApiError.unauthorized('Invalid credentials');
  }

  if (role) {
    const requestedRole = normalizeRole(role);
    if (!requestedRole || user.role !== requestedRole) {
      throw ApiError.forbidden('Selected role does not match this account');
    }
  }

  user.lastLoginAt = new Date();
  await user.save();

  const session = await createSessionAndToken(req, res, user, 'local');

  sendResponse(res, 200, 'Login successful', {
    token: session.token,
    session: { id: session.sessionId, expiresAt: session.expiresAt },
    user: sanitizeUser(user),
  });
});

export const startGoogleOAuth = asyncHandler(async (req: Request, res: Response) => {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    const msg = encodeURIComponent(
      'Google OAuth is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in backend/.env and restart the backend.',
    );
    res.redirect(`${env.FRONTEND_URL}/login?oauth_error=${msg}`);
    return;
  }

  const nonce = crypto.randomBytes(16).toString('hex');
  const requestedRole = typeof req.query.role === 'string' ? req.query.role.trim() : '';
  const statePayload = Buffer.from(JSON.stringify({ nonce, role: requestedRole })).toString('base64url');

  res.cookie(OAUTH_STATE_COOKIE, nonce, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    maxAge: 10 * 60 * 1000,
    path: '/',
  });

  const client = createOAuthClient();
  const url = client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'select_account',
    scope: ['openid', 'email', 'profile'],
    state: statePayload,
  });

  res.redirect(url);
});

export const googleOAuthCallback = asyncHandler(async (req: Request, res: Response) => {
  const redirectError = (message: string) => {
    res.clearCookie(OAUTH_STATE_COOKIE, { path: '/' });
    res.redirect(`${env.FRONTEND_URL}/login?oauth_error=${encodeURIComponent(message)}`);
  };

  if (typeof req.query.error === 'string') {
    redirectError('Google sign-in was cancelled or denied.');
    return;
  }

  const code = typeof req.query.code === 'string' ? req.query.code : '';
  const rawState = typeof req.query.state === 'string' ? req.query.state : '';
  if (!code || !rawState) {
    redirectError('Missing Google OAuth authorization code or state.');
    return;
  }

  const cookieNonce = readCookieValue(req.headers.cookie, OAUTH_STATE_COOKIE);
  let parsedState: { nonce?: string; role?: string } = {};
  try {
    parsedState = JSON.parse(Buffer.from(rawState, 'base64url').toString('utf8')) as {
      nonce?: string;
      role?: string;
    };
  } catch {
    redirectError('Invalid Google OAuth state parameter.');
    return;
  }

  if (!cookieNonce || parsedState.nonce !== cookieNonce) {
    redirectError('Google OAuth session state expired. Please try again.');
    return;
  }
  res.clearCookie(OAUTH_STATE_COOKIE, { path: '/' });

  try {
    const client = createOAuthClient();
    const { tokens } = await client.getToken(code);
    if (!tokens.id_token) {
      redirectError('Google did not return an ID token.');
      return;
    }
    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token,
      audience: env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload) {
      redirectError('Unable to verify Google account profile.');
      return;
    }
    const user = await resolveOrCreateGoogleUser(payload, parsedState.role || undefined);
    await createSessionAndToken(req, res, user, 'google');
    const target = user.role === 'admin' || user.role === 'scouter_leader' ? '/admin' : '/dashboard';
    res.redirect(`${env.FRONTEND_URL}${target}`);
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Google OAuth sign-in failed.';
    redirectError(msg);
  }
});

export const googleLogin = asyncHandler(async (req: Request, res: Response) => {
  if (!env.GOOGLE_CLIENT_ID) {
    throw new ApiError(
      503,
      'Google OAuth is not configured. Set GOOGLE_CLIENT_ID in backend/.env.',
    );
  }

  const { credential, role } = req.body as z.infer<typeof googleLoginSchema>;

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: env.GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch {
    throw ApiError.unauthorized('Invalid or expired Google sign-in token');
  }

  if (!payload) {
    throw ApiError.unauthorized('Google account email could not be verified');
  }

  const user = await resolveOrCreateGoogleUser(payload, role);
  const session = await createSessionAndToken(req, res, user, 'google');

  sendResponse(res, 200, 'Google login successful', {
    token: session.token,
    session: { id: session.sessionId, expiresAt: session.expiresAt },
    user: sanitizeUser(user),
  });
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  if (req.user?.sessionId) {
    await Session.findOneAndUpdate(
      { sessionId: req.user.sessionId, user: req.user.userId },
      { $set: { isActive: false } },
    );
  }
  clearSessionCookie(res);
  sendResponse(res, 200, 'Logged out successfully', null);
});

export const logoutAll = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  await Session.updateMany({ user: req.user.userId, isActive: true }, { $set: { isActive: false } });
  clearSessionCookie(res);
  sendResponse(res, 200, 'All active sessions revoked', null);
});

export const listSessions = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const sessions = await Session.find({
    user: req.user.userId,
    isActive: true,
    expiresAt: { $gt: new Date() },
  }).sort({ lastActiveAt: -1 });

  const data = sessions.map((s) => ({
    sessionId: s.sessionId,
    provider: s.provider,
    userAgent: s.userAgent,
    ipAddress: s.ipAddress,
    lastActiveAt: s.lastActiveAt,
    expiresAt: s.expiresAt,
    createdAt: s.createdAt,
    isCurrent: s.sessionId === req.user!.sessionId,
  }));

  sendResponse(res, 200, 'Active sessions retrieved successfully', data);
});

export const revokeSession = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const sessionId = String(req.params.sessionId);
  const updated = await Session.findOneAndUpdate(
    { sessionId, user: req.user.userId, isActive: true },
    { $set: { isActive: false } },
    { returnDocument: 'after' },
  );
  if (!updated) {
    throw ApiError.notFound('Session not found');
  }
  if (sessionId === req.user.sessionId) {
    clearSessionCookie(res);
  }
  sendResponse(res, 200, 'Session revoked successfully', null);
});
