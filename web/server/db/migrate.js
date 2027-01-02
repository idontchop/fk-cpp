// Runs the migrations a database doesn't have yet, in order.
import { readdirSync, readFileSync } from 'node:fs';

const FOLDER = new URL('../migrations/', import.meta.url);
const LIST = 'CREATE TABLE IF NOT EXISTS migration (number SMALLINT UNSIGNED PRIMARY KEY, name VARCHAR(100) NOT NULL, applied_at DATETIME(3) NOT NULL)';

// A statement ends with a semicolon at the end of a line.
export const statements = sql => sql.replace(/^\s*--.*$/gm, '').split(/;\s*$/m).map(s => s.trim()).filter(Boolean);

export function readMigrations(folder = FOLDER) {
  const found = readdirSync(folder).filter(f => f.endsWith('.sql')).sort().map(file => {
    const [, number, name] = file.match(/^(\d{3})-([a-z0-9-]+)\.sql$/) ?? []; if (!number) throw new Error(`${file}: must be named like 001-accounts.sql`);
    return { file, number: Number(number), name, statements: statements(readFileSync(new URL(file, folder), 'utf8')) };
  });
  found.forEach((m, i) => { if (m.number !== i + 1) throw new Error(`${m.file}: expected number ${i + 1}`); });
  return found;
}

// MySQL can't undo a table change, so a file that fails partway is run again from its start. See web/DATABASE.md.
async function apply(connection, { file, number, name, statements }, clock) {
  for (const [i, sql] of statements.entries()) {
    try { await connection.query(sql); } catch (cause) { throw new Error(`${file}, statement ${i + 1}: ${cause.message}`, { cause }); }
  }
  await connection.execute('INSERT INTO migration VALUES (?, ?, ?)', [number, name, clock.now()]);
}

export async function migrate(connection, { clock, migrations = readMigrations(), wait = 30 }) {
  // Lock names are shared by every database on the server.
  const [[{ locked }]] = await connection.query(`SELECT GET_LOCK(CONCAT(DATABASE(), '.migrate'), ${Number(wait)}) AS locked`);
  if (locked !== 1) throw new Error('another migration is running');
  try {
    await connection.query(LIST);
    const [rows] = await connection.query('SELECT number FROM migration'), done = new Set(rows.map(r => r.number)), todo = migrations.filter(m => !done.has(m.number));
    for (const m of todo) await apply(connection, m, clock);
    return todo.map(m => m.file);
  } finally { await connection.query(`SELECT RELEASE_LOCK(CONCAT(DATABASE(), '.migrate'))`).catch(() => {}); } // A lost connection has already let go of it. Failing here would hide why it was lost.
}
