# CLAUDE.md – BankSim project instructions

Permanent instructions for Claude Code working in this repository. Read this file fully before every task.

## What this project is

BankSim is a **fictional** banking REST API simulator for learning and API testing (Postman v12 + Claude Code).
It must never contain real bank names, real customer data, Tally Solutions / Connected Banking material, or
any proprietary banking-integration information. Use fictional banks (Aurora Federal Bank `AURB`,
Meridian Trust Bank `MRDN`) and obviously fake data.

## Before implementing anything

1. Read the relevant docs: `docs/PROJECT_SPEC.md`, `docs/ARCHITECTURE.md`, `docs/API_DESIGN.md`,
   `docs/DATABASE_DESIGN.md`, the target module's `src/modules/<name>/README.md`, and `docs/DECISIONS/`.
2. Check the contract in `openapi/banksim.yaml`. Planned operations are tagged `Planned` with `x-status: planned`.
3. For non-trivial work, propose a plan first (files to touch, contract changes, tests) and wait for approval.

## Architecture rules

- **Modular monolith.** Feature code lives in `src/modules/<module>/` using the layout
  `index.ts`, `*.routes.ts`, `*.controller.ts`, `*.service.ts`, `*.repository.ts` (optional), `*.schemas.ts`.
- Controllers do HTTP mapping only; services hold business rules and never import Express types.
- Modules communicate through exported service functions, not by reaching into each other's repositories.
- Cross-cutting code goes in `src/common/` or `src/middleware/`, never duplicated per module.
- Register modules in `src/modules/index.ts`; a module is mounted only when `status: 'implemented'`.
- Prefer simple solutions. Do not add dependencies or infrastructure (Redis, Kafka, queues, Kubernetes)
  without approval.

## Code rules

- TypeScript **strict** mode (plus `noUncheckedIndexedAccess`). No `any`, no `@ts-ignore` without a comment explaining why.
- ESM with `.js` extensions in relative imports (NodeNext resolution).
- **Validate every API input with Zod** through `validate()` in `src/middleware/validate.ts`.
- Throw `AppError` subclasses from `src/common/errors.ts`; never send ad-hoc error JSON. All errors use the
  envelope `{ error: { code, message, details?, traceId } }`.
- Money is BigInt minor units in the database and decimal strings (`"1500.00"`) + ISO currency in the API. Never floats.
- Log with `req.log` / the Pino logger, never `console.log` in `src/`. Never log secrets, tokens, OTPs or full account numbers.

## API contract rules

- **Never silently change an approved API contract** (paths, fields, status codes, error codes).
  Propose the change, explain the impact on consumers, and wait for approval.
- Keep these in sync in the same change set whenever an endpoint changes:
  1. `openapi/banksim.yaml` (remove `x-status: planned` / `[PLANNED]` when implemented)
  2. Postman requests in `postman/collections/BankSim API Collection/` (v3 YAML; drop the `[PLANNED]` name prefix,
     add assertions, save examples)
  3. Module README and `docs/API_DESIGN.md` if conventions change

## Testing rules

- Write unit tests (`tests/unit`) and integration tests with Supertest (`tests/integration`) for every feature.
- Before reporting completion, run and report the results of:
  `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run openapi:lint`,
  and `npm run postman:lint` when Postman files changed.
- If a check fails, say so with the output. Do not claim success for checks you did not run.

## Safety rules

- Never commit secrets. `.env`, databases and real credentials stay out of Git. Postman environment files hold
  placeholders only; secret variables keep empty values.
- **Ask for approval before** destructive operations (deleting files, `prisma migrate reset`, dropping data,
  force-pushing, rewriting history) and before major architectural changes.
- Do not create remotes, push, or use any GitHub identity unless explicitly asked.
- Avoid unrelated changes: no drive-by refactors or reformatting outside the task.
- Explain architectural decisions; record significant ones as an ADR in `docs/DECISIONS/`.

## Useful commands

| Task                             | Command                                                                             |
| -------------------------------- | ----------------------------------------------------------------------------------- |
| Dev server (watch)               | `npm run dev`                                                                       |
| All quality gates                | `npm run verify`                                                                    |
| Tests                            | `npm test` / `npm run test:watch` / `npm run test:coverage`                         |
| Prisma client / migration / seed | `npm run db:generate` / `npm run db:migrate -- --name <change>` / `npm run db:seed` |
| OpenAPI lint                     | `npm run openapi:lint`                                                              |
| Postman lint / health run        | `npm run postman:lint` / `npm run postman:test` (server must be running)            |
