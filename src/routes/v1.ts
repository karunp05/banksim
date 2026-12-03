import { Router } from 'express';
import type { FeatureModule, ModuleContext } from '../common/module.js';
import { appInfo } from '../config/app-info.js';

/**
 * /api/v1 router. Mounts only modules whose status is 'implemented';
 * planned modules are listed in GET /api/v1 but expose no endpoints.
 */
export function v1Router(modules: readonly FeatureModule[], context: ModuleContext): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    res.json({
      name: appInfo.name,
      apiVersion: appInfo.apiVersion,
      version: appInfo.version,
      modules: modules.map(({ name, basePath, status, description }) => ({
        name,
        basePath: `/api/v1${basePath}`,
        status,
        description,
      })),
    });
  });

  for (const module of modules) {
    if (module.status === 'implemented') {
      router.use(module.basePath, module.createRouter(context));
    }
  }

  return router;
}
