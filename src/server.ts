import type { Server } from 'node:http';
import { createApp } from './app.js';
import { createLogger } from './common/logger.js';
import { ConfigError, getConfig } from './config/env.js';
import { checkDatabase, createPrismaClient } from './database/prisma.js';

const SHUTDOWN_TIMEOUT_MS = 10_000;

function main(): void {
  const config = getConfig();
  const logger = createLogger(config);
  const prisma = createPrismaClient(config.DATABASE_URL);

  const app = createApp({
    logger,
    checkDatabase: () => checkDatabase(prisma),
    context: { prisma, config },
  });

  const server: Server = app.listen(config.PORT, config.HOST, () => {
    logger.info(
      { host: config.HOST, port: config.PORT, env: config.NODE_ENV },
      `BankSim listening on http://localhost:${config.PORT}`,
    );
  });

  let shuttingDown = false;
  const shutdown = (signal: string): void => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, 'Shutting down gracefully');

    const forceExit = setTimeout(() => {
      logger.error('Graceful shutdown timed out; forcing exit');
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS);
    forceExit.unref();

    server.close((err) => {
      void prisma.$disconnect().finally(() => {
        if (err) logger.error({ err }, 'Error while closing HTTP server');
        process.exit(err ? 1 : 0);
      });
    });
  };

  process.on('SIGINT', () => {
    shutdown('SIGINT');
  });
  process.on('SIGTERM', () => {
    shutdown('SIGTERM');
  });
  process.on('unhandledRejection', (reason) => {
    logger.error({ err: reason }, 'Unhandled promise rejection');
  });
}

try {
  main();
} catch (err: unknown) {
  // Logger may not exist yet (e.g. config error), so fall back to stderr.
  const message = err instanceof ConfigError ? err.message : String(err);
  process.stderr.write(`BankSim failed to start: ${message}\n`);
  process.exit(1);
}
