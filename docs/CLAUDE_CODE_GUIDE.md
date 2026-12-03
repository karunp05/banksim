# Using Claude Code on BankSim

Practical patterns for building BankSim with Claude Code. `CLAUDE.md` (repo root) is loaded automatically
and holds the permanent rules; this guide is about _how you drive_ Claude.

## 1. Plan Mode

Use Plan Mode (Shift+Tab to cycle modes, or `/plan`) for anything that touches the contract, the schema or
more than one module. Claude explores read-only and proposes a plan you approve before any edit.

> _Plan the Auth module: client-credentials token endpoint and JWT middleware. Read docs/API_DESIGN.md, the
> auth module README and the OpenAPI auth operation first. List contract changes separately._

Review the plan for: OpenAPI changes, new Prisma models/migration, new dependencies, Postman changes, tests.

## 2. Implementation planning

Ask for plans in **vertical slices** that each end green:

1. Contract: OpenAPI `POST /api/v1/auth/token` finalised (remove `x-status: planned`).
2. `auth.schemas.ts` + unit tests for secret hashing/verification.
3. `auth.service.ts` (verify client, sign JWT) + unit tests with a fixed clock.
4. Route/controller + integration test (`200`, `401` wrong secret, `400` missing fields).
5. `requireAuth(scopes)` middleware + tests.
6. Postman: drop `[PLANNED]` from _Get Access Token_; assertions now run.

## 3. Codebase exploration

Good questions to start a session:

> _How does a request flow from app.ts to the error handler? Which file decides whether a module is mounted?_
>
> _Where is X-Request-Id generated and where does it appear in the response?_

For broad searches Claude can delegate to an Explore subagent, so only the conclusion lands in your context.

## 4. Context management

- One feature per session. Use `/clear` between unrelated tasks (e.g. after finishing Beneficiaries).
- `/compact` with a focus hint when a long session drifts: `/compact keep the payment state machine decisions`.
- Point at files instead of pasting: `@src/modules/payments/README.md`.
- Put durable decisions in `docs/DECISIONS/` or `CLAUDE.md`, not just in chat. Chat history is not memory.

## 5. Multi-file implementation

Name every layer you expect so nothing is forgotten:

> _Implement GET /api/v1/accounts/{accountId}/balance: Zod params schema, repository query, service mapping
> BigInt minor units to "1500.00" strings, controller, route registration, set accounts module to implemented,
> integration tests, OpenAPI update, Postman "Get Account Balance" (remove [PLANNED]). Run verify and
> postman:lint._

## 6. Test-driven development

> _Write failing integration tests for POST /api/v1/payments covering: 202 OTP_PENDING, 400 negative amount,
> 409 duplicate clientReference, 404 unknown beneficiary. Don't implement yet. Run them and show me they fail._

Then: _Now implement until the tests pass. Do not modify the tests._

Tests use `buildTestApp()` from `tests/fixtures/app.ts` and the real SQLite test DB.

## 7. Debugging

Give Claude the evidence:

> _`npm test` fails in tests/integration/payments.test.ts with: \<paste>. The X-Request-Id in the log is
> pm-123. Find the root cause, explain it, then fix it with a regression test._

Useful hints: the `traceId` links Postman runs, server logs and error bodies, and `/ready` returning 503
usually means the DB file or migrations are missing.

## 8. Code review

- `/code-review` reviews your current diff for bugs.
- `/security-review` is worth running on auth, OTP and callback-signing changes.
- Ask for a targeted review: _Review the payment state machine for illegal transitions and race conditions on
  concurrent OTP verification._

## 9. Git workflows

The repo isn't initialised yet (see README → Git setup). Once it is:

- Work on a branch per feature: _Create branch feat/auth-token and commit the auth slice with a conventional
  commit message._
- Claude commits only when asked, and must not push or add remotes unless you say so (CLAUDE.md).
- Ask for PR descriptions that list contract changes and test evidence.

## 10. MCP (Model Context Protocol)

MCP servers give Claude extra tools. Relevant to BankSim:

- **Postman MCP server**: inspect or update cloud collections and environments, mocks, monitors. It needs
  authorisation via `/mcp` in an interactive session. Not needed for the local YAML collection, which Claude
  edits as files.
- Manage servers with `/mcp` (status/auth) or `claude mcp add …`. Prefer project-scoped config committed in
  `.mcp.json` only if it holds no secrets.

## 11. Hooks

Hooks run shell commands automatically on Claude Code events (configured in `.claude/settings.json`). Ideas:

| Event                      | Hook                          | Why                                    |
| -------------------------- | ----------------------------- | -------------------------------------- |
| After editing `*.ts`       | `npx prettier --write <file>` | consistent formatting                  |
| After editing `postman/**` | `npm run postman:lint`        | catch YAML/schema mistakes immediately |
| After editing `openapi/**` | `npm run openapi:lint`        | keep the contract valid                |
| Before `git commit`        | `npm run verify`              | never commit a red build               |

Ask Claude to set them up (the `update-config` skill), e.g. _"Whenever you edit files under postman/, run
npm run postman:lint."_

## 12. Subagents

Subagents run focused tasks in their own context.

- **Explore**: _Find every place that converts BigInt to JSON._
- **Plan**: an independent design read on the bulk-payment processing approach.
- **Custom agents** (`.claude/agents/*.md`), for example:
  - `contract-guardian`: compares the diff against `openapi/banksim.yaml` and the Postman YAML and flags
    unsynchronised or breaking changes.
  - `test-writer`: writes Vitest/Supertest tests from an OpenAPI operation.

## A complete example session (Auth module)

1. Plan Mode: _"Plan the Auth module (see section 2)."_ Approve the plan.
2. _"Write failing tests for the token endpoint."_ Check they fail.
3. _"Implement until green; then update OpenAPI and the Postman Get Access Token request."_
4. _"Run npm run verify and npm run postman:lint and show me the results."_
5. Start `npm run dev`, run `db:seed` for a known `SEED_CLIENT_SECRET`, run _2. Authentication_ in Postman.
6. `/code-review`, then commit on `feat/auth-token`.
