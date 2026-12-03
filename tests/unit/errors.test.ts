import { describe, expect, it } from 'vitest';
import {
  AppError,
  ConflictError,
  ErrorCode,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from '../../src/common/errors.js';

describe('AppError hierarchy', () => {
  it.each([
    [new NotFoundError(), 404, ErrorCode.NOT_FOUND],
    [new UnauthorizedError(), 401, ErrorCode.UNAUTHORIZED],
    [new ConflictError('duplicate'), 409, ErrorCode.CONFLICT],
    [new ValidationError([]), 400, ErrorCode.VALIDATION_ERROR],
  ])('%s maps to %i / %s', (error, status, code) => {
    expect(error).toBeInstanceOf(AppError);
    expect(error.statusCode).toBe(status);
    expect(error.code).toBe(code);
  });

  it('keeps the subclass name for logging', () => {
    expect(new NotFoundError().name).toBe('NotFoundError');
  });

  it('carries validation details', () => {
    const details = [{ location: 'body' as const, path: 'amount', message: 'Required' }];
    expect(new ValidationError(details).details).toEqual(details);
  });
});
