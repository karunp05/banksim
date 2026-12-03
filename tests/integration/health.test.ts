import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { getConfig } from '../../src/config/env.js';
import { checkDatabase, createPrismaClient } from '../../src/database/prisma.js';
import { buildTestApp } from '../fixtures/app.js';

describe('GET /health', () => {
  it('returns 200 with service metadata', async () => {
    const res = await request(buildTestApp()).get('/health');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body).toMatchObject({ status: 'ok', service: 'banksim' });
    expect(typeof res.body.version).toBe('string');
    expect(typeof res.body.uptimeSeconds).toBe('number');
    expect(Number.isNaN(Date.parse(String(res.body.timestamp)))).toBe(false);
  });

  it('does not depend on the database', async () => {
    const app = buildTestApp({ checkDatabase: () => Promise.reject(new Error('db down')) });
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
  });
});

describe('GET /ready', () => {
  const prisma = createPrismaClient(getConfig().DATABASE_URL);
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('returns 200 when the real (test) SQLite database is reachable', async () => {
    const app = buildTestApp({ checkDatabase: () => checkDatabase(prisma) });
    const res = await request(app).get('/ready');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'ready', checks: { database: 'ok' } });
  });

  it('returns 503 when the database check fails', async () => {
    const app = buildTestApp({ checkDatabase: () => Promise.reject(new Error('db down')) });
    const res = await request(app).get('/ready');
    expect(res.status).toBe(503);
    expect(res.body).toMatchObject({ status: 'not_ready', checks: { database: 'error' } });
  });
});
