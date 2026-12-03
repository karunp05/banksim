# Module: callbacks

**Status:** PLANNED – no endpoints are mounted yet. `GET /api/v1` lists this module as `planned`.

Callback (webhook) registration and simulated delivery.

## Planned endpoints

| Method | Path                              | Purpose                                    |
| ------ | --------------------------------- | ------------------------------------------ |
| `POST` | `/api/v1/callbacks/subscriptions` | Register a callback URL for payment events |
| `GET`  | `/api/v1/callbacks/deliveries`    | List callback delivery attempts            |
| `POST` | `/api/v1/callbacks/test`          | Send a test callback event                 |

These are also documented in `openapi/banksim.yaml` (tagged `Planned`, `x-status: planned`) and as
`[PLANNED]` requests in the Postman collection.

## Implementing this module

Follow the standard module layout (see `docs/ARCHITECTURE.md`):

```
callbacks/
  index.ts                 # FeatureModule export; set status: 'implemented' when ready
  callbacks.routes.ts         # Express router: wires validate() + controller handlers
  callbacks.controller.ts     # HTTP mapping only (req → service → res)
  callbacks.service.ts        # Business rules; no Express types here
  callbacks.repository.ts     # Prisma access (optional for simple modules)
  callbacks.schemas.ts        # Zod request/response schemas (+ inferred types)
```

Checklist:

1. Agree the API contract first: update `openapi/banksim.yaml` (remove `x-status: planned`).
2. Add/adjust Prisma models and create a migration (`npm run db:migrate -- --name <change>`).
3. Write tests first in `tests/unit` and `tests/integration`.
4. Implement schemas → service → controller → routes; set `status: 'implemented'`.
5. Update the Postman requests in the matching collection folder (drop the `[PLANNED]` prefix, add tests).
6. Run `npm run verify` and `npm run postman:lint`.
