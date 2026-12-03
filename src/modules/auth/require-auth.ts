import type { RequestHandler, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from '../../common/errors.js';
import { type AccessTokenClaims, verifyAccessToken } from './access-token.js';

/**
 * Build the auth middleware for protected routes. Other modules use it like:
 *
 *   const requireAuth = createRequireAuth(context.config.JWT_SECRET);
 *   router.get('/', requireAuth('accounts:read'), controller.list);
 *   const { clientId, bankId } = getAuth(res);
 *
 * - Missing/invalid/expired token → 401 UNAUTHORIZED (+ WWW-Authenticate: Bearer)
 * - Valid token without every required scope → 403 FORBIDDEN
 */
export function createRequireAuth(jwtSecret: string) {
  return (...requiredScopes: string[]): RequestHandler =>
    (req, res, next) => {
      const header = req.headers.authorization;
      const match = header ? /^Bearer\s+(\S+)$/i.exec(header) : null;

      try {
        if (!match?.[1]) throw new UnauthorizedError('Missing Bearer access token');
        const claims = verifyAccessToken(match[1], jwtSecret);

        const missing = requiredScopes.filter((scope) => !claims.scopes.includes(scope));
        if (missing.length > 0) {
          throw new ForbiddenError(`Access token lacks required scope: ${missing.join(' ')}`);
        }

        res.locals.auth = claims;
        next();
      } catch (err) {
        if (err instanceof UnauthorizedError) {
          res.setHeader('WWW-Authenticate', 'Bearer realm="banksim"');
        }
        next(err);
      }
    };
}

/** Claims of the authenticated caller; only valid after requireAuth() ran. */
export function getAuth(res: Response): AccessTokenClaims {
  return res.locals.auth as AccessTokenClaims;
}
