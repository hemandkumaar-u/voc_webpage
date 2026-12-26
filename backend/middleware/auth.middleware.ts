import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.config';
import { Session, User } from '../models/user.model';
import { ApiError } from '../utils/apiError.util';
import { verifyAccessToken } from '../utils/jwt.util';
import { SectionType, UserRole } from './role.middleware';

export const SESSION_COOKIE_NAME = 'voc_session';

export interface AuthUser {
  id: string;
  userId: string;
  scoutId: string;
  name: string;
  email: string;
  role: UserRole;
  section?: SectionType;
  sessionId: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

function parseCookies(header?: string): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!header) {
    return cookies;
  }
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index === -1) {
      continue;
    }
    const key = part.slice(0, index).trim();
    const val = part.slice(index + 1).trim();
    if (key) {
      cookies[key] = decodeURIComponent(val);
    }
  }
  return cookies;
}

function extractToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const token = header.slice(7).trim();
    if (token.length > 0) {
      return token;
    }
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies[SESSION_COOKIE_NAME] || null;
}

export async function authMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const token = extractToken(req);
    if (!token) {
      next(ApiError.unauthorized('Authorization token is missing'));
      return;
    }

    const payload = verifyAccessToken(token);
    if (!payload.sessionId) {
      next(ApiError.unauthorized('Invalid session token'));
      return;
    }

    const [user, session] = await Promise.all([
      User.findById(payload.userId).select('scoutId name email role section isActive'),
      Session.findOne({
        sessionId: payload.sessionId,
        user: payload.userId,
        isActive: true,
        expiresAt: { $gt: new Date() },
      }),
    ]);

    if (!session) {
      next(ApiError.unauthorized('Session has expired or been revoked'));
      return;
    }

    if (!user || !user.isActive) {
      next(ApiError.unauthorized('User account is inactive or no longer exists'));
      return;
    }

    session.lastActiveAt = new Date();
    void session.save();

    req.user = {
      id: user._id.toString(),
      userId: user._id.toString(),
      scoutId: user.scoutId,
      name: user.name,
      email: user.email,
      role: user.role,
      section: user.section,
      sessionId: session.sessionId,
    };

    next();
  } catch (error) {
    next(error);
  }
}

export async function optionalAuthMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const token = extractToken(req);
  if (!token) {
    next();
    return;
  }

  try {
    const payload = verifyAccessToken(token);
    if (!payload.sessionId) {
      next();
      return;
    }
    const [user, session] = await Promise.all([
      User.findById(payload.userId).select('scoutId name email role section isActive'),
      Session.findOne({
        sessionId: payload.sessionId,
        user: payload.userId,
        isActive: true,
        expiresAt: { $gt: new Date() },
      }),
    ]);
    if (user && user.isActive && session) {
      req.user = {
        id: user._id.toString(),
        userId: user._id.toString(),
        scoutId: user.scoutId,
        name: user.name,
        email: user.email,
        role: user.role,
        section: user.section,
        sessionId: session.sessionId,
      };
    }
  } catch {
    req.user = undefined;
  }

  next();
}

export function verifySameOrigin(req: Request, _res: Response, next: NextFunction): void {
  const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);
  if (safeMethods.has(req.method.toUpperCase())) {
    next();
    return;
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    next();
    return;
  }

  const cookies = parseCookies(req.headers.cookie);
  if (!cookies[SESSION_COOKIE_NAME]) {
    next();
    return;
  }

  const originHeader =
    (typeof req.headers.origin === 'string' && req.headers.origin) ||
    (typeof req.headers.referer === 'string' && req.headers.referer) ||
    '';

  if (!originHeader) {
    next();
    return;
  }

  const allowedOrigins = new Set<string>([env.FRONTEND_URL.replace(/\/$/, '')]);
  if (env.CORS_ORIGIN !== '*') {
    for (const item of env.CORS_ORIGIN.split(',')) {
      const cleaned = item.trim().replace(/\/$/, '');
      if (cleaned) {
        allowedOrigins.add(cleaned);
      }
    }
  }

  try {
    const requestOrigin = new URL(originHeader).origin;
    const hostOrigin = `${req.protocol}://${req.get('host') || ''}`;
    if (allowedOrigins.has(requestOrigin) || requestOrigin === hostOrigin) {
      next();
      return;
    }
  } catch {
    next(ApiError.forbidden('Invalid request origin'));
    return;
  }

  next(ApiError.forbidden('Cross-origin state-changing request rejected'));
}
