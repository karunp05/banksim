import { durationToSeconds } from '../../common/duration.js';
import { ForbiddenError, UnauthorizedError } from '../../common/errors.js';
import type { ModuleContext } from '../../common/module.js';
import { parseScopes, signAccessToken } from './access-token.js';
import type { TokenRequest, TokenResponse } from './auth.schemas.js';
import { hashClientSecret, verifyClientSecret } from './client-secret.js';

const INVALID_CREDENTIALS = 'Invalid client credentials';

// Verified against when the clientId is unknown, so unknown and known clients
// take a similar time to reject (no client-ID enumeration by timing).
let dummyHash: Promise<string> | undefined;
const getDummyHash = (): Promise<string> =>
  (dummyHash ??= hashClientSecret('banksim-dummy-secret-for-timing'));

export interface AuthService {
  issueToken(request: TokenRequest): Promise<TokenResponse>;
}

export function createAuthService({ prisma, config }: ModuleContext): AuthService {
  const expiresIn = durationToSeconds(config.JWT_EXPIRES_IN);

  return {
    async issueToken(request) {
      const client = await prisma.apiClient.findUnique({
        where: { clientId: request.clientId },
      });

      const secretMatches = await verifyClientSecret(
        request.clientSecret,
        client?.clientSecretHash ?? (await getDummyHash()),
      );

      // Same error for unknown client, wrong secret and disabled client.
      if (!client || !secretMatches || client.status !== 'ACTIVE') {
        throw new UnauthorizedError(INVALID_CREDENTIALS);
      }

      const granted = parseScopes(client.scopes);
      const requested = request.scope ? parseScopes(request.scope) : granted;
      const notGranted = requested.filter((scope) => !granted.includes(scope));
      if (notGranted.length > 0) {
        throw new ForbiddenError(`Scope not granted to this client: ${notGranted.join(' ')}`);
      }

      const accessToken = signAccessToken(
        { clientId: client.clientId, bankId: client.bankId, scopes: requested },
        config.JWT_SECRET,
        expiresIn,
      );

      return { accessToken, tokenType: 'Bearer', expiresIn, scope: requested.join(' ') };
    },
  };
}
