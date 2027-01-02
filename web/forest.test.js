import test from 'node:test';
import assert from 'node:assert/strict';
import { forest, fight, lands, meet } from './forest.js';
import { newPlayer, maintain, load } from './rules.js';
import { hayward, hayward2, spells } from './forest-data.js';
import { MONSTERS, encounters } from './monsters.js';
const foe = n => MONSTERS.find(m => m.name === n);
function setup(keys, over = {}) {
  const p = { ...newPlayer(0), fairies: false, newp: false, ...over }, said = [], hits = []; keys = [...keys];
  const io = { say: t => { assert.ok(t); said.push(t); }, pause() {}, scene() {}, changed() {}, foe(m) { io.m = m ?? io.m; }, strike: (...a) => { hits.push(a); }, fallen() {},
    async choose(o) { const k = o.length === 1 ? o[0][0] : keys.length > 1 ? keys.shift() : keys[0]; assert.ok(o.some(x => x[0] === k), `${k} not offered in ${o}`); return k; }, async ask() { return keys.shift(); } };
  return { p, io, said, hits, text: () => said.join('\n') };
}
const seq = (...v) => n => { const x = v.length ? v.shift() : 0; assert.ok(x < n, `${x} from random(${n})`); return x; };

test('data matches the game files', () => {
  assert.equal(hayward.length + hayward2.length, 15);
  const s = foe('Savage'); assert.deepEqual([s.str, s.dex, s.aim, s.WP, s.AP, s.hit, s.surprise, s.LP, s.coins, s.skins, s.weapon], [3, 4, 5, 2, 2, 24, 5, 10, 35, 1, 'Short Sword']);
  assert.deepEqual(Object.values(spells).map(x => [x.name, x.cost, x.effects]), [['Mystical Heal', 1, [['PH', 20]]], ['Vanish', 3, [['EH', -20]]], ['Banish', 7, [['F', 50]]], ['Taunt', 4, [['ED', -5]]]]);
});
test('hit chances follow the dexterity table', () => {
  for (const [d, n, k] of [[8, 9, 8], [6, 9, 8], [5, 8, 7], [4, 8, 7], [3, 6, 5], [1, 6, 5], [0, 5, 4], [-1, 5, 4], [-2, 4, 3], [-3, 4, 3], [-4, 3, 2], [-8, 3, 2], [-9, 3, 1]]) {
    assert.equal(lands(d, m => { assert.equal(m, n); return k - 1; }), true); assert.equal(lands(d, () => k), false); }
  assert.equal(lands(9, () => assert.fail()), true);
});
test('a scripted squirrel fight: damage, loot, experience, honor', async () => {
  const { p, io, hits, text } = setup(['A']);
  // long range: nobody surprised, nobody armed. Each round: my blow, its blow, my aim, its aim, who goes first, then wording.
  // Round 1: I hit for 3-0+1-0+2, it hits for 1-1+1-0+3. Round 2: 3-0+1-0+3 finishes it.
  const dice = seq(1, 1, 0, /**/ 2, 3, 0, 0, 0, 0, 0, /**/ 3, 0, 0, 0, 0, 0);
  assert.equal(await fight(io, p, foe('Red Squirrel'), dice), true);
  assert.deepEqual(hits.map(h => [h[0], h[2]]), [['you', 6], ['foe', 4], ['you', 7]]); assert.equal(p.hitpts, 26);
  assert.equal(p.exp, 1 + 4); assert.equal(p.honor, 2); assert.equal(p.skins, 1); assert.equal(p.coins, 40); assert.match(text(), /find no coins/);
});
test('a spear kills anyone without armour, and armour reduces it', async () => {
  let s = setup(['R']); await assert.rejects(fight(s.io, s.p, foe('Savage'), seq(0, 0, 2))); assert.equal(s.p.hitpts, 0);
  s = setup(['R']); await fight(s.io, s.p, foe('Savage'), seq(0, 0, 3)); assert.equal(s.p.hitpts, 30);
  s = setup(['R'], { armor: 4 }); await fight(s.io, s.p, foe('Savage'), seq(0, 0, 2)); assert.equal(s.p.hitpts, 24);
});
test('a cornered animal can flee, which pays 10 experience', async () => {
  const { p, io, text } = setup(['A']);
  assert.equal(await fight(io, p, foe('Red Squirrel'), seq(1, 1, 0, 3, 0, 0, 0, 0, 0, 0)), false);
  assert.match(text(), /takes off into the shadows/); assert.equal(p.exp, 11); assert.equal(p.skins, 0);
  // Going first, it gets a second try and you lose your blow: thrown down, then away.
  const b = setup(['A']); assert.equal(await fight(b.io, b.p, { ...foe('Barney'), hit: 2, special1: 0 }, seq(1, 1, 0, /**/ 0, 0, 0, 0, 1, 1, 0)), false);
  assert.deepEqual(b.hits.map(h => [h[0], h[2]]), [['you', 1]]); assert.match(b.text(), /throw him to the ground[^]*into the shadows/);
});
test('only Defend tries a second special after the first', async () => {
  const twice = { ...foe('Barney'), special1: 5, spe1: 'one', special2: 6, spe2: 'two' };
  const d = setup(['D', 'R']); await fight(d.io, d.p, twice, seq(1, 1, 0, /**/ 0, 0, 1, 0)); assert.equal(d.p.hitpts, 24);
  const a = setup(['A', 'R']); await fight(a.io, a.p, twice, seq(1, 1, 0, /**/ 0, 0, 5, 4, 1, 0, 0, 0)); assert.ok(a.hits.every(h => h[3] !== 'special'));
});
test('people drop coins', async () => {
  const s = setup(['A'], { strength: 20, dex: 20 }); await fight(s.io, s.p, foe('IRS Agent')); assert.ok(s.p.coins >= 80 && s.p.coins <= 82);
});
test('magic: spends points, no enemy turn, refuses when empty', async () => {
  const s = setup(['M', '0', 'M', '0', 'M', '0', 'R'], { spells: [1], spec: 2, hitpts: 1 });
  await fight(s.io, s.p, foe('Wolf'), seq(1, 1, 0)); assert.equal(s.p.hitpts, 30); assert.equal(s.p.spec, 0); assert.match(s.text(), /no magic in you/);
  const b = setup(['M', '0'], { spells: [7], spec: 7 }); assert.equal(await fight(b.io, b.p, foe('Bear')), true);
});
test('death: fairies once, then lose your coins and wake in the fields', async () => {
  const weak = { hitpts: 1, strength: 1, dex: 1, hunger: 'D', coins: 90, bank: 50 };
  const s = setup(['H', 'C', 'R'], { ...weak, fairies: true }); assert.equal(await forest(s.io, s.p), 'T'); assert.match(s.text(), /two fairies/);
  const d = setup(['H', 'C'], weak); assert.equal(await forest(d.io, d.p), 'L');
  assert.deepEqual([d.p.coins, d.p.bank, d.p.hitpts, d.p.risen, d.p.forest], [0, 50, 25, true, 10]);
});
test('ten hunts a day', async () => { const s = setup(['H', ...'C'.repeat(1), 'L', 'L'], { forest: 0 }); await forest(s.io, s.p); assert.match(s.text(), /no hunting turns left/); assert.equal(s.p.turns, 50);
  s.p.hitpts = 3; maintain(s.p, 1); assert.equal(s.p.forest, 10); assert.equal(s.p.hitpts, 30); });
