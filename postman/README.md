# BankSim Postman artefacts

Postman is a first-class part of BankSim. Everything here is plain text, reviewed in Git next to the code it tests.

```
postman/
├── collections/BankSim API Collection/   # Postman v3 YAML collection (one file per request)
│   ├── .resources/definition.yaml        # collection auth, variables, collection-level scripts
│   ├── 01 Health Checks/                 # IMPLEMENTED – runs green against a local server
│   │   ├── .resources/definition.yaml    # folder name "1. Health Checks", order, auth: noauth
│   │   ├── Get Health.request.yaml
│   │   └── .resources/Get Health.resources/examples/200 OK.example.yaml
│   └── 02 Authentication/ … 12 Callback Simulation/   # [PLANNED] requests
├── environments/
│   ├── BankSim - Local Development.environment.yaml
│   └── BankSim - Staging.environment.yaml
├── test-data/      # payments.csv / payments.json for data-driven runs (-d)
├── schemas/        # JSON Schemas for implemented responses
└── mock/           # how to mock planned endpoints
```

## Format: why v3 YAML

The collection uses Postman's **v3 Git-native format** (see `docs/DECISIONS/0004-postman-v3-yaml.md`):
small per-request files give clean diffs and code-review of tests alongside API changes.

- Folder directories carry a numeric prefix (`01 …`) so they sort on disk; the display name and order come from
  each folder's `.resources/definition.yaml` (`1. Health Checks`, …).
- `[PLANNED]` request names mark endpoints not yet implemented. Their post-response scripts **skip** their
  assertions while the server returns 404, so a full collection run stays green.

## Opening in Postman v12

1. In Postman v12, open this repository folder as a local / Git-connected workspace (Postman detects the
   `postman/` directory). Menu names differ between versions – look for options to open a local folder or
   connect a repository.
2. Choose environment **BankSim - Local Development**.
3. Put `clientSecret` in the **current value** (or Postman Vault). Initial values in these files must stay empty.
4. `npm run dev`, then run **1. Health Checks**.

## Quick import (single JSON files)

To use **File → Import** instead of opening the folder, generate classic v2.1 JSON files:

```bash
npm run postman:export
```

This writes to `postman/export/` (git-ignored):

- `BankSim API Collection.postman_collection.json`
- `BankSim - Local Development.postman_environment.json`
- `BankSim - Staging.postman_environment.json`

In Postman: **Import** → drag in all three files → select the **BankSim - Local Development** environment →
run **1. Health Checks**. Re-run the export after any YAML change. The YAML stays the source of truth, so
never edit the JSON.

## Postman CLI

```bash
npm run postman:lint      # postman collection lint + postman environment lint
npm run postman:test      # run "1. Health Checks" against baseUrl (server must be running)

# Whole collection (planned requests are skipped):
postman collection run "postman/collections/BankSim API Collection" \
  -e "postman/environments/BankSim - Local Development.environment.yaml"

# Data-driven run (meaningful once Payments is implemented):
postman collection run "postman/collections/BankSim API Collection" \
  -i "6. Payment Initiation" -d postman/test-data/payments.csv \
  -e "postman/environments/BankSim - Local Development.environment.yaml"
```

Verified locally with Postman CLI 1.75.0: lint clean (27 collection entities, 2 environments, 0 warnings);
Health Checks run 4 requests / 25 assertions / 0 failures.

## Variables

| Variable | Scope | Set by |
| --- | --- | --- |
| `baseUrl` | environment | file (local: `http://localhost:3000`) |
| `clientId` | environment | file (demo client from `db:seed`) |
| `clientSecret` | environment (secret) | **you**, as current value / Vault |
| `accessToken` | environment (secret) | *Get Access Token* post-response script |
| `accountId`, `beneficiaryId`, `paymentId`, `batchId` | environment | chained from earlier requests |
| `callbackUrl` | environment | file / you |
| `maxResponseTimeMs` | collection | definition.yaml (default 1000) |
| `traceId`, `clientReference`, `otp`, `fromDate`, `toDate`, `amount` | local (per request) | pre-request scripts / data files |

## Editing rules

- Change the API contract in `openapi/banksim.yaml` and the Postman request in the same change set.
- Quote `{{variables}}` in YAML; JSON bodies and scripts use `|-` block scalars.
- Keep `order` values spaced (1000, 2000, …).
- Run `npm run postman:lint` after edits.
