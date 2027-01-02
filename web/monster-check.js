// What a monster file may hold. check() returns every problem as "field problem"; npm test puts the file name in front.
import { existsSync } from 'node:fs';
import { original } from './originals.js';

export const PLACES = ['Hayward Forest'];
const whole = (min, max) => v => Number.isInteger(v) && v >= min && v <= max ? '' : `must be a whole number from ${min} to ${max}`;
const size = (min, max) => v => typeof v === 'number' && v >= min && v <= max ? '' : `must be a number from ${min} to ${max}`;
const text = (max = 300) => v => typeof v === 'string' && v.trim() && v.length <= max ? '' : `must be text of 1 to ${max} characters`;
const one = (...of) => v => of.includes(v) ? '' : `must be one of: ${of.join(', ')}`;
const color = v => /^#[0-9a-f]{6}$/i.test(v) ? '' : "must be a color like '#77808a'";
const yes = one(true, false);
const optional = rule => Object.assign((...a) => rule(...a), { optional: true });
const fields = rules => (v, at) => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return [`${at} must be { ${Object.keys(rules).join(', ')} }`];
  const dot = at && at + '.';
  return [...Object.keys(v).filter(k => !rules[k]).map(k => `${dot}${k} isn't a field. Known fields: ${Object.keys(rules).join(', ')}`),
    ...Object.entries(rules).flatMap(([k, rule]) => v[k] === undefined ? rule.optional ? [] : [`${dot}${k} is missing`] : run(rule, v[k], dot + k))];
};
const list = (rule, min, max) => (v, at) => !Array.isArray(v) || v.length < min || v.length > max ? [`${at} must be a list of ${min === max ? min : `${min} to ${max}`}`] : v.flatMap((x, i) => run(rule, x, `${at}[${i}]`));
const run = (rule, v, at) => { const found = rule(v, at); return Array.isArray(found) ? found : found ? [`${at} ${found}`] : []; };

const levels = v => Array.isArray(v) && v.length === 2 && v.every(n => !whole(1, 25)(n)) && v[0] <= v[1] ? '' : 'must be [lowest, highest] skill level, from 1 to 25';
const where = list(fields({ place: one(...PLACES), levels, weight: whole(1, 100) }), 1, 20);
const LOOKS = {
  beast: fields({ body: yes, size: optional(size(.3, 3)), color: optional(color), belly: optional(color), legs: optional(color), length: optional(size(.4, 4)), height: optional(size(.3, 3)), legLength: optional(size(.1, 2)),
    head: optional(size(.2, 2)), snout: optional(size(.05, 1.5)), ears: optional(one('point', 'long', 'round', 'flop', 'none')), tail: optional(one('thin', 'bushy', 'puff', 'curl', 'none')), foam: optional(yes), tusks: optional(yes), bristles: optional(yes) }),
  person: fields({ body: yes, size: optional(size(.3, 3)), ...Object.fromEntries(['color', 'hair', 'tie', 'belt', 'headband', 'feather', 'beard', 'helmet'].map(k => [k, optional(color)])), holds: optional(one('sword', 'axe', 'slingshot', 'pole', 'clipboard')) }),
};
const look = (v, at) => {
  if (v?.model !== undefined) return fields({ model: m => typeof m === 'string' && /^[a-z0-9-]+$/.test(m) && m !== 'all' && existsSync(new URL(`models/${m}.js`, import.meta.url)) ? '' : 'must name a file in web/models', size: optional(size(.3, 3)) })(v, at);
  const rule = Object.hasOwn(LOOKS, v?.body) && LOOKS[v.body];
  return rule ? rule({ ...v, body: true }, at) : [`${at}.body must be one of: ${Object.keys(LOOKS).join(', ')}, or use ${at}.model`];
};

const ORIGINAL = fields({ original: v => Array.isArray(v) && original(v) ? '' : "must be ['file.dat', 'Name'] of a monster in forest-data.js", where, look: optional(look) });
const NEW = fields({
  name: text(24),
  stats: fields({ strength: whole(1, 30), dexterity: whole(1, 30), hitPoints: whole(1, 500), weapon: text(40), damage: whole(0, 30), armor: whole(0, 30), aim: whole(0, 25), surprise: whole(1, 30000), flees: whole(0, 100), coins: whole(0, 1000), skin: yes,
    shot: optional(fields({ damage: whole(1, 100), hit: text(), miss: text() })), specials: optional(list(fields({ damage: whole(1, 150), text: text() }), 0, 2)) }),
  text: fields({ appears: text(), surprises: text(), hits: list(text(), 3, 3), misses: list(text(), 3, 3) }),
  where, look: optional(look),
});
export const check = m => !m || typeof m !== 'object' ? ['must `export default` a monster'] : (m.original === undefined ? NEW : ORIGINAL)(m, '');
