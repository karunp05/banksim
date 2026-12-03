# Module: payments

**Status:** PLANNED – no endpoints are mounted yet. `GET /api/v1` lists this module as `planned`.

Individual payment initiation, OTP verification and status tracking.

## Planned endpoints

| Method | Path                                      | Purpose                                  |
| ------ | ----------------------------------------- | ---------------------------------------- |
| `POST` | `/api/v1/payments`                        | Initiate a payment (returns OTP_PENDING) |
| `POST` | `/api/v1/payments/{paymentId}/otp/verify` | Verify the OTP to authorise a payment    |
| `POST` | `/api/v1/payments/{paymentId}/otp/resend` | Resend the OTP                           |
| `GET`  | `/api/v1/payments/{paymentId}`            | Get payment details and status           |

These are also documented in `openapi/banksim.yaml` (tagged `Planned`, `x-status: planned`) and as
`[PLANNED]` requests in the Postman collection.

## Implementing this module

Follow the standard module layout (see `docs/ARCHITECTURE.md`):

```
payments/
  index.ts                 # FeatureModule export; set status: 'implemented' when ready
  payments.routes.ts         # Express router: wires validate() + controller handlers
  payments.controller.ts     # HTTP mapping only (req → service → res)
  payments.service.ts        # Business rules; no Express types here
  payments.repository.ts     # Prisma access (optional for simple modules)
  payments.schemas.ts        # Zod request/response schemas (+ inferred types)
```

Checklist:

1. Agree the API contract first: update `openapi/banksim.yaml` (remove `x-status: planned`).
2. Add/adjust Prisma models and create a migration (`npm run db:migrate -- --name <change>`).
3. Write tests first in `tests/unit` and `tests/integration`.
4. Implement schemas → service → controller → routes; set `status: 'implemented'`.
5. Update the Postman requests in the matching collection folder (drop the `[PLANNED]` prefix, add tests).
6. Run `npm run verify` and `npm run postman:lint`.
