import test from 'node:test';
import assert from 'node:assert/strict';
import { tavern, newPlayer, maintain, gainExp } from './rules.js';
async function play(keys, over = {}) {
  const p = { ...newPlayer(0), hitpts: 34, totalhit: 40, exp: 180, skill: 2, coins: 250, hunger: 'C', log: [['Bartender', 'hi']], ...over }, said = []; keys = [...keys];
  const io = { say: t => { said.push(t); }, pause() {}, scene() {}, changed() {},
    async choose(o) { const k = keys.shift(); assert.ok(o.some(x => x[0] === k), `${k} not offered`); return k; }, async ask() { return keys.shift(); } };
  const end = await tavern(io, p); assert.equal(keys.length, 0); return { p, end, text: said.join('\n') };
}
test('meal costs 30 and fills you; refused when stuffed or broke', async () => {
  let r = await play('OYOL'); assert.equal(r.p.coins, 220); assert.equal(r.p.hunger, 'A'); assert.match(r.text, /not hungry at all/); assert.equal(r.p.hitpts, 34);
  r = await play('OL', { coins: 29 }); assert.equal(r.p.coins, 29); assert.match(r.text, /enough coins/);
  r = await play('ONL'); assert.equal(r.p.coins, 250);
});
test("Troll's Sweat costs 4 and heals 28", async () => {
  let r = await play('GTYL', { hitpts: 5, totalhit: 100 }); assert.equal(r.p.hitpts, 33); assert.equal(r.p.coins, 246);
  r = await play('GTYL', { hitpts: 72, totalhit: 100 }); assert.equal(r.p.hitpts, 100);
  r = await play('GTYL', { hitpts: 71, totalhit: 100 }); assert.equal(r.p.hitpts, 99);
  r = await play('GTNG L'); assert.equal(r.p.coins, 250);
});
test("Dragon's Blood costs 12 and heals fully; H does not ask first", async () => {
  for (const k of ['GDYL', 'HL']) { const r = await play(k, { hitpts: 1, totalhit: 200 }); assert.equal(r.p.hitpts, 200); assert.equal(r.p.coins, 238); }
  for (const k of ['GDL', 'HL']) { const r = await play(k, { coins: 11, hitpts: 1 }); assert.equal(r.p.hitpts, 1); assert.equal(r.p.coins, 11); }
});
test('conversation pays 2 experience once a day', async () => {
  const r = await play(['J', 'Y', 'Down with the king', 'J', 'Y', 'Again', 'J', 'N', 'J', 'Y', '', 'L']);
  assert.equal(r.p.exp, 182); assert.equal(r.p.log.length, 3);
  maintain(r.p, 1); assert.equal(r.p.conv, false); assert.equal(r.p.hunger, 'D'); assert.equal(r.p.hitpts, 40);
});
test('experience raises skill and training points', () => {
  const p = { ...newPlayer(0), skill: 2, exp: 249 }; gainExp({ say() {}, changed() {} }, p, 2); assert.equal(p.skill, 3); assert.equal(p.trainpts, 2);
});
test('patrons answer exact words, any case; blank says bye', async () => {
  const r = await play(['S', 'KING', 'taunt spell', 'constructor', 'soldier', '', 'B']);
  assert.equal(r.end, 'B'); assert.match(r.text, /won't drink to/); assert.match(r.text, /letter M/); assert.equal(r.text.match(/What's that you say/g).length, 2); assert.match(r.text, /LEAVE!/);
});
test('bartender asks for a title once', async () => { const r = await play('TFTL'); assert.match(r.text, /Sorry, milady/); });
