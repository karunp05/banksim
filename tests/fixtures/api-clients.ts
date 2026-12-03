import { randomUUID } from 'node:crypto';
import { hashClientSecret } from '../../src/modules/auth/client-secret.js';
import { testPrisma } from './app.js';

export const TEST_CLIENT_SECRET = 'test-client-secret-value';

/** Create a fictional bank + API client in the test database. Unique per call. */
export async function createTestApiClient(
  options: { scopes?: string; status?: 'ACTIVE' | 'DISABLED' } = {},
) {
  const suffix = randomUUID().slice(0, 8);
  const bank = await testPrisma.bank.create({
    data: {
      code: `T${suffix}`,
      name: `Test Bank ${suffix}`,
      routingPrefix: `TST${suffix}`,
      countryCode: 'IN',
      defaultCurrency: 'INR',
    },
  });
  return testPrisma.apiClient.create({
    data: {
      clientId: `test-client-${suffix}`,
      clientSecretHash: await hashClientSecret(TEST_CLIENT_SECRET),
      name: 'Test client',
      scopes: options.scopes ?? 'accounts:read payments:write',
      status: options.status ?? 'ACTIVE',
      bankId: bank.id,
    },
  });
}
