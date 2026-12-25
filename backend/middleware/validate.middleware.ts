import { NextFunction, Request, Response } from 'express';
import { ZodType } from 'zod';
import { ApiError } from '../utils/apiError.util';

export interface RequestValidationSchema {
  body?: ZodType;
  params?: ZodType;
  query?: ZodType;
}

export function validate(schema: RequestValidationSchema | ZodType) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const schemas: RequestValidationSchema =
      'parse' in schema ? { body: schema } : schema;

    const details: Array<{ target: string; path: string; message: string }> = [];

    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (!result.success) {
        for (const issue of result.error.issues) {
          details.push({
            target: 'params',
            path: issue.path.join('.'),
            message: issue.message,
          });
        }
      } else {
        req.params = result.data as Request['params'];
      }
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (!result.success) {
        for (const issue of result.error.issues) {
          details.push({
            target: 'query',
            path: issue.path.join('.'),
            message: issue.message,
          });
        }
      }
    }

    if (schemas.body) {
      const result = schemas.body.safeParse(req.body);
      if (!result.success) {
        for (const issue of result.error.issues) {
          details.push({
            target: 'body',
            path: issue.path.join('.'),
            message: issue.message,
          });
        }
      } else {
        req.body = result.data;
      }
    }

    if (details.length > 0) {
      next(ApiError.badRequest('Validation failed', details));
      return;
    }

    next();
  };
}
