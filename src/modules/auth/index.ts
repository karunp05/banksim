import type { FeatureModule } from '../../common/module.js';
import { createAuthRouter } from './auth.routes.js';

/** auth module – IMPLEMENTED: client-credentials token endpoint and JWT access tokens. */
export const authModule: FeatureModule = {
  name: 'auth',
  basePath: '/auth',
  status: 'implemented',
  description: 'Client-credentials authentication and JWT access tokens.',
  createRouter: createAuthRouter,
};

// Public API for other modules.
export { createRequireAuth, getAuth } from './require-auth.js';
export type { AccessTokenClaims } from './access-token.js';
export { hashClientSecret } from './client-secret.js';
