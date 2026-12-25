import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import multer from 'multer';
import { ZodError } from 'zod';
import { env } from '../config/env.config';
import { ApiError } from '../utils/apiError.util';

export function notFoundMiddleware(req: Request, _res: Response, next: NextFunction): void {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorMiddleware(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  let statusCode = 500;
  let message = 'Internal server error';
  let errors: unknown;

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    message = 'Validation failed';
    errors = err.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));
  } else if (err instanceof multer.MulterError) {
    statusCode = 400;
    message = err.message;
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid ${err.path}: ${String(err.value)}`;
  } else if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = 'Database validation failed';
    errors = Object.values(err.errors).map((item) => ({
      path: item.path,
      message: item.message,
    }));
  } else if (typeof err === 'object' && err !== null) {
    const maybeErr = err as { name?: string; code?: number; keyValue?: Record<string, unknown>; message?: string };
    if (maybeErr.code === 11000) {
      statusCode = 409;
      const fields = maybeErr.keyValue ? Object.keys(maybeErr.keyValue).join(', ') : 'field';
      message = `Duplicate value for ${fields}`;
    } else if (maybeErr.name === 'JsonWebTokenError') {
      statusCode = 401;
      message = 'Invalid authentication token';
    } else if (maybeErr.name === 'TokenExpiredError') {
      statusCode = 401;
      message = 'Authentication token has expired';
    } else if (maybeErr.message && env.NODE_ENV !== 'production') {
      message = maybeErr.message;
    }
  }

  const body: Record<string, unknown> = {
    success: false,
    message,
    data: null,
  };

  if (errors !== undefined) {
    body.errors = errors;
  }

  if (env.NODE_ENV === 'development' && err instanceof Error && statusCode === 500) {
    body.stack = err.stack;
  }

  res.status(statusCode).json(body);
}
