import express, { type Express } from 'express';
import type { Logger } from 'pino';
import { pinoHttp } from 'pino-http';
import type { FeatureModule, ModuleContext } from './common/module.js';
import { errorHandler } from './middleware/error-handler.js';
import { notFound } from './middleware/not-found.js';
import { traceId } from './middleware/trace-id.js';
import { featureModules } from './modules/index.js';
import { healthRouter, type ReadinessCheck } from './routes/health.routes.js';
import { v1Router } from './routes/v1.js';

export interface AppDependencies {
  logger: Logger;
  checkDatabase: ReadinessCheck;
  /** Dependencies passed to feature modules (database, config). */
  context: ModuleContext;
  modules?: readonly FeatureModule[];
}

/**
 * Build the Express application. Does not listen on a port, so tests can use
 * it directly with Supertest and inject fake dependencies.
 */
export function createApp(deps: AppDependencies): Express {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(traceId);
  app.use(
    pinoHttp({
      logger: deps.logger,
      genReqId: (req) => req.id,
      customLogLevel: (_req, res, err) => {
        if (err || res.statusCode >= 500) return 'error';
        if (res.statusCode >= 400) return 'warn';
        return 'info';
      },
      autoLogging: { ignore: (req) => req.url === '/health' },
    }),
  );
  app.use(express.json({ limit: '1mb' }));

  app.use(healthRouter({ database: deps.checkDatabase }));
  app.use('/api/v1', v1Router(deps.modules ?? featureModules, deps.context));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
