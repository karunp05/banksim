import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

// Prisma 7 keeps connection details here instead of in schema.prisma.
// DATABASE_URL is resolved from the environment (.env locally, real env vars in Docker/CI).
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
});
