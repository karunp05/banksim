import type { ErrorRequestHandler, Request } from 'express';
import { ZodError } from 'zod';
import { AppError, ErrorCode, ValidationError } from '../common/errors.js';

export interface ErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
    traceId: string;
  };
}

interface HttpParserError {
  type?: string;
  status?: number;
}

function isParserError(err: unknown): err is HttpParserError {
  return typeof err === 'object' && err !== null && 'type' in err && 'status' in err;
}

function toAppError(err: unknown): AppError {
  if (err instanceof AppError) return err;

  if (err instanceof ZodError) {
    return new ValidationError(
      err.issues.map((issue) => ({
        location: 'body',
        path: issue.path.join('.'),
        message: issue.message,
      })),
    );
  }

  // Errors raised by express.json() (body-parser)
  if (isParserError(err)) {
    if (err.type === 'entity.parse.failed') {
      return new AppError(400, ErrorCode.INVALID_JSON, 'Request body is not valid JSON');
    }
    if (err.type === 'entity.too.large') {
      return new AppError(413, ErrorCode.PAYLOAD_TOO_LARGE, 'Request body is too large');
    }
  }

  return new AppError(500, ErrorCode.INTERNAL_ERROR, 'An unexpected error occurred');
}

/** Central error handler: always responds with the standard error envelope. */
export const errorHandler: ErrorRequestHandler = (err, req: Request, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  const appError = toAppError(err);

  if (appError.statusCode >= 500) {
    req.log.error({ err }, 'Unhandled error');
  } else {
    req.log.warn({ code: appError.code, statusCode: appError.statusCode }, appError.message);
  }

  const body: ErrorBody = {
    error: {
      code: appError.code,
      message: appError.message,
      ...(appError.details === undefined ? {} : { details: appError.details }),
      // trace-id middleware always assigns a string; guard anyway for type-safety.
      traceId: typeof req.id === 'string' ? req.id : 'unknown',
    },
  };

  res.status(appError.statusCode).json(body);
};
