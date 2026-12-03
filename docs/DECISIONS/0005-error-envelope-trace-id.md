# 0005 – Standard error envelope and X-Request-Id correlation

- Status: Accepted
- Date: 2026-12-03

## Context

API testers need predictable errors they can assert on, and a way to connect a failing Postman request to
server logs.

## Decision

- Every error response is `{ "error": { "code", "message", "details"?, "traceId" } }`.
- `code` comes from a closed list (`ErrorCode` in `src/common/errors.ts`, mirrored in OpenAPI). Codes are
  added, never renamed.
- Unknown errors become `500 INTERNAL_ERROR` with a generic message; the real error is only logged.
- `traceId` middleware accepts a caller's `X-Request-Id` if it matches `[A-Za-z0-9._:-]{1,128}`, otherwise
  generates a UUID. It is echoed in the response header, used as the pino-http request id, and included in
  error bodies.
- `/ready` is the exception: it returns its own readiness body with 503 so load balancers and humans can read
  check details.

## Consequences

- Postman tests can assert error codes generically (see _Unknown Route Returns Error Envelope_).
- Log search by trace ID works across Postman, server logs and client bug reports.
- Unsafe or overly long caller IDs are replaced, which prevents log injection.
