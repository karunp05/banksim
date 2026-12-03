import type { RequestHandler } from 'express';
import type { z } from 'zod';
import { ValidationError, type ValidationIssue } from '../common/errors.js';

export interface RequestSchemas {
  body?: z.ZodType;
  query?: z.ZodType;
  params?: z.ZodType;
}

export interface ValidatedRequestData {
  body?: unknown;
  query?: unknown;
  params?: unknown;
}

/**
 * Validate request parts with Zod. All failing parts are reported together.
 *
 * Parsed (coerced, defaulted) values are stored in `res.locals.validated`
 * because Express 5 exposes `req.query` as a read-only getter. `req.body` is
 * also replaced with the parsed body for convenience.
 *
 * Usage:
 *   router.post('/payments', validate({ body: createPaymentSchema }), controller.create)
 *   const { body } = getValidated<{ body: CreatePaymentInput }>(res)
 */
export function validate(schemas: RequestSchemas): RequestHandler {
  return (req, res, next) => {
    const issues: ValidationIssue[] = [];
    const validated: ValidatedRequestData = {};

    for (const location of ['params', 'query', 'body'] as const) {
      const schema = schemas[location];
      if (!schema) continue;
      const result = schema.safeParse(req[location]);
      if (result.success) {
        validated[location] = result.data;
      } else {
        for (const issue of result.error.issues) {
          issues.push({ location, path: issue.path.join('.'), message: issue.message });
        }
      }
    }

    if (issues.length > 0) {
      next(new ValidationError(issues));
      return;
    }

    if ('body' in validated) req.body = validated.body;
    res.locals.validated = validated;
    next();
  };
}

/** Typed accessor for data stored by `validate()`. */
// The type parameter intentionally lets callers declare the shape they validated.
// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters
export function getValidated<T extends ValidatedRequestData>(res: {
  locals: Record<string, unknown>;
}): T {
  return res.locals.validated as T;
}
