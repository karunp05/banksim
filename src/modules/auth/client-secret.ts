import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

/**
 * Client secrets are stored as `scrypt$<salt>$<hash>` (base64url). The plain
 * secret is never stored or logged. scrypt runs asynchronously so a token
 * request does not block the event loop.
 */
const KEY_LENGTH = 64;
const SALT_BYTES = 16;

function deriveKey(secret: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(secret, salt, KEY_LENGTH, (err, key) => {
      if (err) reject(err);
      else resolve(key);
    });
  });
}

export async function hashClientSecret(secret: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const key = await deriveKey(secret, salt);
  return `scrypt$${salt.toString('base64url')}$${key.toString('base64url')}`;
}

/** Constant-time comparison of a presented secret with a stored hash. */
export async function verifyClientSecret(secret: string, storedHash: string): Promise<boolean> {
  const [scheme, salt, hash] = storedHash.split('$');
  if (scheme !== 'scrypt' || !salt || !hash) return false;
  const expected = Buffer.from(hash, 'base64url');
  if (expected.length !== KEY_LENGTH) return false;
  const actual = await deriveKey(secret, Buffer.from(salt, 'base64url'));
  return timingSafeEqual(actual, expected);
}
