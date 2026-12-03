/**
 * Seed fictional reference data. Idempotent: safe to run repeatedly.
 * All banks, people and account numbers are fictional.
 *
 * Demo API client secrets are NOT stored in source control: set SEED_CLIENT_SECRET
 * in .env, or a random secret is generated and printed once.
 */
import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { createPrismaClient } from '../src/database/prisma.js';
import { hashClientSecret } from '../src/modules/auth/client-secret.js';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL is not set (copy .env.example to .env)');

const prisma = createPrismaClient(databaseUrl);

const banks = [
  {
    code: 'AURB',
    name: 'Aurora Federal Bank',
    routingPrefix: 'AURB0',
    countryCode: 'IN',
    defaultCurrency: 'INR',
    clientId: 'aurora-demo-client',
    accounts: [
      {
        accountNumber: '100000000001',
        accountName: 'Asha Demo Traders',
        accountType: 'CURRENT',
        balance: 2_500_000_00n,
      },
      {
        accountNumber: '100000000002',
        accountName: 'Ravi Sample',
        accountType: 'SAVINGS',
        balance: 75_000_00n,
      },
    ],
  },
  {
    code: 'MRDN',
    name: 'Meridian Trust Bank',
    routingPrefix: 'MRDN0',
    countryCode: 'IN',
    defaultCurrency: 'INR',
    clientId: 'meridian-demo-client',
    accounts: [
      {
        accountNumber: '200000000001',
        accountName: 'Northwind Fictional Pvt Ltd',
        accountType: 'CURRENT',
        balance: 10_000_000_00n,
      },
    ],
  },
] as const;

async function main(): Promise<void> {
  const providedSecret = process.env.SEED_CLIENT_SECRET?.trim();
  const clientSecret = providedSecret || randomBytes(24).toString('base64url');

  for (const bank of banks) {
    const savedBank = await prisma.bank.upsert({
      where: { code: bank.code },
      update: { name: bank.name },
      create: {
        code: bank.code,
        name: bank.name,
        routingPrefix: bank.routingPrefix,
        countryCode: bank.countryCode,
        defaultCurrency: bank.defaultCurrency,
      },
    });

    await prisma.apiClient.upsert({
      where: { clientId: bank.clientId },
      update: { clientSecretHash: await hashClientSecret(clientSecret) },
      create: {
        clientId: bank.clientId,
        clientSecretHash: await hashClientSecret(clientSecret),
        name: `${bank.name} demo client`,
        scopes: 'accounts:read beneficiaries:write payments:write transactions:read',
        bankId: savedBank.id,
      },
    });

    for (const account of bank.accounts) {
      await prisma.account.upsert({
        where: { accountNumber: account.accountNumber },
        update: {},
        create: {
          bankId: savedBank.id,
          accountNumber: account.accountNumber,
          accountName: account.accountName,
          accountType: account.accountType,
          currency: bank.defaultCurrency,
          balanceMinor: account.balance,
          availableBalanceMinor: account.balance,
        },
      });
    }
  }

  const counts = {
    banks: await prisma.bank.count(),
    apiClients: await prisma.apiClient.count(),
    accounts: await prisma.account.count(),
  };
  console.log('Seed complete:', counts);
  console.log('Demo client IDs:', banks.map((b) => b.clientId).join(', '));
  if (!providedSecret) {
    console.log(
      `Generated demo client secret (shown once; set SEED_CLIENT_SECRET in .env to choose your own): ${clientSecret}`,
    );
  }
}

main()
  .catch((err: unknown) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => {
    void prisma.$disconnect();
  });
