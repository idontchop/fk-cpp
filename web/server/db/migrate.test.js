import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readMigrations, statements } from './migrate.js';

test('statements are split at the end of a line, without comments', () => assert.deepEqual(statements(`-- one; two\r\nSELECT ';';\r\n\r\nSELECT\n  2;\n`), [`SELECT ';'`, 'SELECT\n  2']));
test('a file out of order or badly named is refused by name', t => {
  const folder = mkdtempSync(join(tmpdir(), 'fk-')), at = pathToFileURL(folder + '/'); t.after(() => rmSync(folder, { recursive: true }));
  writeFileSync(join(folder, '002-late.sql'), 'SELECT 1;'); assert.throws(() => readMigrations(at), /002-late\.sql: expected number 1/);
  writeFileSync(join(folder, 'notes.sql'), ''); assert.throws(() => readMigrations(at), /notes\.sql: must be named/);
});
// MySQL can't undo a table change. Creating tables can be repeated, and a lone statement leaves nothing behind when it fails.
for (const m of readMigrations()) test(`${m.file} can be run again after failing partway`, () => {
  const other = m.statements.filter(s => !/^(CREATE TABLE IF NOT EXISTS|SET) /.test(s)); assert.ok(!other.length || m.statements.length === 1, `give this statement a file of its own: ${other[0]?.slice(0, 80)}`);
});
