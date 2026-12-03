# Development Guide

## Daily workflow

```bash
npm run dev                     # server with watch + pretty logs
npm run test:watch              # tests on save
npm run verify                  # before you consider anything done
npm run postman:lint            # when postman/ changed
npm run postman:test            # health run against the dev server
```

## Feature workflow (contract-first)

1. **Design** – update `openapi/banksim.yaml` for the endpoint; agree on it.
2. **Schema** – Prisma model changes → `npm run db:migrate -- --name <change>`.
3. **Tests first** – integration test describing the HTTP behaviour; unit tests for service rules.
4. **Implement** – `schemas → repository → service → controller → routes`, register as `implemented`.
5. **Postman** – update the folder's requests: remove `[PLANNED]`, add assertions, save examples.
6. **Docs** – module README, `docs/API_DESIGN.md` if a convention changed, ADR for significant decisions.
7. **Verify** – `npm run verify && npm run postman:lint`, then run the Postman folder against `npm run dev`.

## Coding standards (summary – full rules in CLAUDE.md)

- Strict TypeScript, ESM, `.js` import suffixes.
- Zod for every input; `AppError` subclasses for every failure.
- Money as BigInt minor units internally; decimal strings in the API.
- No `console.log` in `src/` (ESLint enforces `no-console`).
- Prettier formatting (`npm run format`).

## Troubleshooting

| Symptom                                                                                               | Fix                                                                                                                                                                     |
| ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Cannot find module '../generated/prisma/client.js'`                                                  | `npm run db:generate`                                                                                                                                                   |
| `Invalid environment configuration` on start                                                          | Compare `.env` with `.env.example`                                                                                                                                      |
| `/ready` returns 503                                                                                  | Database file/dir missing or locked → `npm run db:deploy`                                                                                                               |
| `npm install` warns about install scripts                                                             | Native builds must be listed in `package.json` `allowScripts`; review then `npm install-scripts approve <pkg>`                                                          |
| Windows: PowerShell `Invoke-WebRequest` to localhost hangs behind a corporate proxy                   | Use `curl.exe --noproxy "*" http://127.0.0.1:3000/health`                                                                                                               |
| Windows Git Bash: every test file fails with `Cannot read properties of undefined (reading 'config')` | The shell's cwd uses a lowercase drive (`/d/...`), so Vitest loads two module instances. `cd "D:/workspace/banking-simulator"` (uppercase drive) or run from PowerShell |
| Port 3000 in use                                                                                      | Set `PORT` in `.env` and `baseUrl` in the Postman environment                                                                                                           |

## Development checklist

### Completed (v0.1.0 starter)

- [x] Project structure (modular monolith) and npm scripts
- [x] TypeScript strict + ESM, ESLint (type-checked strict), Prettier
- [x] Environment validation with Zod (fail fast, production secret guard)
- [x] Express 5 app factory, server entry with graceful shutdown
- [x] Structured logging (Pino, redaction) and `X-Request-Id` correlation
- [x] Central error handling with standard envelope; 404 handler; JSON parse errors
- [x] Zod request validation middleware
- [x] `GET /health`, `GET /ready` (DB probe), `GET /api/v1` (module status)
- [x] Prisma 7 + SQLite foundation schema, initial migration, idempotent fictional seed
- [x] Module placeholders with READMEs (9 modules, not mounted)
- [x] Vitest unit + integration tests (Supertest, real test DB)
- [x] OpenAPI 3.1 contract (implemented + planned), Redocly lint clean
- [x] Postman v3 YAML collection (12 folders, scripts, chaining, examples), 2 environments, test data, schemas
- [x] Dockerfile (multi-stage, non-root, healthcheck), Docker Compose with persistent volume
- [x] GitHub Actions CI (lint, format, typecheck, tests+coverage, build, OpenAPI, Postman job)
- [x] Documentation, ADRs, CLAUDE.md

### Remaining

- [ ] Verify Docker build/run on a machine with Docker installed
- [ ] Verify the CI Postman job on GitHub (then remove `continue-on-error`)
- [x] Auth module: token endpoint, JWT middleware (`createRequireAuth`), scope checks
- [ ] Rate-limit / lock out repeated failed token requests
- [ ] Banks + Accounts read APIs (BigInt → decimal string mappers)
- [ ] Beneficiaries
- [ ] Payments + OTP + status state machine + idempotency
- [ ] Transactions/statements with pagination
- [ ] Simulator failure scenarios
- [ ] Bulk payments (async processing)
- [ ] Callbacks (HMAC signing, retries)
- [ ] Rate limiting / security headers review before any public deployment
- [ ] AWS EC2 deployment workflow
- [ ] Revisit Prisma 8 upgrade (clears the `effect` advisory in the Prisma CLI chain)
