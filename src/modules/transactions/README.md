# Module: transactions

**Status:** PLANNED – no endpoints are mounted yet. `GET /api/v1` lists this module as `planned`.

Transaction history and account statements.

## Planned endpoints

| Method | Path                                   | Purpose                                                               |
| ------ | -------------------------------------- | --------------------------------------------------------------------- |
| `GET`  | `/api/v1/transactions`                 | Statement for an account and date range (accountId, fromDate, toDate) |
| `GET`  | `/api/v1/transactions/{transactionId}` | Get a single transaction                                              |

These are also documented in `openapi/banksim.yaml` (tagged `Planned`, `x-status: planned`) and as
`[PLANNED]` requests in the Postman collection.

## Implementing this module

Follow the standard module layout (see `docs/ARCHITECTURE.md`):

```
transactions/
  index.ts                 # FeatureModule export; set status: 'implemented' when ready
  transactions.routes.ts         # Express router: wires validate() + controller handlers
  transactions.controller.ts     # HTTP mapping only (req → service → res)
  transactions.service.ts        # Business rules; no Express types here
  transactions.repository.ts     # Prisma access (optional for simple modules)
  transactions.schemas.ts        # Zod request/response schemas (+ inferred types)
```

Checklist:

1. Agree the API contract first: update `openapi/banksim.yaml` (remove `x-status: planned`).
2. Add/adjust Prisma models and create a migration (`npm run db:migrate -- --name <change>`).
3. Write tests first in `tests/unit` and `tests/integration`.
4. Implement schemas → service → controller → routes; set `status: 'implemented'`.
5. Update the Postman requests in the matching collection folder (drop the `[PLANNED]` prefix, add tests).
6. Run `npm run verify` and `npm run postman:lint`.
