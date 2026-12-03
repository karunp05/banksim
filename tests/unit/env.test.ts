import { describe, expect, it } from 'vitest';
import { ConfigError, loadConfig } from '../../src/config/env.js';

const valid = {
  NODE_ENV: 'development',
  PORT: '4000',
  DATABASE_URL: 'file:./data/x.db',
  JWT_SECRET: 'a'.repeat(32),
};

describe('loadConfig', () => {
  it('parses and coerces a valid environment, applying defaults', () => {
    const config = loadConfig(valid);
    expect(config.PORT).toBe(4000);
    expect(config.HOST).toBe('0.0.0.0');
    expect(config.LOG_LEVEL).toBe('info');
    expect(config.JWT_EXPIRES_IN).toBe('15m');
  });

  it('rejects a missing DATABASE_URL and a short JWT_SECRET', () => {
    expect(() => loadConfig({ ...valid, DATABASE_URL: undefined, JWT_SECRET: 'short' })).toThrow(
      ConfigError,
    );
    try {
      loadConfig({ ...valid, DATABASE_URL: undefined, JWT_SECRET: 'short' });
    } catch (err) {
      const issues = (err as ConfigError).issues.join('\n');
      expect(issues).toContain('DATABASE_URL');
      expect(issues).toContain('JWT_SECRET');
    }
  });

  it('rejects a non-SQLite DATABASE_URL', () => {
    expect(() => loadConfig({ ...valid, DATABASE_URL: 'postgres://x' })).toThrow(/SQLite/);
  });

  it('rejects an out-of-range PORT', () => {
    expect(() => loadConfig({ ...valid, PORT: '70000' })).toThrow(ConfigError);
  });

  it('rejects the placeholder JWT secret in production only', () => {
    const placeholder = 'change-me-local-development-only-secret-0123456789';
    expect(() => loadConfig({ ...valid, JWT_SECRET: placeholder })).not.toThrow();
    expect(() => loadConfig({ ...valid, NODE_ENV: 'production', JWT_SECRET: placeholder })).toThrow(
      /placeholder/,
    );
  });
});
