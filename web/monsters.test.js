import test from 'node:test';
import assert from 'node:assert/strict';
import files from './monsters/all.js';
import { MONSTERS, encounters } from './monsters.js';
import { hayward, hayward2 } from './forest-data.js';
import { check } from './monster-check.js';

for (const [file, monster] of Object.entries(files)) test(`web/monsters/${file}.js`, () => {
  const problems = check(monster); if (problems.length) assert.fail(problems.map(p => `web/monsters/${file}.js: ${p}`).join('\n'));
});
test('no two monsters share a name', () => assert.deepEqual(MONSTERS.map(m => m.name).filter((n, i, all) => all.indexOf(n) !== i), []));
test('the 15 originals keep their stats, text and odds', () => {
  const ours = new Set(Object.values(files).filter(m => m.original).map(m => m.original[1])), records = [...hayward, ...hayward2];
  for (const r of records) { const { where, look, ...rest } = MONSTERS.find(m => m.name === r.name); assert.deepEqual(rest, r); }
  const odds = level => Object.fromEntries(encounters('Hayward Forest', level).filter(e => ours.has(e.monster.name)).map(e => [e.monster.name, e.weight]));
  assert.deepEqual(odds(1), { Dwarf: 20, 'Red Rabbit': 10, 'Red Squirrel': 10 });
  for (const level of [2, 25]) assert.deepEqual(odds(level), Object.fromEntries(records.map(r => [r.name, 10]).sort()));
});
test('a bad file is told which field is wrong', () => {
  const good = { name: 'Cave Troll', stats: { strength: 4, dexterity: 2, hitPoints: 20, weapon: 'Club', damage: 2, armor: 1, aim: 5, surprise: 10, flees: 0, coins: 5, skin: false },
    text: { appears: 'a', surprises: 'b', hits: ['c', 'd', 'e'], misses: ['f', 'g', 'h'] }, where: [{ place: 'Hayward Forest', levels: [2, 25], weight: 5 }] };
  assert.deepEqual(check(good), []);
  const broken = structuredClone(good); delete broken.stats.strength; broken.stats.hitPoints = 9000; broken.text.hits[1] = ''; broken.where[0].weight = .5; broken.look = { body: 'beast', colour: 'red' };
  assert.deepEqual(check(broken).map(p => p.split(' ')[0]), ['stats.strength', 'stats.hitPoints', 'text.hits[1]', 'where[0].weight', 'look.colour']);
});
