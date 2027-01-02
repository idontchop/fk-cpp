import mysql from 'mysql2/promise';

const NONE = { ping: async () => false, close: async () => {} };
// The MySQL server is shared, so its own defaults can't be relied on. Without strict mode, it would quietly change an impossible value to fit.
const SESSION = `SET SESSION sql_mode = 'TRADITIONAL,ONLY_FULL_GROUP_BY', time_zone = '+00:00'`;

export function openDatabase(settings, log) {
  if (!settings) { log.warn('no DATABASE_HOST, so there is no database'); return NONE; }
  // MySQL 8 sends a key to hide the password with. Trusting it is safe only because MySQL is on the same machine, so nobody is in between.
  // Days stay text, so no time zone can move one.
  const pool = mysql.createPool({ ...settings, connectionLimit: 10, connectTimeout: 2000, allowPublicKeyRetrieval: true, timezone: 'Z', dateStrings: ['DATE'] });
  pool.on('connection', connection => connection.query(SESSION, err => { if (err) { log.error({ code: err.code }, 'a database connection could not be set up'); connection.destroy(); } }));
  return {
    ping: () => pool.query({ sql: 'SELECT 1', timeout: 5000 }).then(() => true, err => { log.error({ code: err.code }, 'the database did not answer'); return false; }),
    close: () => pool.end(),
  };
}
