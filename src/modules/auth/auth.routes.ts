import { Router } from 'express';
import type { ModuleContext } from '../../common/module.js';
import { validate } from '../../middleware/validate.js';
import { createAuthController } from './auth.controller.js';
import { tokenRequestSchema } from './auth.schemas.js';
import { createAuthService } from './auth.service.js';

/** Routes mounted at /api/v1/auth */
export function createAuthRouter(context: ModuleContext): Router {
  const controller = createAuthController(createAuthService(context));
  const router = Router();

  router.post('/token', validate({ body: tokenRequestSchema }), controller.issueToken);

  return router;
}
