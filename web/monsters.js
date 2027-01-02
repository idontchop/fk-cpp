// Every monster, in the shape of the original's struct monsters, which the fight rules use.
import files from './monsters/all.js';
import { hayward, hayward2 } from './forest-data.js';

const RECORDS = { 'hayward.dat': hayward, 'hayward2.dat': hayward2 };
export const original = ([file, name]) => RECORDS[file]?.find(m => m.name === name);

const record = ({ name, stats = {}, text = {} }) => {
  const [hit1, hit2, hit3] = text.hits ?? [], [miss1, miss2, miss3] = text.misses ?? [], [a, b] = stats.specials ?? [];
  return { name, str: stats.strength, dex: stats.dexterity, hit: stats.hitPoints, aim: stats.aim, weapon: stats.weapon, WP: stats.damage, AP: stats.armor,
    surprise: stats.surprise, run: stats.flees, coins: stats.coins, skins: stats.skin ? 1 : 0, site: text.appears, surpris: text.surprises, hit1, hit2, hit3, miss1, miss2, miss3,
    special1: a?.damage ?? 0, spe1: a?.text ?? '', special2: b?.damage ?? 0, spe2: b?.text ?? '', LP: stats.shot?.damage ?? 0, longhit: stats.shot?.hit ?? '', longmiss: stats.shot?.miss ?? '' };
};
export const MONSTERS = Object.values(files).map(m => ({ ...(m.original ? original(m.original) : record(m)), where: m.where, look: m.look }));

// Who a player of this level can meet in a place, with how common each one is.
export const encounters = (place, level) => MONSTERS.flatMap(monster => (monster.where ?? [])
  .filter(w => w.place === place && level >= w.levels[0] && level <= w.levels[1]).map(({ weight }) => ({ monster, weight })));
