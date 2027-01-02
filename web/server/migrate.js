// Brings the database up to date, then stops. Run with: npm run migrate, as the login that owns the tables.
import { clock } from './clock.js';
import { readConfig } from './config.js';
import { connect } from './db/database.js';
import { migrate } from './db/migrate.js';

const { database } = readConfig(process.env);
if (!database) throw new Error('DATABASE_HOST is not set');
const connection = await connect(database);
try {
  const done = await migrate(connection, { clock });
  console.log(done.length ? `Applied ${done.join(', ')}` : 'Nothing to apply');
} finally { await connection.end(); }
