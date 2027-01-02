import mysql from 'mysql2/promise';

const NONE = { ping: async () => false, close: async () => {} };
// The MySQL server is shared, so its own defaults can't be relied on. Without strict mode, it would quietly change an impossible value to fit,
// and a server that defaults to MyISAM would create tables without transactions or foreign keys.
const SESSION = { sql: `SET SESSION sql_mode = 'TRADITIONAL,ONLY_FULL_GROUP_BY', time_zone = '+00:00', default_storage_engine = InnoDB`, timeout: 5000 };

// MySQL 8 sends a key to hide the password with. Trusting it is safe only because MySQL is on the same machine, so nobody is in between.
// Days stay text, so no time zone can move one.
const options = settings => ({ ...settings, connectTimeout: 2000, allowPublicKeyRetrieval: true, timezone: 'Z', dateStrings: ['DATE'] });

// One connection, for a command that runs and stops.
export async function connect(settings) {
  const connection = await mysql.createConnection(options(settings));
  await connection.query(SESSION);
  return connection;
}

export function openDatabase(settings, log) {
  if (!settings) { log.warn('no DATABASE_HOST, so there is no database'); return NONE; }
  const pool = mysql.createPool({ ...options(settings), connectionLimit: 10 });
  const ready = new WeakMap();
  pool.on('connection', connection => ready.set(connection, connection.promise().query(SESSION)));
  // A connection that failed or timed out is thrown away. Giving it back would fill the pool with dead ones.
  const ask = async () => {
    const connection = await pool.getConnection();
    try { await ready.get(connection.connection); await connection.query({ sql: 'SELECT 1', timeout: 5000 }); connection.release(); } catch (err) { connection.destroy(); throw err; }
  };
  return {
    ping: () => ask().then(() => true, err => { log.error({ code: err.code }, 'the database did not answer'); return false; }),
    close: () => pool.end(),
  };
}
