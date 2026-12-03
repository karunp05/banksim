import { pino, type Logger } from 'pino';
import type { AppConfig } from '../config/env.js';

/**
 * Structured JSON logger. In development, output is pretty-printed if
 * pino-pretty is installed (it is a devDependency, absent in production images).
 * Sensitive fields are redacted – extend `redact` when new secrets appear.
 */
export function createLogger(config: Pick<AppConfig, 'LOG_LEVEL' | 'NODE_ENV'>): Logger {
  return pino({
    level: config.LOG_LEVEL,
    base: { service: 'banksim' },
    redact: {
      paths: [
        'req.headers.authorization',
        'req.headers.cookie',
        '*.password',
        '*.clientSecret',
        '*.client_secret',
        '*.otp',
        '*.accessToken',
      ],
      censor: '[REDACTED]',
    },
    ...(config.NODE_ENV === 'development'
      ? {
          transport: {
            target: 'pino-pretty',
            options: { colorize: true, translateTime: 'SYS:HH:MM:ss.l', ignore: 'pid,hostname' },
          },
        }
      : {}),
  });
}
