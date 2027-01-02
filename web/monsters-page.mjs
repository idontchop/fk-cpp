// Writes monsters.html, with every monster's look, stats and how often a player beats it, and opens it. Run with: npm run monsters
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { bundle } from './bundle.js';
import { fight } from './forest.js';
import { MONSTERS, encounters } from './monsters.js';
import { LEVELS, newPlayer } from './rules.js';

const SHOWN = [1, 2, 3, 5, 8, 12, 16], FIGHTS = 400;
// A plain player: full health, every training point spent at Hayward's hall (1 strength and 1 dexterity each, up to 20), the first dagger, no armour or magic, always attacking.
const player = level => { const power = Math.min(20, 3 + LEVELS.slice(0, level - 1).reduce((sum, [, points]) => sum + points, 0)); return { ...newPlayer(0), skill: level, strength: power, dex: power, newp: false, fairies: false }; };
const quiet = { say() {}, pause() {}, changed() {}, foe() {}, strike() {}, fallen() {}, choose: async options => options.length > 1 ? 'A' : options[0][0] };
let seed = 1; const dice = n => Math.floor((seed = seed * 16807 % 2147483647) / 2147483647 * n);
async function wins(monster, level) {
  let won = 0;
  for (let i = 0; i < FIGHTS; i++) { const p = player(level); try { won += await fight(quiet, p, monster, dice); } catch (e) { if (p.hitpts > 0) throw e; } }
  return Math.round(won / FIGHTS * 100);
}

const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt()};`);
const meets = (m, level) => m.where.map(w => w.place).filter((p, i, all) => all.indexOf(p) === i).map(place => {
  const all = encounters(place, level), mine = all.filter(e => e.monster === m), sum = l => l.reduce((n, e) => n + e.weight, 0); return mine.length ? sum(mine) / sum(all) * 100 : 0; }).reduce((a, b) => Math.max(a, b), 0);
const cards = [];
for (const m of MONSTERS) {
  seed = 1; const rows = []; for (const level of SHOWN) { const met = meets(m, level), won = await wins(m, level); rows.push(`<tr${met ? '' : ' class="off"'}><td>${level}<td>${met ? met.toFixed(1) + '%' : 'never'}<td><meter max="100" value="${won}"></meter> ${won}%`); }
  const extras = [m.LP && `shot ${m.LP}`, m.special1 && `special ${m.special1}`, m.special2 && `special ${m.special2}`, m.coins && `${m.coins} coins`, m.skins && 'skin'].filter(Boolean);
  cards.push(`<article><img width="300" height="220" alt="${esc(m.name)}"><h2>${esc(m.name)}</h2><p>Strength ${m.str}, dexterity ${m.dex}, hit points ${m.hit}, damage ${m.WP}, armour ${m.AP}</p><p>${esc([m.weapon, ...extras].join(', '))}</p><p><q>${esc(m.site)}</q></p><table><tr><th>Skill<th>Met<th>Beaten</tr>${rows.join('')}</table></article>`);
}
const path = new URL('monsters.html', import.meta.url), js = await bundle('monsters-page.js');
writeFileSync(path, `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Monsters</title><style>
body{margin:24px;background:#241812;color:#fbefd3;font:15px/1.45 "Segoe UI",system-ui,sans-serif}h1,h2{font-family:Palatino,Georgia,serif;color:#f0bd52;margin:0}main{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px;margin-top:20px}
article{background:#3a291e;border-radius:12px;padding:16px}img{display:block;max-width:100%;margin:auto}p{margin:6px 0}table{width:100%;border-collapse:collapse;margin-top:10px;font-variant-numeric:tabular-nums}th{text-align:left;color:#cdb994;font-weight:400}.off{opacity:.5}meter{width:90px}</style>
<h1>${MONSTERS.length} monsters</h1><p>Beaten is out of ${FIGHTS} fights by a plain player of that skill level: full health, all training points spent in Hayward, the first dagger, no armour or magic, always attacking. One that runs away isn't beaten.</p><main>${cards.join('')}</main><script>${js}</script></html>`);
const file = fileURLToPath(path); console.log(`Wrote ${file}`);
const [open, ...args] = { win32: ['explorer.exe'], darwin: ['open'] }[process.platform] ?? ['xdg-open'];
if (!process.argv.includes('--no-open')) spawn(open, [...args, file], { detached: true, stdio: 'ignore' }).on('error', () => {}).unref();
