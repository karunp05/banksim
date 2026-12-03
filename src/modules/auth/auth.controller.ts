import type { RequestHandler } from 'express';
import { getValidated } from '../../middleware/validate.js';
import type { TokenRequest } from './auth.schemas.js';
import type { AuthService } from './auth.service.js';

export function createAuthController(service: AuthService): { issueToken: RequestHandler } {
  return {
    issueToken: async (_req, res) => {
      const { body } = getValidated<{ body: TokenRequest }>(res);
      const token = await service.issueToken(body);
      // Tokens must never be cached by browsers or proxies (OAuth 2.0 RFC 6749 §5.1).
      res.set({ 'Cache-Control': 'no-store', Pragma: 'no-cache' }).status(200).json(token);
    },
  };
}
