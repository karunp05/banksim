import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';

export const TRACE_ID_HEADER = 'X-Request-Id';

// Accept caller-supplied IDs only if they are short and safe to log/echo.
const SAFE_TRACE_ID = /^[A-Za-z0-9._:-]{1,128}$/;

/** Return the caller's trace ID if it is safe, otherwise a new UUID. */
export function resolveTraceId(incoming: string | string[] | undefined): string {
  const candidate = Array.isArray(incoming) ? incoming[0] : incoming;
  return candidate && SAFE_TRACE_ID.test(candidate) ? candidate : randomUUID();
}

/**
 * Correlation ID middleware. Sets `req.id` (used by pino-http and the error
 * handler) and echoes the ID in the `X-Request-Id` response header.
 */
export const traceId: RequestHandler = (req, res, next) => {
  const id = resolveTraceId(req.headers['x-request-id']);
  req.id = id;
  res.setHeader(TRACE_ID_HEADER, id);
  next();
};
