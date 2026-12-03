# Postman v12 Learning Guide for BankSim

A practical path through Postman using BankSim. Each section says **what it is**, **how to try it here**, and
**plan/permission notes**.

> **About plan availability.** Postman's plans, quotas and feature names change over time, and some features
> depend on your team's admin settings. The notes below say where a feature _may_ need a paid plan, a cloud
> workspace, or extra permissions. They are **not verified against your account**. Check _Settings → Plan /
> Resource usage_ in Postman, or the Postman pricing page, before relying on a feature.

What was verified locally during setup: Postman CLI **1.75.0** can lint the v3 collection and environments
and run the Health Checks folder (4 requests, 25 assertions, 0 failures). Nothing else here has been
verified against your Postman account.

---

## 1. Collections and folders

**What:** a collection groups requests, with shared auth, variables and scripts; folders organise them.
BankSim uses the **v3 YAML** format: one file per request under
`postman/collections/BankSim API Collection/`, with 12 numbered folders.

**Try it:** open the repo as a local workspace in Postman v12 (see `postman/README.md`), expand
_1. Health Checks_, send _Get Health_. Then open `Get Health.request.yaml` in VS Code and compare.

**Notice:**

- Collection-level `auth` is Bearer `{{accessToken}}`; _Health Checks_ and _Authentication_ folders override it
  with `noauth` (inheritance).
- `order:` values (1000, 2000, …) control ordering without renumbering.

**Plan notes:** local collections work without cloud sync. Sharing in a team workspace may be limited by
collaborator count on free plans.

## 2. Environments and variables

**What:** environments switch targets (local vs staging) without editing requests. Scopes, narrowest wins:
local → data (iteration) → environment → collection → global.

**Try it:** switch between **BankSim - Local Development** and **BankSim - Staging**, hover `{{baseUrl}}`.

**BankSim conventions:**

- `clientSecret` and `accessToken` are `type: secret` with **empty initial values** in Git.
- Put real values only in the **current value** (stays local) or in **Postman Vault**.
- Per-request values (`traceId`, `clientReference`, `otp`) use `pm.variables` (local scope) so they don't leak.

## 3. Pre-request scripts

**Where in BankSim:**

- Collection definition (`http:beforeRequest`): adds a unique `X-Request-Id` header to every request.
- _6. Payment Initiation / Initiate Payment_: generates `clientReference` (also the `Idempotency-Key`) and
  defaults `amount` unless a data file provides one.
- _10. Transaction Statements / Get Statement_: computes a rolling 30-day `fromDate`/`toDate`.

```js
pm.variables.set('clientReference', 'PM-' + Date.now());
if (!pm.iterationData.get('amount')) pm.variables.set('amount', '1500.00');
```

## 4. Post-response scripts (tests)

| Technique                   | Where                                                                                                                           |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Status code assertion       | every request: `pm.response.to.have.status(200)`                                                                                |
| Response-time assertion     | collection-level: `responseTime` below `{{maxResponseTimeMs}}`                                                                  |
| JSON schema validation      | _Get Health_, _Get Readiness_, _Unknown Route…_: `pm.response.to.have.jsonSchema(schema)`                                       |
| Header assertion            | collection-level: `X-Request-Id` echoed                                                                                         |
| Variable extraction         | _Get Health_ stores `serverVersion`; planned requests store `accessToken`, `accountId`, `beneficiaryId`, `paymentId`, `batchId` |
| Conditional / skipped tests | `[PLANNED]` requests: `pm.test.skip(...)` while the server returns 404                                                          |
| Visualizer                  | _Get API v1 Info_ renders a module status table (Visualize tab)                                                                 |

## 5. Request chaining

The planned happy path, ready to light up as modules ship:

```
Get Access Token ─► accessToken ─► (all requests via collection Bearer auth)
List Accounts ────► accountId
Create Beneficiary ► beneficiaryId
Initiate Payment ──► paymentId ─► Verify OTP ─► Get Payment Status
Submit Bulk Payment ► batchId ─► Get Bulk Payment / Items
```

Run folders in order in the Collection Runner. For branching flows you can use
`pm.execution.setNextRequest('Request name')` (Runner/CLI only).

## 6. Collection Runner

**Try it:** _Run collection_ → select _1. Health Checks_ → Run. Then run the whole collection: the
`[PLANNED]` assertions show as **skipped**, not failed.

**Plan notes:** recent Postman versions have placed **monthly limits on Runner runs in the app** for free
plans. The **Postman CLI** (`npm run postman:test`) is the reliable alternative for repeated runs.

## 7. Data-driven testing (CSV and JSON)

Files: `postman/test-data/payments.csv` and `payments.json` (`amount`, `otp`, `expectedStatus`, `scenario`).
Scripts read them with `pm.iterationData.get('amount')`.

```bash
postman collection run "postman/collections/BankSim API Collection" \
  -i "6. Payment Initiation" -i "7. OTP Verification" \
  -d postman/test-data/payments.csv \
  -e "postman/environments/BankSim - Local Development.environment.yaml"
```

Meaningful once Payments/OTP are implemented. Today these requests 404 and are skipped.

## 8. API Builder, API definitions and OpenAPI import/export

