# 0004 – Postman v3 YAML collection as the source of truth

- Status: Accepted
- Date: 2026-12-03

## Context

Postman is a first-class artefact. The options were the classic single-file v2.1 JSON export (universally
importable) or Postman v12's Git-native v3 format (one YAML file per request/folder/example). The owner chose YAML.

## Decision

- Collection: `postman/collections/BankSim API Collection/` in v3 YAML, scaffolded with `postman collection new`.
- Environments: `postman/environments/*.environment.yaml`, with secret variables empty.
- Folder directories have numeric prefixes for on-disk ordering; display names (`1. Health Checks`) and `order`
  live in each folder's `definition.yaml`.
- Planned endpoints are `[PLANNED]` requests whose assertions are skipped while the server returns 404.
- Validation: `postman collection lint` / `postman environment lint` (`npm run postman:lint`); behaviour:
  `postman collection run` (`npm run postman:test`).
- No committed v2.1 export, to avoid two drifting copies. Export from the app when someone needs JSON.

## Consequences

- Small, reviewable diffs; tests change in the same PR as the code.
- Claude Code can edit requests and scripts as plain files and lint them.
- Opening requires Postman v12 local or Git-connected workspaces rather than File → Import of a single file.
- `npm run verify` does not depend on the Postman CLI. Postman checks are separate scripts and a separate CI job.
