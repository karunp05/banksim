import { Router } from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildTestApp } from '../fixtures/app.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

describe('X-Request-Id correlation', () => {
  it('generates a UUID when the caller sends none', async () => {
    const res = await request(buildTestApp()).get('/health');
    expect(res.headers['x-request-id']).toMatch(UUID);
  });

  it('echoes a safe caller-supplied ID', async () => {
    const res = await request(buildTestApp()).get('/health').set('X-Request-Id', 'postman-run-42');
    expect(res.headers['x-request-id']).toBe('postman-run-42');
  });

  it('replaces an unsafe caller-supplied ID', async () => {
    const res = await request(buildTestApp())
      .get('/health')
      .set('X-Request-Id', 'bad id with spaces <script>');
    expect(res.headers['x-request-id']).toMatch(UUID);
  });
});

describe('GET /api/v1', () => {
  it('lists every feature module with its status', async () => {
    const res = await request(buildTestApp()).get('/api/v1');
    expect(res.status).toBe(200);
    expect(res.body.apiVersion).toBe('v1');
    const modules = res.body.modules as { name: string; status: string }[];
    expect(modules.map((m) => m.name)).toEqual([
      'auth',
      'banks',
      'accounts',
      'beneficiaries',
      'payments',
      'bulk-payments',
      'transactions',
      'simulator',
      'callbacks',
    ]);
    const implemented = modules.filter((m) => m.status === 'implemented').map((m) => m.name);
    expect(implemented).toEqual(['auth']);
    expect(modules.filter((m) => m.status === 'planned')).toHaveLength(8);
  });

  it('does not expose planned endpoints', async () => {
    const res = await request(buildTestApp()).post('/api/v1/payments').send({});
    expect(res.status).toBe(404);
  });
});

describe('error envelope', () => {
  it('returns NOT_FOUND with the trace ID for unknown routes', async () => {
    const res = await request(buildTestApp()).get('/does-not-exist').set('X-Request-Id', 'trace-1');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'Route GET /does-not-exist does not exist',
        traceId: 'trace-1',
      },
    });
  });

  it('returns INVALID_JSON for a malformed JSON body', async () => {
    const res = await request(buildTestApp())
      .post('/api/v1/anything')
      .set('Content-Type', 'application/json')
      .send('{"amount": ');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
    expect(res.body.error.traceId).toMatch(UUID);
  });

  it('hides internal error details behind INTERNAL_ERROR', async () => {
    const res = await request(
      buildTestApp({
        checkDatabase: () => Promise.resolve(),
        modules: [
          {
            name: 'boom',
            basePath: '/boom',
            status: 'implemented',
            description: 'test-only module that throws',
            createRouter: () =>
              Router().get('/', () => {
                throw new Error('secret internal detail');
              }),
          },
        ],
      }),
    ).get('/api/v1/boom');
    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe('INTERNAL_ERROR');
    expect(JSON.stringify(res.body)).not.toContain('secret internal detail');
  });
});
