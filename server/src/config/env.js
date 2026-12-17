import 'dotenv/config';
import path from 'node:path';

/**
 * Reads and validates runtime configuration from environment variables.
 * Never provides hardcoded fallback secrets.
 */
export function getConfig(overrides = {}) {
  const jwtSecret = overrides.jwtSecret ?? process.env.JWT_SECRET;
  if (!jwtSecret || jwtSecret.length < 16) {
    throw new Error(
      'Missing or weak JWT_SECRET environment variable (minimum 16 characters required).'
    );
  }

  const rawPort = overrides.port ?? process.env.PORT ?? '5000';
  const port = Number(rawPort);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error(`Invalid PORT environment variable: ${rawPort}`);
  }

  const dbPath =
    overrides.dbPath ??
    process.env.DB_PATH ??
    path.resolve(process.cwd(), 'data', 'rbac.db');

  return {
    port,
    clientOrigin: overrides.clientOrigin ?? process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
    dbPath,
    jwtSecret,
    jwtExpiresIn: overrides.jwtExpiresIn ?? process.env.JWT_EXPIRES_IN ?? '1d',
  };
}
