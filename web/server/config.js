// Every setting the server takes, from environment variables. Passwords come from files, so they never show in `docker inspect`.
import { readFileSync } from 'node:fs';

const number = (name, text) => { const n = Number(text); if (!Number.isInteger(n) || n < 0 || n > 65535) throw new Error(`${name} must be a port number`); return n; };

export const readConfig = env => ({
  host: env.HOST || '127.0.0.1',
  port: number('PORT', env.PORT || 8090),
  commit: env.COMMIT || 'unknown',
  // Without an address the game still runs, and /api/health says there is no database.
  database: env.DATABASE_HOST ? {
    host: env.DATABASE_HOST, port: number('DATABASE_PORT', env.DATABASE_PORT || 3306), database: env.DATABASE_NAME || 'fk_dv', user: env.DATABASE_USER || 'fk_dv',
    password: env.DATABASE_PASSWORD_FILE ? readFileSync(env.DATABASE_PASSWORD_FILE, 'utf8').trim() : undefined,
  } : null,
});
