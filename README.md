# BankSim – Banking API Simulator

BankSim is a standalone, **fictional** banking REST API simulator for learning API design, API testing with
Postman v12, and AI-assisted development with Claude Code. It will simulate authentication, bank profiles,
accounts and balances, beneficiaries, payments with OTP, payment status, bulk payments, statements,
configurable failure scenarios and callbacks.

> **Status: starter template (v0.1.0).** The platform foundation is implemented (health, readiness, config,
> logging, validation, errors, database, tests, OpenAPI, Postman, Docker, CI) and the **Auth** module
> (`POST /api/v1/auth/token`) are implemented. The other banking modules are **planned**: they are designed in
> OpenAPI and Postman but return `404` until implemented. See [Roadmap](#roadmap).

All banks, accounts and people are fictional. This project is not affiliated with any real bank or vendor.

## Technology stack

| Area       | Choice                                               |
| ---------- | ---------------------------------------------------- |
| Runtime    | Node.js 24 LTS (supported: >= 22.12)                 |
| Language   | TypeScript 6 (strict, ESM)                           |
| HTTP       | Express 5                                            |
| Database   | SQLite via Prisma 7 (better-sqlite3 driver adapter)  |
| Validation | Zod 4                                                |
| Auth       | Client credentials → JWT HS256 (`jsonwebtoken`)      |
| Logging    | Pino + pino-http (pretty output in development)      |
| Tests      | Vitest + Supertest; Postman CLI collection runs      |
| Contract   | OpenAPI 3.1 (linted with Redocly CLI)                |
| Delivery   | Docker (multi-stage), Docker Compose, GitHub Actions |

## Prerequisites

- **Node.js 24** (`.nvmrc` provided) and npm 11+
- Optional: **Postman v12** desktop app and **Postman CLI** (`postman`) for collection lint/runs
- Optional: **Docker Desktop** for container runs
- Git (the repository is not initialised yet – see [Git setup](#git-setup))

## Local installation

```bash
npm install                 # installs deps; native builds are pre-approved in package.json "allowScripts"
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
npm run db:generate         # generate the Prisma client into src/generated/prisma
npm run db:deploy           # apply committed migrations to data/banksim.db
npm run db:seed             # insert fictional banks, demo API clients and accounts
```

`npm run db:seed` prints a generated demo client secret once unless you set `SEED_CLIENT_SECRET` in `.env`.
Use that secret with client `aurora-demo-client` (or `meridian-demo-client`) to get a token:

```bash
curl -X POST http://localhost:3000/api/v1/auth/token -H "Content-Type: application/json" \
  -d '{"clientId":"aurora-demo-client","clientSecret":"<your secret>"}'
```

## Environment setup

All configuration is validated at startup by `src/config/env.ts`; invalid config stops the process with a clear message.

| Variable             | Default            | Notes                                                     |
| -------------------- | ------------------ | --------------------------------------------------------- |
| `NODE_ENV`           | `development`      | `development` \| `test` \| `production`                   |
| `HOST` / `PORT`      | `0.0.0.0` / `3000` |                                                           |
| `LOG_LEVEL`          | `info`             | Pino level; `silent` in tests                             |
| `DATABASE_URL`       | – (required)       | e.g. `file:./data/banksim.db`                             |
| `JWT_SECRET`         | – (required)       | ≥ 32 chars; placeholder values are rejected in production |
| `JWT_EXPIRES_IN`     | `15m`              | `30s`, `15m`, `1h`, `7d`                                  |
| `SEED_CLIENT_SECRET` | empty              | optional demo secret for `db:seed`                        |

## Running the application

```bash
npm run dev          # watch mode with pretty logs
# or
npm run build && npm start
```

```bash
curl http://localhost:3000/health     # liveness
curl http://localhost:3000/ready      # readiness (checks SQLite)
curl http://localhost:3000/api/v1     # API metadata + module status
```

Every response includes `X-Request-Id` (send your own to correlate with server logs).

## Running tests and quality checks

```bash
npm test                 # Vitest (unit + integration, uses data/test.db)
npm run test:watch
npm run test:coverage    # coverage report in coverage/
npm run lint             # ESLint (typescript-eslint strict, type-checked)
npm run format           # Prettier write  (format:check to verify)
npm run typecheck        # tsc --noEmit
npm run openapi:lint     # Redocly lint of openapi/banksim.yaml
npm run verify           # lint + typecheck + test + build + openapi:lint
npm run postman:lint     # Postman CLI lint of collection + environments
npm run postman:test     # run "1. Health Checks" against a running server
```

## Postman: opening the collection and environments

The collection is stored in **Postman v3 YAML (Git-native) format**: one file per request under
`postman/collections/BankSim API Collection/`, environments under `postman/environments/`.

1. Open Postman v12 and open/connect this repository folder as a local (file-system / Git-connected)
   workspace. Postman reads `postman/collections` and `postman/environments` directly from disk.
2. Select the environment **BankSim - Local Development**.
3. Set `clientSecret` as a **current value** (or use Postman Vault) – never in the committed file.
4. Start the server (`npm run dev`) and run **1. Health Checks** (Collection Runner or `npm run postman:test`).

Exact menu names for local workspaces vary between Postman versions; see
[`postman/README.md`](postman/README.md) and [`docs/POSTMAN_GUIDE.md`](docs/POSTMAN_GUIDE.md), including
how to obtain a classic v2.1 JSON export if you need File → Import elsewhere.

## Docker

```bash
cp .env.example .env               # set a real JWT_SECRET for anything beyond local use
docker compose up --build -d
curl http://localhost:3000/ready
docker compose logs -f api
docker compose down                # data persists in the banksim-data volume
docker compose down -v             # ⚠ also deletes the SQLite volume
```

The container applies Prisma migrations on start (`scripts/docker-entrypoint.sh`), runs as the non-root
`node` user, and exposes a Docker `HEALTHCHECK` on `/health`. **Note:** the Docker setup has not yet been
built/verified on the author's machine (Docker was not installed during setup).

## Project structure

```
├── CLAUDE.md                 # permanent instructions for Claude Code
├── openapi/banksim.yaml      # OpenAPI 3.1 contract (implemented + planned operations)
├── postman/                  # v3 YAML collection, environments, test data, schemas, mock notes
├── docs/                     # spec, architecture, database, API design, guides, ADRs
├── prisma/                   # schema.prisma, migrations/, seed.ts
├── prisma.config.ts          # Prisma 7 config (datasource URL, migrations, seed)
├── src/
│   ├── app.ts                # createApp(): middleware, routes, error handling (no listen)
│   ├── server.ts             # process entry: config, DB, listen, graceful shutdown
│   ├── config/               # env validation, app info
│   ├── common/               # errors, logger, module contract
│   ├── database/             # Prisma client factory + readiness probe
│   ├── middleware/           # trace ID, validation, not-found, error handler
│   ├── modules/              # feature modules (all planned for now)
│   ├── routes/               # /health, /ready, /api/v1
│   └── generated/            # Prisma client (generated, git-ignored)
├── tests/                    # unit/, integration/, fixtures/, global-setup.ts
├── scripts/                  # docker-entrypoint.sh
├── Dockerfile, docker-compose.yml
└── .github/workflows/ci.yml
```

## Git setup

The folder is prepared for Git (`.gitignore`, `.gitattributes`) but **not initialised**, and no remote is configured.
When ready, using your personal identity:

```bash
git init -b main
git config user.name "Your Name"            # repo-local identity
git config user.email "you@example.com"
git add . && git commit -m "chore: BankSim starter template"
# later: git remote add origin <your personal repo URL> && git push -u origin main
```

## Roadmap

1. **Auth** – client-credentials token endpoint + JWT middleware + scopes
2. **Bank profiles & accounts** – read APIs, balance formatting
3. **Beneficiaries** – create/list/deactivate with activation delay simulation
4. **Payments + OTP + status** – state machine, idempotency, simulated processing
5. **Transactions & statements** – ledger postings, date-range statements, pagination
6. **Failure scenarios** – configurable declines, timeouts, 5xx, latency
7. **Bulk payments** – batch submission and asynchronous item processing
8. **Callbacks** – HMAC-signed webhook delivery with retries
9. **Deployment** – AWS EC2 deployment (container + persistent volume)

See [`docs/DEVELOPMENT_GUIDE.md`](docs/DEVELOPMENT_GUIDE.md) for the detailed checklist.
