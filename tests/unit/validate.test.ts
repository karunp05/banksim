import type { NextFunction, Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { ValidationError } from '../../src/common/errors.js';
import { getValidated, validate } from '../../src/middleware/validate.js';

function run(schemas: Parameters<typeof validate>[0], req: Partial<Request>) {
  const res = { locals: {} } as unknown as Response;
  const next = vi.fn<(err?: unknown) => void>();
  validate(schemas)(req as Request, res, next as NextFunction);
  return { res, next };
}

const bodySchema = z.object({ amount: z.number().positive(), currency: z.string().length(3) });

describe('validate middleware', () => {
  it('passes parsed data through and calls next() with no error', () => {
    const { res, next } = run(
      { body: bodySchema, query: z.object({ page: z.coerce.number().default(1) }) },
      { body: { amount: 10, currency: 'INR' }, query: {} },
    );
    expect(next).toHaveBeenCalledWith();
    expect(getValidated(res)).toEqual({
      body: { amount: 10, currency: 'INR' },
      query: { page: 1 },
    });
  });

  it('collects issues from every request part into one ValidationError', () => {
    const { next } = run(
      { body: bodySchema, params: z.object({ id: z.uuid() }) },
      { body: { amount: -1 }, params: { id: 'not-a-uuid' } },
    );
    const error = next.mock.calls[0]?.[0] as ValidationError;
    expect(error).toBeInstanceOf(ValidationError);
    const details = error.details as { location: string; path: string }[];
    expect(details.map((d) => `${d.location}:${d.path}`)).toEqual(
      expect.arrayContaining(['params:id', 'body:amount', 'body:currency']),
    );
  });
});
