import type { RequestHandler } from 'express';
import { NotFoundError } from '../common/errors.js';

/** Catch-all for unmatched routes; forwards a NotFoundError to the error handler. */
export const notFound: RequestHandler = (req, _res, next) => {
  next(new NotFoundError(`Route ${req.method} ${req.path} does not exist`));
};
