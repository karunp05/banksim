# Module: auth

**Status:** IMPLEMENTED – client-credentials authentication and JWT access tokens.

## Endpoints

| Method | Path                 | Purpose                                               |
| ------ | -------------------- | ----------------------------------------------------- |
| `POST` | `/api/v1/auth/token` | Exchange clientId/clientSecret for a JWT access token |

Contract: `openapi/banksim.yaml` → `createAccessToken`. Postman: folder **2. Authentication**.

| Situation                                       | Response                                                         |
| ----------------------------------------------- | ---------------------------------------------------------------- |
| Valid credentials                               | `200` `{ accessToken, tokenType, expiresIn, scope }`, `no-store` |
| Missing/invalid fields, malformed scope         | `400 VALIDATION_ERROR`                                           |
| Unknown client / wrong secret / disabled client | `401 UNAUTHORIZED` "Invalid client credentials"                  |
| Scope not granted to the client                 | `403 FORBIDDEN`                                                  |

## Files

```
auth/
  index.ts             # FeatureModule + public API (createRequireAuth, getAuth, hashClientSecret)
  auth.routes.ts       # POST /token → validate(tokenRequestSchema) → controller
  auth.controller.ts   # HTTP mapping, Cache-Control: no-store
  auth.service.ts      # credential check, scope negotiation, token issuance
  auth.schemas.ts      # Zod request schema + response type
  client-secret.ts     # async scrypt hash/verify (scrypt$salt$hash), constant-time compare
  access-token.ts      # sign/verify HS256 JWT (iss/aud/exp/jti checks), scope parsing
  require-auth.ts      # Bearer middleware for other modules (401/403)
```

## Protecting another module's routes

```ts
import { createRequireAuth, getAuth } from '../auth/index.js';

export function createAccountsRouter(context: ModuleContext): Router {
  const requireAuth = createRequireAuth(context.config.JWT_SECRET);
  const router = Router();
  router.get('/', requireAuth('accounts:read'), (req, res) => {
    const { clientId, bankId, scopes } = getAuth(res);
    // ...
  });
  return router;
}
```

## Credentials for local testing

Demo clients `aurora-demo-client` and `meridian-demo-client` are created by `npm run db:seed` with the secret in
`SEED_CLIENT_SECRET` (`.env`). Change the secret by editing `.env` and re-running the seed.

## Not yet implemented

- Rate limiting / lockout for repeated failed attempts
- Token revocation (tokens are valid until `exp`; keep `JWT_EXPIRES_IN` short)
- Key rotation (single `JWT_SECRET`)