**What:** Postman can hold an API definition (OpenAPI), link it to collections, and generate collections
from it. Newer versions may call this area _Spec Hub_ or _APIs_; naming varies.

**Try it:**

1. Import `openapi/banksim.yaml` (_Import_ → file). Postman shows implemented and `[PLANNED]` operations.
2. Optionally generate a collection from it to compare with the hand-curated one. Keep the YAML collection
   in `postman/collections` as the source of truth.
3. Export: definitions can be exported back to YAML/JSON. Keep `openapi/banksim.yaml` in Git authoritative.

**Plan notes:** API definitions usually need a **cloud workspace**. Some features, such as governance rules,
contract tests from definitions and the number of APIs, may be plan-limited.

## 9. Mock servers

See `postman/mock/README.md`. Mocks can serve the saved examples (_Get Access Token → 200 Token Issued_,
_Initiate Payment → 202 OTP Pending_, health examples) so a client can be built before an endpoint exists.

**Plan notes:** cloud mock servers have **monthly call quotas** on free plans, and private mocks need an API key.

## 10. API documentation

Postman generates documentation from collection/folder descriptions, requests and saved examples. BankSim
folder descriptions say whether each area is implemented or planned. The OpenAPI file is the formal reference;
you can also render it with Redocly (`npx redocly build-docs openapi/banksim.yaml`).

**Plan notes:** publishing **public** documentation requires a cloud workspace and may be restricted by team settings.

## 11. Postman Flows

**What:** a visual, low-code tool that chains requests with logic, for example "get token → initiate payment →
poll status until COMPLETED/FAILED → post a summary".

**BankSim idea (after Payments ships):** a _Payment Journey_ flow that loops on _Get Payment Status_ until a
terminal state, with branches for `FAILED` that read `failureCode`.

**Plan notes:** Flows need a cloud workspace. Usage (runs and deployments) may be quota- or plan-limited.

## 12. Monitors

**What:** scheduled cloud runs of a collection, which alert on failures.

**BankSim use:** monitor _1. Health Checks_ against **staging** once deployed. A monitor runs in Postman's
cloud and **cannot reach `localhost`**; use a public URL or a self-hosted runner if your plan offers one.

**Plan notes:** monitor runs are **quota-limited** on free plans. Higher frequencies and private-network
runners typically require paid plans.

## 13. Postman CLI

Installed locally (verified 1.75.0). Key commands used by BankSim:

```bash
postman collection lint "postman/collections/BankSim API Collection"   # structure check (npm run postman:lint)
postman environment lint postman/environments
postman collection run "postman/collections/BankSim API Collection" -i "1. Health Checks" \
  -e "postman/environments/BankSim - Local Development.environment.yaml"   # npm run postman:test
postman update                                                           # 1.97.0 was available at setup time
```

Some cloud-related commands require `postman login` (interactive or `--with-api-key`). Local lint/run did
not require login in this setup.

## 14. GitHub Actions integration

`.github/workflows/ci.yml` has a **postman** job that installs the CLI, lints, starts BankSim and runs the
Health Checks folder. It is marked `continue-on-error: true` until you have seen it pass in your repository.

If a command asks for authentication in CI, store an API key as the repository secret `POSTMAN_API_KEY` and add:

```yaml
- run: postman login --with-api-key "${{ secrets.POSTMAN_API_KEY }}"
```

Never put the key in the workflow file or in Postman environment files.

## 15. Postman Vault

**What:** local, encrypted storage for secrets, referenced as `{{vault:secret-name}}`. Values are not synced
to the cloud by default.

**BankSim use:** store the demo client secret as `banksim-client-secret`, then set the environment's
`clientSecret` current value to `{{vault:banksim-client-secret}}`. Vault behaviour in the CLI and in CI
differs from the app; check the docs for your version.

**Plan notes:** basic Vault is generally available. Integrations with external secret managers (e.g. AWS
Secrets Manager, Azure Key Vault, HashiCorp) are usually on higher-tier plans.

## 16. MCP and AI-assisted workflows

- **Postman AI (Postbot / Agent Mode):** can write tests, explain responses and generate docs inside Postman.
  Usage is typically credit- or plan-limited.
- **Postman MCP server:** lets AI agents (including Claude Code) work with Postman workspaces, collections and
  environments. In this setup a Postman MCP server was configured in Claude Code but **not authenticated**.
  Authorise it via `/mcp` in an interactive Claude Code session before use.
- **Claude Code + this repo:** because the collection is plain YAML, Claude Code can edit requests and tests
  directly and verify them with `npm run postman:lint` / `postman:test`. See `docs/CLAUDE_CODE_GUIDE.md`.

## Suggested learning sequence

1. Sections 1–4 with _Health Checks_ (today).
2. Section 6 (Runner) and section 13 (CLI) on the whole collection: observe the skipped planned tests.
3. Section 8: import the OpenAPI file and compare it with the collection.
4. Section 9: mock _Get Access Token_ and call the mock.
5. After the Auth module ships: section 5 (chaining) for real, then section 15 (Vault) for the secret.
6. After Payments ships: section 7 (data-driven), section 11 (Flows), section 12 (Monitors on staging),
   section 14 (CI).
