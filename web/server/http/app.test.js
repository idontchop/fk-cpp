import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { openDatabase } from '../db/database.js';
import { fail } from '../errors.js';
import { buildApp } from './app.js';

const silent = { warn() {}, error() {} };
function setup(t, over = {}) {
  const folder = mkdtempSync(join(tmpdir(), 'fk-')), closed = []; writeFileSync(join(folder, 'index.html'), 'the game');
  const app = buildApp({ commit: 'abc123', page: pathToFileURL(folder + '/'), clock: { now: () => new Date(0) }, logger: false, openDatabase: () => ({ ping: async () => true, close: async () => { closed.push(true); } }), ...over });
  t.after(async () => { await app.close(); rmSync(folder, { recursive: true }); });
  return { app, closed };
}
test('/ serves the game', async t => {
  const { app } = setup(t), r = await app.inject('/'); assert.equal(r.statusCode, 200); assert.equal(r.body, 'the game'); assert.match(r.headers['content-type'], /text\/html/);
});
test('/api/health gives the commit and whether the database answers', async t => {
  const r = await setup(t).app.inject('/api/health'); assert.equal(r.statusCode, 200); assert.deepEqual(r.json(), { commit: 'abc123', database: true });
});
test('/api/health survives a database that is not set, refuses, or never answers', async t => {
  const mute = createServer(() => {}).listen(0, '127.0.0.1'); await new Promise(done => mute.once('listening', done)); t.after(() => mute.close());
  const free = createServer().listen(0, '127.0.0.1'); await new Promise(done => free.once('listening', done)); const { port } = free.address(); await new Promise(done => free.close(done));
  for (const settings of [null, { host: '127.0.0.1', port }, { host: '127.0.0.1', port: mute.address().port }]) {
    const { app } = setup(t, { openDatabase: () => openDatabase(settings, silent) });
    for (let i = 0; i < 2; i++) { const r = await app.inject('/api/health'); assert.equal(r.statusCode, 503); assert.deepEqual(r.json(), { commit: 'abc123', database: false }); }
  }
});
test('errors answer with a fixed code and never the reason', async t => {
  const { app } = setup(t); app.get('/broken', async () => { throw new Error('secret detail'); }); app.get('/refused', async () => fail('bad_request')); app.get('/mistyped', async () => fail('bad_requst')); app.post('/json', async () => 'ok');
  const ask = async o => { const r = await app.inject(o); return [r.statusCode, r.json()]; };
  assert.deepEqual(await ask('/broken'), [500, { error: 'server_error' }]);
  assert.deepEqual(await ask('/mistyped'), [500, { error: 'server_error' }]);
  assert.deepEqual(await ask('/refused'), [400, { error: 'bad_request' }]);
  assert.deepEqual(await ask({ method: 'POST', url: '/json', headers: { 'content-type': 'application/json' }, body: '{oops' }), [400, { error: 'bad_request' }]);
  for (const url of ['/nowhere', '/api/nowhere', '/../package.json', '/%2e%2e/package.json']) assert.equal((await app.inject(url)).statusCode >= 400, true, url);
  assert.deepEqual(await ask('/%zz'), [400, { error: 'bad_request' }]);
  assert.deepEqual(await ask('/api/nowhere'), [404, { error: 'not_found' }]);
});
test('stopping closes the database', async t => { const { app, closed } = setup(t); await app.ready(); await app.close(); assert.deepEqual(closed, [true]); });
