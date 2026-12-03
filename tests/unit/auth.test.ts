import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { describe, expect, it, vi } from 'vitest';
import { durationToSeconds } from '../../src/common/duration.js';
import { ForbiddenError, UnauthorizedError } from '../../src/common/errors.js';
import {
  parseScopes,
  signAccessToken,
  verifyAccessToken,
} from '../../src/modules/auth/access-token.js';
import { hashClientSecret, verifyClientSecret } from '../../src/modules/auth/client-secret.js';
import { createRequireAuth, getAuth } from '../../src/modules/auth/require-auth.js';

const SECRET = 'unit-test-jwt-secret-that-is-long-enough';
const claims = { clientId: 'client-a', bankId: 'bank-1', scopes: ['accounts:read'] };

describe('durationToSeconds', () => {
  it.each([
    ['30s', 30],
    ['15m', 900],
    ['1h', 3600],
    ['7d', 604_800],
  ])('%s → %i', (input, expected) => {
    expect(durationToSeconds(input)).toBe(expected);
  });

  it('rejects malformed durations', () => {
    expect(() => durationToSeconds('15 minutes')).toThrow(/Invalid duration/);
  });
});

describe('client secret hashing', () => {
  it('verifies the original secret and rejects others', async () => {
    const hash = await hashClientSecret('s3cret');
    expect(hash).toMatch(/^scrypt\$[\w-]+\$[\w-]+$/);
    expect(await verifyClientSecret('s3cret', hash)).toBe(true);
    expect(await verifyClientSecret('S3cret', hash)).toBe(false);
  });

  it('salts every hash differently', async () => {
    expect(await hashClientSecret('same')).not.toBe(await hashClientSecret('same'));
  });

  it('returns false for malformed stored hashes instead of throwing', async () => {
    expect(await verifyClientSecret('x', 'not-a-hash')).toBe(false);
    expect(await verifyClientSecret('x', 'scrypt$abc$short')).toBe(false);
  });
});

describe('access tokens', () => {
  it('round-trips claims', () => {
    const token = signAccessToken(claims, SECRET, 60);
    expect(verifyAccessToken(token, SECRET)).toEqual(claims);
  });

  it('rejects a token signed with another secret', () => {
    const token = signAccessToken(claims, 'another-secret-that-is-also-long-enough', 60);
    expect(() => verifyAccessToken(token, SECRET)).toThrow(UnauthorizedError);
  });

  it('reports expiry distinctly', () => {
    const token = jwt.sign({ bankId: 'b', scope: '' }, SECRET, {
      subject: 'c',
      issuer: 'banksim',
      audience: 'banksim-api',
      expiresIn: -10,
    });
    expect(() => verifyAccessToken(token, SECRET)).toThrow('Access token has expired');
  });

  it('rejects the "none" algorithm', () => {
    const unsigned = jwt.sign({ bankId: 'b', scope: '' }, '', {
      algorithm: 'none',
      subject: 'c',
      issuer: 'banksim',
      audience: 'banksim-api',
    });
    expect(() => verifyAccessToken(unsigned, SECRET)).toThrow(UnauthorizedError);
  });

  it('parses and de-duplicates scopes', () => {
    expect(parseScopes('  a:read  b:write a:read ')).toEqual(['a:read', 'b:write']);
  });
});

describe('requireAuth middleware', () => {
  const requireAuth = createRequireAuth(SECRET);

  function run(authorization: string | undefined, ...scopes: string[]) {
    const req = { headers: { authorization } } as unknown as Request;
    const setHeader = vi.fn();
    const res = { locals: {}, setHeader } as unknown as Response;
    const next = vi.fn<(err?: unknown) => void>();
    requireAuth(...scopes)(req, res, next as NextFunction);
    return { res, setHeader, error: next.mock.calls[0]?.[0] };
  }

  it('accepts a valid token with the required scope and exposes its claims', () => {
    const { res, error } = run(`Bearer ${signAccessToken(claims, SECRET, 60)}`, 'accounts:read');
    expect(error).toBeUndefined();
    expect(getAuth(res)).toEqual(claims);
  });

  it('returns 401 with WWW-Authenticate when the header is missing or malformed', () => {
    for (const header of [undefined, 'Basic abc', 'Bearer']) {
      const { setHeader, error } = run(header);
      expect(error).toBeInstanceOf(UnauthorizedError);
      expect(setHeader).toHaveBeenCalledWith('WWW-Authenticate', 'Bearer realm="banksim"');
    }
  });

  it('returns 403 when a required scope is missing', () => {
    const { error } = run(`Bearer ${signAccessToken(claims, SECRET, 60)}`, 'payments:write');
    expect(error).toBeInstanceOf(ForbiddenError);
  });
});
