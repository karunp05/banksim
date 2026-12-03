# Architecture

## Style: modular monolith

One deployable Node.js process, internally split into **feature modules** with explicit boundaries
(ADR-0001). This keeps local development and deployment trivial (one container, one SQLite file) while
preserving the option to extract a module later.

```
                ┌──────────────────────────── Express app (src/app.ts) ────────────────────────────┐
HTTP request ─► │ traceId → pino-http → express.json → routes → notFound → errorHandler          │
                │                         │                                                       │
                │            ┌────────────┴─────────────┐                                         │
                │            │ /health /ready (platform)│                                         │
                │            │ /api/v1  (v1Router)       │──► modules with status 'implemented'    │
                │            └───────────────────────────┘     routes → controller → service →     │
                │                                              repository → Prisma → SQLite        │
                └───────────────────────────────────────────────────────────────────────────────────┘
```

## Layers

| Layer           | Location              | Responsibility                                                                                         |
| --------------- | --------------------- | ------------------------------------------------------------------------------------------------------ |
| Entry           | `src/server.ts`       | Load config, create Prisma client, listen, graceful shutdown                                           |
| App composition | `src/app.ts`          | `createApp(deps)` – middleware order, routers, error handling. No `listen()`, so tests use it directly |
| Config          | `src/config/`         | Zod-validated environment (fail fast), app metadata                                                    |
| Common          | `src/common/`         | `AppError` hierarchy, logger factory, `FeatureModule` contract                                         |
| Middleware      | `src/middleware/`     | Trace ID, Zod `validate()`, 404, central error handler                                                 |
| Database        | `src/database/`       | Prisma client factory (better-sqlite3 adapter), readiness probe                                        |
| Routes          | `src/routes/`         | Platform routes and the `/api/v1` router                                                               |
| Modules         | `src/modules/<name>/` | Feature code (see below)                                                                               |

## Module layout

```
src/modules/payments/
  index.ts                 # export const paymentsModule: FeatureModule
  payments.routes.ts       # Router: validate(schemas) + controller handlers
  payments.controller.ts   # req → service call → res (status codes, response shaping)
  payments.service.ts      # business rules, state machine; no Express types
  payments.repository.ts   # Prisma queries (optional for small modules)
  payments.schemas.ts      # Zod request schemas + inferred TS types
```

Rules:

- Modules call each other through **service functions**, never another module's repository or tables directly.
- Services receive dependencies (Prisma client, clock, config) as parameters/factories to stay testable.
- `src/modules/index.ts` is the registry. `v1Router` mounts a module only when `status: 'implemented'`;
  planned modules are listed by `GET /api/v1` but expose no endpoints (no fake implementations).

### Adding a module (step by step)

1. Update `openapi/banksim.yaml` and get the contract approved.
2. Add Prisma models → `npm run db:migrate -- --name add_<thing>`.
3. Write failing tests (`tests/unit/<module>/…`, `tests/integration/<module>.test.ts`).
4. Implement schemas → repository → service → controller → routes; set `status: 'implemented'`.
5. Update Postman requests (drop `[PLANNED]`, add assertions/examples) → `npm run postman:lint`.
6. `npm run verify`.

## Cross-cutting concerns

| Concern     | Implementation                                                                                                                                               |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Correlation | `traceId` middleware accepts a safe `X-Request-Id` or generates a UUID; sets `req.id` and the response header; pino-http logs it; errors include it          |
| Logging     | Pino JSON; pretty in development; `authorization`, cookies, secrets, OTPs redacted                                                                           |
| Validation  | `validate({ body, query, params })` with Zod; parsed values in `res.locals.validated` (Express 5 `req.query` is read-only)                                   |
| Errors      | Throw `AppError` subclasses; `errorHandler` emits `{ error: { code, message, details?, traceId } }`; unknown errors → 500 `INTERNAL_ERROR` without internals |
| Config      | `loadConfig()` validates env with Zod; production rejects placeholder JWT secrets                                                                            |
| Health      | `/health` liveness (no deps), `/ready` readiness (SQLite `SELECT 1`, 503 on failure)                                                                         |
| Shutdown    | SIGINT/SIGTERM → stop accepting connections → disconnect Prisma → exit (10 s timeout)                                                                        |

## Testing strategy

- **Unit** (`tests/unit`): pure functions, config, errors, middleware with fake req/res.
- **Integration** (`tests/integration`): `createApp()` + Supertest, real SQLite test database
  (`data/test.db`, rebuilt from migrations by `tests/global-setup.ts`). Dependencies injectable per test.
- **Contract / API** (Postman): collection assertions run against a live server locally and in CI.

## Deployment view

Single container (`Dockerfile`, Node 24 slim, non-root) with a volume at `/app/data` for SQLite; migrations
applied at start. Target: one AWS EC2 instance running Docker (deployment not configured yet).
SQLite implies a **single instance**; scaling out would require moving to a server database (ADR-0002).
