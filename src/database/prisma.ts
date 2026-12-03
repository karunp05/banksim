import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaClient } from '../generated/prisma/client.js';

/** Resolve a `file:` SQLite URL to an absolute path relative to the working directory. */
export function sqliteFilePath(databaseUrl: string): string {
  return resolve(databaseUrl.replace(/^file:/, ''));
}

/**
 * Create a Prisma client backed by the better-sqlite3 driver adapter.
 * The database directory is created if missing (SQLite creates the file, not the folder).
 */
export function createPrismaClient(databaseUrl: string): PrismaClient {
  const filePath = sqliteFilePath(databaseUrl);
  mkdirSync(dirname(filePath), { recursive: true });
  const adapter = new PrismaBetterSqlite3({ url: `file:${filePath}` });
  return new PrismaClient({ adapter });
}

/** Lightweight connectivity probe used by GET /ready. Throws if the database is unreachable. */
export async function checkDatabase(prisma: PrismaClient): Promise<void> {
  await prisma.$queryRaw`SELECT 1`;
}

export type { PrismaClient };
