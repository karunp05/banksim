import { Router } from 'express';
import { appInfo } from '../config/app-info.js';

export type ReadinessCheck = () => Promise<void>;

/**
 * GET /health – liveness: the process is up and serving HTTP. No dependencies checked.
 * GET /ready  – readiness: dependencies (database) are reachable. 503 when not ready.
 */
export function healthRouter(checks: { database: ReadinessCheck }): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: appInfo.service,
      version: appInfo.version,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  router.get('/ready', async (req, res) => {
    let database: 'ok' | 'error' = 'ok';
    try {
      await checks.database();
    } catch (err) {
      database = 'error';
      req.log.error({ err }, 'Readiness check failed: database');
    }
    const ready = database === 'ok';
    res.status(ready ? 200 : 503).json({
      status: ready ? 'ready' : 'not_ready',
      checks: { database },
      timestamp: new Date().toISOString(),
    });
  });

  return router;
}
