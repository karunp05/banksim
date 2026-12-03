import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { UnauthorizedError } from '../../common/errors.js';

const ISSUER = 'banksim';
const AUDIENCE = 'banksim-api';
const ALGORITHM = 'HS256';

/** What a verified access token tells us about the caller. */
export interface AccessTokenClaims {
  clientId: string;
  bankId: string;
  scopes: string[];
}

const payloadSchema = z.object({
  sub: z.string().min(1),
  bankId: z.string().min(1),
  scope: z.string(),
});

/** Split a space-separated scope string into a de-duplicated list. */
export function parseScopes(scope: string): string[] {
  return [...new Set(scope.split(/\s+/).filter(Boolean))];
}

export function signAccessToken(
  claims: AccessTokenClaims,
  secret: string,
  expiresInSeconds: number,
): string {
  return jwt.sign({ bankId: claims.bankId, scope: claims.scopes.join(' ') }, secret, {
    algorithm: ALGORITHM,
    subject: claims.clientId,
    issuer: ISSUER,
    audience: AUDIENCE,
    expiresIn: expiresInSeconds,
    jwtid: randomUUID(),
  });
}

/** Verify signature, algorithm, issuer, audience and expiry. Throws UnauthorizedError. */
export function verifyAccessToken(token: string, secret: string): AccessTokenClaims {
  let decoded: unknown;
  try {
    decoded = jwt.verify(token, secret, {
      algorithms: [ALGORITHM],
      issuer: ISSUER,
      audience: AUDIENCE,
    });
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      throw new UnauthorizedError('Access token has expired');
    }
    throw new UnauthorizedError('Access token is invalid');
  }

  const payload = payloadSchema.safeParse(decoded);
  if (!payload.success) throw new UnauthorizedError('Access token is invalid');

  return {
    clientId: payload.data.sub,
    bankId: payload.data.bankId,
    scopes: parseScopes(payload.data.scope),
  };
}
