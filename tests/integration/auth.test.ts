import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { createTestApiClient, TEST_CLIENT_SECRET } from '../fixtures/api-clients.js';
import { buildTestApp, testConfig } from '../fixtures/app.js';

const TOKEN_URL = '/api/v1/auth/token';

describe('POST /api/v1/auth/token', () => {
  const app = buildTestApp();
  let clientId: string;
  let bankId: string;

  beforeAll(async () => {
    const client = await createTestApiClient({ scopes: 'accounts:read payments:write' });
    clientId = client.clientId;
    bankId = client.bankId;
  });

  it('issues a Bearer token with all granted scopes when no scope is requested', async () => {
    const res = await request(app)
      .post(TOKEN_URL)
      .send({ clientId, clientSecret: TEST_CLIENT_SECRET });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      accessToken: expect.any(String),
      tokenType: 'Bearer',
      expiresIn: 300, // JWT_EXPIRES_IN=5m in vitest.config.ts
      scope: 'accounts:read payments:write',
    });
    expect(res.headers['cache-control']).toBe('no-store');
  });

  it('signs a verifiable JWT carrying client, bank and scope claims', async () => {
    const res = await request(app)
      .post(TOKEN_URL)
      .send({ clientId, clientSecret: TEST_CLIENT_SECRET, scope: 'accounts:read' });

    const claims = jwt.verify(res.body.accessToken as string, testConfig.JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: 'banksim',
      audience: 'banksim-api',
    }) as jwt.JwtPayload;
    expect(claims.sub).toBe(clientId);
    expect(claims.bankId).toBe(bankId);
    expect(claims.scope).toBe('accounts:read');
    expect(claims.jti).toEqual(expect.any(String));
    expect((claims.exp ?? 0) - (claims.iat ?? 0)).toBe(300);
  });

  it('narrows the token to a requested subset of scopes', async () => {
    const res = await request(app)
      .post(TOKEN_URL)
      .send({ clientId, clientSecret: TEST_CLIENT_SECRET, scope: 'payments:write' });
    expect(res.status).toBe(200);
    expect(res.body.scope).toBe('payments:write');
  });

  it('rejects a wrong secret with 401 and a generic message', async () => {
    const res = await request(app).post(TOKEN_URL).send({ clientId, clientSecret: 'wrong-secret' });
    expect(res.status).toBe(401);
    expect(res.body.error).toMatchObject({
      code: 'UNAUTHORIZED',
      message: 'Invalid client credentials',
    });
  });

  it('rejects an unknown client with the same 401 (no client enumeration)', async () => {
    const res = await request(app)
      .post(TOKEN_URL)
      .send({ clientId: 'no-such-client', clientSecret: TEST_CLIENT_SECRET });
    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe('Invalid client credentials');
  });

  it('rejects a disabled client with 401', async () => {
    const disabled = await createTestApiClient({ status: 'DISABLED' });
    const res = await request(app)
      .post(TOKEN_URL)
      .send({ clientId: disabled.clientId, clientSecret: TEST_CLIENT_SECRET });
    expect(res.status).toBe(401);
  });

  it('returns 403 when a scope that was not granted is requested', async () => {
    const res = await request(app).post(TOKEN_URL).send({
      clientId,
      clientSecret: TEST_CLIENT_SECRET,
      scope: 'accounts:read beneficiaries:write',
    });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
    expect(res.body.error.message).toContain('beneficiaries:write');
  });

  it('returns 400 VALIDATION_ERROR listing every missing field', async () => {
    const res = await request(app).post(TOKEN_URL).send({});
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    const paths = (res.body.error.details as { path: string }[]).map((d) => d.path);
    expect(paths).toEqual(expect.arrayContaining(['clientId', 'clientSecret']));
  });

  it('returns 400 for a malformed scope string', async () => {
    const res = await request(app)
      .post(TOKEN_URL)
      .send({ clientId, clientSecret: TEST_CLIENT_SECRET, scope: 'ALL THE THINGS' });
    expect(res.status).toBe(400);
  });

  it('never echoes the client secret in error responses', async () => {
    const res = await request(app)
      .post(TOKEN_URL)
      .send({ clientId, clientSecret: 'super-secret-guess' });
    expect(JSON.stringify(res.body)).not.toContain('super-secret-guess');
  });
});
