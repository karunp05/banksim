import { execSync } from 'node:child_process';
import { rmSync } from 'node:fs';

const TEST_DATABASE_URL = 'file:./data/test.db';

/**
 * Recreate the test database from the committed migrations before the suite runs.
 * This also proves the migrations apply cleanly to an empty database.
 */
export default function setup(): void {
  for (const suffix of ['', '-journal', '-wal', '-shm']) {
    rmSync(`data/test.db${suffix}`, { force: true });
  }
  execSync('npx prisma migrate deploy', {
    stdio: 'pipe',
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
  });
}
