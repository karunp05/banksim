# 0001 – Modular monolith with feature modules

- Status: Accepted
- Date: 2026-12-03

## Context

BankSim has ~9 business areas (auth, banks, accounts, beneficiaries, payments, bulk payments, transactions,
simulator, callbacks), is developed by one person with Claude Code, and must run locally and on a single EC2
instance. Microservices would add networking, deployment and data-consistency costs with no benefit.

## Decision

One Express application with feature modules in `src/modules/<name>/`, each exporting a `FeatureModule`
(`name`, `basePath`, `status`, `description`, `createRouter(context)`; the context carries the Prisma
client and config). A registry (`src/modules/index.ts`) lists modules;
`/api/v1` mounts only those with `status: 'implemented'`. Modules talk via service functions, not each other's
repositories. `createApp(deps)` is separate from `server.ts` so the app can be tested without a network port.

Departure from the initial outline: `src/routes/` holds only platform and version routers; feature routes live
inside each module so a module is self-contained.

## Consequences

- Simple build, deploy and debugging; one process, one log stream.
- Planned modules are visible (`GET /api/v1`) without exposing fake endpoints.
- Boundaries are by convention, so reviews (and CLAUDE.md) must enforce them.
- Extracting a module later is possible because modules share no repositories.