test('the first monster is a squirrel, and the roll covers everyone at a level', () => {
  assert.equal(meet({ newp: true }).name, 'Red Squirrel');
  for (const skill of [1, 2, 25]) { let total; meet({ skill }, n => { total = n; return 0; });
    const met = {}; for (let i = 0; i < total; i++) { const { name } = meet({ skill }, () => i); met[name] = (met[name] ?? 0) + 1; }
    assert.deepEqual(met, Object.fromEntries(encounters('Hayward Forest', skill).map(e => [e.monster.name, e.weight]))); }
});
test('hidden places teach magic', async () => {
  const s = setup(['H', 'H', 'A', 'L', 'T', 'Y', 'M', 'G', 'Y', 'Destiny', 'L', 'L', 'L'], { skill: 3, exp: 250 }); await forest(s.io, s.p);
  assert.deepEqual(s.p.spells, [1, 7, 8]); assert.equal(s.p.exp, 260); assert.equal(s.p.forest, 7); assert.equal(s.p.spectotal, 3);
});
test('treasure hole and healing well', async () => {
  const s = setup(['S', 'T', 'D', '1', 'W', '10', 'L', 'H', 'D', 'L', 'H', 'L', 'L'], { hitpts: 2 }); await forest(s.io, s.p);
  assert.equal(s.p.bank, 35); assert.equal(s.p.coins, 10); assert.equal(s.p.hitpts, 30); assert.match(s.text(), /find the well again/);
});
test('old saves keep the bar talk only', () => { const p = load({ v: 1, day: 0, strength: 12, dia: 'milady', log: [['a', 'b']] }, 5); assert.equal(p.strength, 3); assert.equal(p.dia, 'milady'); assert.deepEqual(p.log, [['a', 'b']]); });
test('thousands of random fights always end cleanly', async () => {
  let won = 0; for (let i = 0; i < 5000; i++) { const m = MONSTERS[i % MONSTERS.length], s = setup(['A'], { spells: [] });
    try { if (await fight(s.io, s.p, m)) won++; } catch { assert.equal(s.p.hitpts, 0); } assert.ok(s.p.hitpts >= 0 && s.p.coins >= 40); } assert.ok(won > 500 && won < 5000);
});
