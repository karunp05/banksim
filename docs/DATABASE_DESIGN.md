# Database Design

SQLite via Prisma 7 with the `better-sqlite3` driver adapter (ADR-0002). Schema: `prisma/schema.prisma`.
Migrations: `prisma/migrations/` (committed). The schema is a **foundation** and will evolve per module.

## Conventions

| Topic      | Rule                                                                                                |
| ---------- | --------------------------------------------------------------------------------------------------- |
| Keys       | UUID strings (`@default(uuid())`)                                                                   |
| Money      | `BigInt` minor units (`amountMinor`, `balanceMinor`); API exposes decimal strings. Never floats     |
| Currency   | ISO 4217 code per amount                                                                            |
| Enums      | SQLite has none: `String` columns, allowed values documented in schema comments and enforced by Zod |
| Timestamps | `createdAt` / `updatedAt` on mutable entities, UTC                                                  |
| Secrets    | Only hashes (`scrypt$salt$hash`) – never plain secrets                                              |
| JSON       | Stored as `String` (e.g. `Bank.simulatorConfig`) and validated with Zod on read                     |

## Entities (foundation)

```
Bank 1───* ApiClient
  │
  └──1───* Account 1───* Beneficiary
              │              │
              ├──1───* Payment *───1┘
              │          │
              └──1───* Transaction *───0..1 Payment
```

| Model         | Purpose                           | Key fields                                                                                  |
| ------------- | --------------------------------- | ------------------------------------------------------------------------------------------- |
| `Bank`        | Fictional bank                    | `code` (unique, e.g. AURB), `routingPrefix`, `defaultCurrency`, `status`, `simulatorConfig` |
| `ApiClient`   | API consumer (client credentials) | `clientId` (unique), `clientSecretHash`, `scopes`, `status`                                 |
| `Account`     | Customer account                  | `accountNumber` (unique), `accountType`, `balanceMinor`, `availableBalanceMinor`, `status`  |
| `Beneficiary` | Payee on a debit account          | unique (`accountId`, `accountNumber`, `routingCode`), `status`                              |
| `Payment`     | Individual payment                | `clientReference` (unique → idempotency), `amountMinor`, `mode`, `status`, `failureCode`    |
| `Transaction` | Ledger entry for statements       | `type` DEBIT/CREDIT, `amountMinor`, `balanceAfterMinor`, `valueDate`                        |

Planned additions (when their modules are built): `PaymentOtp` (hashed OTP, attempts, expiry),
`BulkPaymentBatch` + item link on `Payment`, `CallbackSubscription`, `CallbackDelivery`,
`SimulatorScenario` (or `Bank.simulatorConfig` JSON), and an `IdempotencyKey` table if header-based idempotency
needs to span endpoints.

## Seed data (`npm run db:seed`)

Idempotent upserts of fictional data:

- Banks: **Aurora Federal Bank** (`AURB`), **Meridian Trust Bank** (`MRDN`)
- API clients: `aurora-demo-client`, `meridian-demo-client` (secret from `SEED_CLIENT_SECRET` or generated and printed once)
- Accounts: `100000000001`, `100000000002` (AURB), `200000000001` (MRDN)

## Workflow

```bash
# change prisma/schema.prisma, then:
npm run db:migrate -- --name <describe_change>   # creates + applies a migration, regenerates client
npm run db:deploy                                 # apply committed migrations (CI/Docker/other machines)
npm run db:seed
```

⚠ `npx prisma migrate reset` deletes all data – ask before running it (CLAUDE.md).

## Test database

`tests/global-setup.ts` deletes `data/test.db` and runs `prisma migrate deploy` before the suite, which also
proves the committed migrations apply cleanly to an empty database.

## SQLite limitations to remember

- Single writer at a time; fine for a simulator, not for horizontal scaling.
- `BigInt` values need explicit conversion before `JSON.stringify` (do this in response mappers).
- No native enums or JSON column type (see conventions above).
