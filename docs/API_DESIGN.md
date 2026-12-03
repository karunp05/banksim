# API Design Guidelines

The contract lives in [`openapi/banksim.yaml`](../openapi/banksim.yaml) (OpenAPI 3.1). This document records the
conventions every endpoint follows.

## Base paths and versioning

- Platform endpoints (unversioned): `GET /health`, `GET /ready`.
- Business API: `/api/v1/...`. A breaking change requires `/api/v2` or explicit approval (CLAUDE.md).
- `GET /api/v1` returns API metadata and each module's status (`planned` / `implemented`).

## Implemented vs planned

| Marker                                                            | Meaning                                       |
| ----------------------------------------------------------------- | --------------------------------------------- |
| OpenAPI tag `Planned`, `x-status: planned`, summary `[PLANNED] …` | Designed, not implemented; server returns 404 |
| Postman request name `[PLANNED] …`                                | Same; assertions are skipped while 404        |
| Module `status: 'planned'` in `src/modules/<name>/index.ts`       | Router not mounted                            |

Planned shapes are drafts until implemented; changing them before implementation is allowed with approval.
Once implemented, the contract is **approved** and must not change silently.

## Resource and naming conventions

- Plural nouns, kebab-case paths: `/bulk-payments`, `/beneficiaries/{beneficiaryId}`.
- JSON fields in `camelCase`. Enum values in `UPPER_SNAKE_CASE`.
- IDs are UUIDs. Client-provided references (`clientReference`, `batchReference`) are unique strings ≤ 64 chars.
- Collections return `{ "data": [...] }` (+ `page` when paginated: `page`, `pageSize` query params).

## Money

```json
{ "value": "1500.00", "currency": "INR" }
```

Decimal **string** with up to 2 fraction digits + ISO 4217 code. Stored as BigInt minor units.

## Authentication (implemented)

`POST /api/v1/auth/token` with `clientId` / `clientSecret` (optional `scope`) →
`{ accessToken, tokenType: "Bearer", expiresIn, scope }`, sent with `Cache-Control: no-store`.

- Token: HS256 JWT signed with `JWT_SECRET`; claims `sub` (clientId), `bankId`, `scope`, `iss: banksim`,
  `aud: banksim-api`, `jti`, `iat`, `exp` (`JWT_EXPIRES_IN`, default 15m).
- Omitted `scope` → all scopes granted to the client; a requested scope not granted → `403 FORBIDDEN`.
- Unknown client, wrong secret and disabled client all → `401 UNAUTHORIZED` "Invalid client credentials"
  (no client enumeration; unknown clients are checked against a dummy hash to equalise timing).
- Protected routes use `createRequireAuth(config.JWT_SECRET)(...scopes)` from the auth module: missing/invalid/
  expired token → `401` with `WWW-Authenticate: Bearer`; missing scope → `403`. Claims via `getAuth(res)`.
- Scopes in use: `accounts:read`, `beneficiaries:write`, `payments:write`, `transactions:read`.

## Idempotency (planned)

`POST /payments` accepts an `Idempotency-Key` header and requires a unique `clientReference`. A retry with
the same key and body returns the original result; a different body returns `409 CONFLICT`.

## Status codes

| Code      | Use                                                                    |
| --------- | ---------------------------------------------------------------------- |
| 200       | Successful read/update                                                 |
| 201       | Resource created synchronously (beneficiary, subscription)             |
| 202       | Accepted for asynchronous processing (payment, bulk batch, OTP resend) |
| 204       | Success without body (delete/reset)                                    |
| 400       | `VALIDATION_ERROR`, `INVALID_JSON`                                     |
| 401 / 403 | `UNAUTHORIZED` / `FORBIDDEN`                                           |
| 404       | `NOT_FOUND` (unknown route or resource)                                |
| 409       | `CONFLICT` (duplicate reference, invalid state transition)             |
| 413       | `PAYLOAD_TOO_LARGE` (> 1 MB body)                                      |
| 500       | `INTERNAL_ERROR` (details never exposed)                               |
| 503       | `SERVICE_UNAVAILABLE`; `/ready` returns 503 with its own body          |

## Error envelope

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [{ "location": "body", "path": "amount.value", "message": "Required" }],
    "traceId": "3f2b8c1e-8a4d-4c55-9b1f-2d7f6a0e9c11"
  }
}
```

Error codes are part of the contract (`ErrorCode` in `src/common/errors.ts`, enum in OpenAPI `ErrorResponse`).
Add codes; do not rename or repurpose existing ones.

## Correlation

Every response carries `X-Request-Id`. Callers may send their own (`[A-Za-z0-9._:-]{1,128}`); otherwise a UUID
is generated. The same value appears in logs and in `error.traceId`. The Postman collection sets it per request.

## Simulator controls (planned)

Failure scenarios are switched via `/api/v1/simulator/scenarios/active` (e.g. `INSUFFICIENT_FUNDS`,
`BANK_TIMEOUT`, `BANK_DOWN_503`, `OTP_ALWAYS_INVALID`, `SLOW_RESPONSE`), optionally per bank and with a probability.
These endpoints must be disabled or protected in any shared deployment.
