import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.config';
import { ApiError } from '../utils/apiError.util';

interface TurnstileVerifyResponse {
  success: boolean;
  'error-codes'?: string[];
}

export async function verifyTurnstile(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const honeypot = typeof body.website === 'string' ? body.website.trim() : '';
  if (honeypot.length > 0) {
    next(ApiError.badRequest('Submission rejected'));
    return;
  }

  if (!env.TURNSTILE_SECRET_KEY) {
    next();
    return;
  }

  const token = typeof body.turnstileToken === 'string' ? body.turnstileToken.trim() : '';
  if (!token) {
    next(ApiError.badRequest('Please complete the bot verification check'));
    return;
  }

  try {
    const formData = new URLSearchParams();
    formData.set('secret', env.TURNSTILE_SECRET_KEY);
    formData.set('response', token);
    if (req.ip) {
      formData.set('remoteip', req.ip);
    }

    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formData.toString(),
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      next(new ApiError(502, 'Unable to verify bot check right now'));
      return;
    }

    const result = (await response.json()) as TurnstileVerifyResponse;
    if (!result.success) {
      next(ApiError.forbidden('Bot verification failed. Please refresh and try again.'));
      return;
    }

    next();
  } catch {
    next(new ApiError(502, 'Unable to verify bot check right now'));
  }
}
