// Writes a new monster file to fill in. Run with: npm run monster -- "Cave Troll"
import { existsSync, writeFileSync } from 'node:fs';

const name = process.argv.slice(2).join(' ').trim(), file = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const stop = why => { console.error(why); process.exit(1); };
if (!file || file === 'all') stop('Give the monster a name: npm run monster -- "Cave Troll"');
const path = new URL(`monsters/${file}.js`, import.meta.url);
if (existsSync(path)) stop(`web/monsters/${file}.js already exists.`);

writeFileSync(path, `export default {
  name: ${JSON.stringify(name)},
  stats: {
    strength: 3, // the original 15 have 1 to 4
    dexterity: 2, // 1 to 5; decides who lands a blow
    hitPoints: 15, // 6 to 25
    weapon: 'Claws', // shown under its name
    damage: 1, // added to each blow, 1 to 3
    armor: 1, // taken off each of your blows, 0 to 2
    aim: 5, // 0 to 25: how often arrows and spears land, its own and yours
    surprise: 10, // it surprises you 1 time in this many; 30000 is never
    flees: 0, // tries to run when it has this many hit points left
    coins: 0,
    skin: true, // can be skinned
    // shot: { damage: 8, hit: '', miss: '' }, // kills anyone without armour
    // specials: [{ damage: 5, text: '' }], // ignoring armour; with two, the second is only used when you defend
  },
  text: {
    appears: '',
    surprises: '',
    hits: ['', '', ''],
    misses: ['', '', ''],
  },
  where: [{ place: 'Hayward Forest', levels: [2, 25], weight: 5 }], // each original has weight 10
  look: { body: 'beast', color: '#77808a' }, // leave it out for a plain figure; see monster-check.js for the choices
};
`);
console.log(`Wrote web/monsters/${file}.js. Fill in its text, then run npm test, npm run monsters and npm run build.`);
