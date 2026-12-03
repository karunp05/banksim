import { pino } from 'pino';
import { createApp, type AppDependencies } from '../../src/app.js';
import { getConfig } from '../../src/config/env.js';
import { createPrismaClient } from '../../src/database/prisma.js';

/** Silent logger for tests. */
export const testLogger = pino({ level: 'silent' });

/** Test configuration (values come from vitest.config.ts `test.env`). */
export const testConfig = getConfig();

/** Prisma client bound to the test database (data/test.db, rebuilt by global setup). */
export const testPrisma = createPrismaClient(testConfig.DATABASE_URL);

/** Build an app with healthy defaults; override any dependency per test. */
export function buildTestApp(overrides: Partial<AppDependencies> = {}) {
  return createApp({
    logger: testLogger,
    checkDatabase: () => Promise.resolve(),
    context: { prisma: testPrisma, config: testConfig },
    ...overrides,
  });
}
