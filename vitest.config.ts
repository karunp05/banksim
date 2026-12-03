import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    globalSetup: ['tests/global-setup.ts'],
    // Tests share one SQLite file, so run files sequentially to avoid lock contention.
    fileParallelism: false,
    env: {
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
      PORT: '0',
      DATABASE_URL: 'file:./data/test.db',
      JWT_SECRET: 'test-only-secret-value-that-is-at-least-32-chars',
      JWT_EXPIRES_IN: '5m',
    },
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/generated/**', 'src/server.ts'],
      reporter: ['text', 'html', 'lcov'],
    },
  },
});
