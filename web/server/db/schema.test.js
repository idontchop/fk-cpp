// Runs against an empty, throwaway MySQL 8.0 on this machine: TEST_MYSQL_PORT, and TEST_MYSQL_ROOT_PASSWORD if root has one.
// It creates the real databases and logins there, and stops if they already exist.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { connect } from './database.js';
import { migrate, readMigrations, statements } from './migrate.js';

const port = Number(process.env.TEST_MYSQL_PORT), skip = port ? false : 'needs TEST_MYSQL_PORT';
const now = new Date('2027-01-02T05:06:07.089Z'), day = '2027-01-02', clock = { now: () => now }, id = () => randomBytes(16);
const passwords = {}, open = [];
let root, owner, game, reader;
const as = async (user, database = 'fk_dv') => { const c = await connect({ host: '127.0.0.1', port, user, password: passwords[user], database }); open.push(c); return c; };
const insert = async (table, row) => { const keys = Object.keys(row); const [r] = await game.execute(`INSERT INTO ${table} (${keys}) VALUES (${keys.map(() => '?')})`, Object.values(row).map(v => v?.constructor === Object ? JSON.stringify(v) : v)); return r.insertId; };
const refused = (promise, code) => assert.rejects(promise, err => { assert.match(err.code ?? err.message, code); return true; });
const DENIED = /ACCESS_DENIED|DBACCESS_DENIED/, IMPOSSIBLE = /ER_(CHECK_CONSTRAINT_VIOLATED|WARN_DATA_OUT_OF_RANGE|DATA_TOO_LONG|BAD_NULL_ERROR)/, TWICE = /ER_DUP_ENTRY/;
const tables = async c => (await c.query('SELECT table_name AS t, engine AS e, table_collation AS c FROM information_schema.tables WHERE table_schema = DATABASE() ORDER BY 1'))[0];

const account = async () => { const a = id(); await insert('account', { id: a, created_at: now, last_seen_at: now }); return a; };
const preview = async () => insert('shard', { name: randomBytes(8).toString('hex'), opened_at: now, kind: 'preview', numbers: '{"meal":30}' });
// newplayer(), medival.cpp
const fresh = async (over = {}) => ({ id: id(), shard_id: await preview(), account_id: await account(), name: 'Traveler', sex: 'F', town: 'H', location: 'Z', strength: 3, dexterity: 3, aim: 6, skill: 1, experience: 1, training_points: 0, honor: 1, kills: 0,
  hit_points: 30, max_hit_points: 30, hunger: 'A', coins: 40, hole_coins: 5, short_weapon: 'dagger', long_weapon: null, ammo: 0, armour: null, shield: null, fish: 0, skins: 0, meat: 0, bread: 2, dragon_scales: 0, horse: 0, fur_suit: 0, undead_scarab: 0,
  magic: 2, max_magic: 2, companion: null, companion_attack: 0, turns_left: 50, hunts_left: 10, fishing_left: 10, mountains_left: 10, farm_raids_left: 3, player_fights_left: 2, jokes_left: 0, well_visited: 0, talked_today: 0,
  first_hunt_done: 0, fairies_used: 0, quick_fights: 0, moment: 0, last_answer: null, game_day: day, created_at: now, last_played_at: now, last_ai_play_at: null, ...over });
const HIGHEST = { name: 'N'.repeat(19), strength: 22, dexterity: 22, aim: 20, skill: 25, experience: 60000, training_points: 100, honor: 30000, kills: 60000, hit_points: 400, max_hit_points: 220, hunger: 'D', coins: 60000, hole_coins: 60000, ammo: 30,
  fish: 10, skins: 10, meat: 10, bread: 10, dragon_scales: 10, horse: 1, fur_suit: 1, undead_scarab: 1, magic: 60, max_magic: 40, companion: 'tiashi', companion_attack: 50, turns_left: 1000, hunts_left: 1000, fishing_left: 1000, mountains_left: 1000,
  farm_raids_left: 1000, player_fights_left: 1000, jokes_left: 1000, well_visited: 1, talked_today: 1, first_hunt_done: 1, fairies_used: 1, quick_fights: 1, moment: 4294967295, last_answer: { say: ['é', '🐉'] }, last_ai_play_at: now };

before(async () => {
  if (skip) return;
  passwords.root = process.env.TEST_MYSQL_ROOT_PASSWORD; root = await as('root', 'mysql');
  for (const sql of statements(readFileSync(new URL('../../../deploy/create-databases.sql', import.meta.url), 'utf8'))) {
    const [rows] = await root.query(sql); if (Array.isArray(rows)) for (const r of rows) passwords[r.user] = r['generated password'];
  }
  for (const user of ['fk_dv_owner', 'fk_dv']) await root.query(`RENAME USER '${user}'@'172.16.0.0/255.240.0.0' TO '${user}'@'127.0.0.1'`); // tests don't run in a container
  owner = await as('fk_dv_owner'); await migrate(owner, { clock });
  game = await as('fk_dv'); reader = await as('fk_dv_read');
});
after(() => Promise.all(open.map(c => c.end())));

