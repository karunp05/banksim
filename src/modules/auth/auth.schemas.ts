import { z } from 'zod';

const SCOPE_PATTERN = /^[a-z][a-z_-]*:[a-z][a-z_-]*( [a-z][a-z_-]*:[a-z][a-z_-]*)*$/;

/** POST /api/v1/auth/token request body (client-credentials grant). */
export const tokenRequestSchema = z.object({
  clientId: z.string().trim().min(1).max(100),
  clientSecret: z.string().min(1).max(200),
  scope: z
    .string()
    .trim()
    .max(500)
    .regex(
      SCOPE_PATTERN,
      'scope must be space-separated values like "accounts:read payments:write"',
    )
    .optional(),
});

export type TokenRequest = z.infer<typeof tokenRequestSchema>;

export interface TokenResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  scope: string;
}
