# BankSim – Project Specification

## Purpose

BankSim is a standalone, fictional banking API simulator. It exists to:

- practise API design, contract-first development and API testing (Postman v12, OpenAPI 3.1);
- provide a realistic but safe target for request chaining, data-driven tests, mocks, monitors and failure testing;
- serve as a learning project for AI-assisted development with Claude Code.

It is **not** a real banking system and must not contain real bank, customer, vendor (including Tally Solutions /
Connected Banking) or proprietary integration information.

## Users

| User                 | Needs                                                                                   |
| -------------------- | --------------------------------------------------------------------------------------- |
| API learner / tester | Predictable endpoints, clear errors, seeded fictional data, failure scenarios on demand |
| Client developer     | A stable contract (OpenAPI), mocks for planned endpoints, callbacks to integrate with   |
| Maintainer           | Modular code, tests, CI, simple deployment                                              |

## Functional scope

| #   | Capability                                                        | Module          | Status          |
| --- | ----------------------------------------------------------------- | --------------- | --------------- |
| 1   | Health / readiness / API metadata                                 | platform        | **Implemented** |
| 2   | Client-credentials authentication, JWT access tokens, scopes      | `auth`          | Planned         |
| 3   | Bank profiles (fictional banks, simulator settings)               | `banks`         | Planned         |
| 4   | Account details and balances                                      | `accounts`      | Planned         |
| 5   | Beneficiary registration, activation delay, deactivation          | `beneficiaries` | Planned         |
| 6   | Individual payment initiation with idempotency                    | `payments`      | Planned         |
| 7   | OTP verification / resend (simulated OTP)                         | `payments`      | Planned         |
| 8   | Payment status tracking (state machine)                           | `payments`      | Planned         |
| 9   | Bulk payments (batch + per-item status)                           | `bulk-payments` | Planned         |
| 10  | Transaction statements (date range, pagination)                   | `transactions`  | Planned         |
| 11  | Configurable failure scenarios (declines, timeouts, 5xx, latency) | `simulator`     | Planned         |
| 12  | Callback (webhook) simulation with signing and retries            | `callbacks`     | Planned         |

### Payment lifecycle (planned)

```
INITIATED → OTP_PENDING → PROCESSING → COMPLETED
                 │              └────→ FAILED (failureCode/failureReason)
                 └── (OTP expired / attempts exceeded) → FAILED
COMPLETED → REVERSED (simulated reversal)
```

## Non-functional requirements

- **Runnable locally in minutes**: Node 24 + SQLite, no external services.
- **Contract-first**: OpenAPI is the source of truth; Postman tests verify it.
- **Observability**: structured JSON logs, `X-Request-Id` correlation on every response and error.
- **Safety**: secrets never committed; inputs validated; internal error details never leaked.
- **Quality gates**: lint, typecheck, tests, build and OpenAPI lint in CI.
- **Deployability**: single container with a persistent volume; ready for AWS EC2.

## Out of scope (initial version)

Real payment rails, real OTP delivery (SMS/email), multi-tenant user management UI, Redis/Kafka/Kubernetes,
horizontal scaling (SQLite is single-node by design).