test('a second run changes nothing', { skip }, async () => {
  const was = await tables(owner); assert.deepEqual(await migrate(owner, { clock }), []); assert.deepEqual(await tables(owner), was);
  for (const t of was) { assert.equal(t.e, 'InnoDB', t.t); assert.equal(t.c, 'utf8mb4_0900_ai_ci', t.t); }
});
test('each login can do its own work and no more', { skip }, async () => {
  for (const c of [game, reader]) for (const sql of ['CREATE TABLE extra (a INT)', 'DROP TABLE report', 'ALTER TABLE report ADD a INT', 'CREATE DATABASE extra']) await refused(c.query(sql), DENIED);
  for (const sql of [`DELETE FROM account`, `UPDATE account SET created_at = '2027-01-01'`, `INSERT INTO reset VALUES ('2027-01-01', '2027-01-01', NULL)`]) await refused(reader.query(sql), DENIED);
  for (const user of ['fk_dv_owner', 'fk_dv', 'fk_dv_read']) await refused(as(user, 'fk_prod'), DENIED);
  for (const { t } of await tables(owner)) await reader.query(`SELECT * FROM \`${t}\` LIMIT 1`);
});
test('a migration that fails partway can be finished, and its table read', { skip }, async () => {
  const n = readMigrations().length + 1, later = (...sql) => [...readMigrations(), { file: 'later.sql', number: n, name: 'later', statements: sql }];
  const one = 'CREATE TABLE IF NOT EXISTS later_one (a INT)', two = 'CREATE TABLE IF NOT EXISTS later_two (a INT)';
  await assert.rejects(migrate(owner, { clock, migrations: later(one, 'CREATE TABLE oops') }), /later\.sql, statement 2/);
  assert.deepEqual(await migrate(owner, { clock, migrations: later(one, two) }), ['later.sql']);
  for (const t of ['later_one', 'later_two']) { await reader.query(`SELECT * FROM ${t}`); await owner.query(`DROP TABLE ${t}`); }
  await owner.query('DELETE FROM migration WHERE number = ?', [n]);
});
test('two migrations never run together', { skip }, async () => {
  const other = await as('fk_dv_owner'); await other.query(`SELECT GET_LOCK('fk_dv.migrate', 0)`);
  await assert.rejects(migrate(owner, { clock, wait: 0 }), /another migration is running/); await other.query(`SELECT RELEASE_LOCK('fk_dv.migrate')`); assert.deepEqual(await migrate(owner, { clock, wait: 0 }), []);
});
test('a new character and one at every limit come back unchanged', { skip }, async () => {
  for (const p of [await fresh(), await fresh(HIGHEST), await fresh({ honor: -30000, hit_points: 0, companion_attack: -1, town: '*' })]) {
    await insert('player', p); const [[row]] = await game.execute('SELECT * FROM player WHERE id = ?', [p.id]); assert.deepEqual({ ...row }, p);
  }
});
test('impossible values are refused', { skip }, async () => {
  const over = Object.entries(HIGHEST).filter(([k, v]) => typeof v === 'number').map(([k, v]) => [k, v + 1]), under = over.filter(([k]) => !['honor', 'companion_attack'].includes(k)).map(([k]) => [k, -1]);
  for (const [k, v] of [...over, ...under, ['honor', -30001], ['companion_attack', -2], ['skill', 0], ['name', 'N'.repeat(20)], ['name', ''], ['name', '  '], ['name', 'Jose '], ['name', null], ['sex', 'X'], ['town', 'Z'], ['hunger', 'E'], ['hunger', 'a'], ['coins', null]])
    await assert.rejects(insert('player', await fresh({ [k]: v })), err => { assert.match(err.code, IMPOSSIBLE, `${k} = ${v}`); return true; }, `${k} = ${v} was accepted`);
});
test('names are unique in a shard, and an account has one character there', { skip }, async () => {
  const p = await fresh({ name: 'José' }); await insert('player', p);
  await refused(fresh({ shard_id: p.shard_id, name: 'JOSE' }).then(q => insert('player', q)), TWICE);
  await refused(fresh({ shard_id: p.shard_id, account_id: p.account_id, name: 'Other' }).then(q => insert('player', q)), TWICE);
  await insert('player', await fresh({ account_id: p.account_id, name: 'José' }));
});
test('sign-in IDs must match exactly', { skip }, async () => {
  const row = { provider: 'test', subject: 'abc', account_id: await account(), created_at: now }; await insert('identity', row); await insert('identity', { ...row, subject: 'ABC' });
  await refused(insert('identity', row), TWICE); await refused(insert('identity', { ...row, provider: 'other' }), IMPOSSIBLE);
});
test('only one race has a living king, and a preview has no path', { skip }, async () => {
  const path_id = id(); await insert('story_path', { id: path_id, name: 'path', content: '{}', enabled: 1, created_at: now });
  const race = name => ({ name, opened_at: now, kind: 'race', path_id, numbers: '{}' }), first = await insert('shard', race('first'));
  await refused(insert('shard', race('second')), TWICE); await game.execute('UPDATE shard SET king_fell_at = ? WHERE id = ?', [now, first]); await insert('shard', race('second'));
  await refused(insert('shard', { ...race('third'), kind: 'preview' }), IMPOSSIBLE); await refused(insert('shard', { ...race('third'), path_id: null }), IMPOSSIBLE);
  const part = { path_id: null, slot: 'gem', name: 'cave', content: '{}', source: 'added', enabled: 1, created_at: now }; await insert('story_part', { id: id(), ...part });
  await refused(insert('story_part', { id: id(), ...part }), TWICE); await insert('story_part', { id: id(), ...part, path_id });
});
test('one open visit, ten spells, and a play key only for an AI', { skip }, async () => {
  const p = await fresh(); await insert('player', p);
  const visit = () => ({ id: id(), player_id: p.id, seed: id(), game_day: day, rules_version: 'abc', started_at: now }), v = visit(); await insert('visit', v);
  await refused(insert('visit', visit()), TWICE); await game.execute('UPDATE visit SET ended_at = ? WHERE id = ?', [now, v.id]); await insert('visit', visit());
  const choice = { visit_id: v.id, number: 1, choice: 'A', made_by: 'player', made_at: now }; await insert('choice', choice); await refused(insert('choice', choice), TWICE); await refused(insert('choice', { ...choice, number: 2, made_by: 'ai' }), IMPOSSIBLE);
  for (let slot = 1; slot <= 10; slot++) await insert('player_spell', { player_id: p.id, slot, spell: `spell${slot}` }); await refused(insert('player_spell', { player_id: p.id, slot: 11, spell: 'more' }), IMPOSSIBLE);
});
test('removing a player keeps their letters, news and titles, and frees the gem', { skip }, async () => {
  const p = await fresh(), q = await fresh({ shard_id: p.shard_id, name: 'Friend' }), at = { shard_id: p.shard_id, created_at: now }; await insert('player', p); await insert('player', q);
  await game.execute('UPDATE shard SET gem_player_id = ? WHERE id = ?', [p.id, p.shard_id]); await insert('title', { account_id: p.account_id, shard_id: p.shard_id, title: 'King', player_name: p.name, awarded_at: now });
  await insert('quest_step', { player_id: p.id, quest: 'king', step: 7, reached_at: now }); await insert('visit', { id: id(), player_id: p.id, seed: id(), game_day: day, rules_version: 'abc', started_at: now });
  await insert('log_entry', { player_id: p.id, game_day: day, kind: 'note', text: 'hi', by_ai: 0, created_at: now }); await insert('news', { ...at, game_day: day, kind: 'gem', text: 'found', player_id: p.id });
  const letter = { shard_id: p.shard_id, from_player_id: p.id, to_player_id: q.id, text: `${'x'.repeat(72)}\n`.repeat(3).trim(), coins: 60000, sent_at: now }, l = await insert('letter', letter); await refused(insert('letter', { ...letter, coins: 60001 }), IMPOSSIBLE);
  const r = await insert('remark', { ...at, place: 'tavern', player_id: p.id, text: 'x'.repeat(79) }), report = { reporter_id: p.id, reason: 'rude', created_at: now };
  await insert('report', { ...report, letter_id: l }); await insert('report', { ...report, remark_id: r }); await refused(insert('report', { ...report, letter_id: l, remark_id: r }), IMPOSSIBLE); await refused(insert('report', report), IMPOSSIBLE);
  await game.execute('DELETE FROM player WHERE id = ?', [p.id]);
  const count = async (sql, v) => (await game.execute(`SELECT COUNT(*) AS n FROM ${sql}`, v))[0][0].n;
  assert.equal(await count('letter WHERE id = ? AND from_player_id IS NULL AND coins = 60000', [l]), 1); assert.equal(await count('news WHERE shard_id = ?', [p.shard_id]), 1); assert.equal(await count('title WHERE account_id = ?', [p.account_id]), 1);
  assert.equal(await count('shard WHERE id = ? AND gem_player_id IS NULL', [p.shard_id]), 1); assert.equal(await count('remark WHERE id = ?', [r]), 0); assert.equal(await count('report WHERE letter_id = ? AND reporter_id IS NULL', [l]), 1);
});
