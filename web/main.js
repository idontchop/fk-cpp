import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildInterior } from './interior.js';
import { buildClearing } from './clearing.js';
import { tavern, newPlayer, load, HUNGER } from './rules.js';
import { forest } from './forest.js';
import { height, inField, roadDist } from './land.js';
import { buildTown } from './scenery.js';
import { nodes, places, sites } from './town.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
document.getElementById('game').appendChild(renderer.domElement);
const camera = new THREE.PerspectiveCamera(36, 1, .5, 220);
const home = { p: V(-2.6, 39, 46.5), t: V(-2.6, 0, -.6) };
const controls = new OrbitControls(camera, renderer.domElement);
Object.assign(controls, { enableDamping: true, minDistance: 14, maxDistance: 68, minPolarAngle: .35, maxPolarAngle: .98, minAzimuthAngle: -.7, maxAzimuthAngle: .7 });
camera.position.copy(home.p); controls.target.copy(home.t);

// ---------- the town, and you in it ----------
const town = buildTown(), { scene, hero } = town; let at = 'c', route = []; hero.position.set(4, height(4, 6), 6.8);
const ring = new THREE.Mesh(new THREE.RingGeometry(.75, .95, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, depthWrite: false })); scene.add(ring);

// ---------- HUD ----------
const $ = s => document.querySelector(s);
const el = (tag, props = {}, ...children) => { const e = Object.assign(document.createElement(tag), props); e.append(...children.filter(Boolean)); return e; };
const pins = Object.fromEntries(Object.entries(places).map(([k, [name, , x, y, z]]) => [k, { b: el('button', { className: 'pin', onclick: () => go(k) }, el('kbd', {}, k), el('span', {}, name)), v: V(x, y + height(x, z) * .5, z) }]));
$('#pins').append(...Object.values(pins).map(p => p.b));
let fly = null, sel = null;
const mark = k => Object.entries(pins).forEach(([j, { b }]) => b.classList.toggle('on', j === k));
const up = k => { const l = [k]; while (nodes[l.at(-1)][2]) l.push(nodes[l.at(-1)][2]); return l; };
function go(k) {
  const A = up(at), B = up(k), m = A.find(n => B.includes(n)); route = [...A.slice(route.length ? 0 : 1, A.indexOf(m) + 1), ...B.slice(0, B.indexOf(m)).reverse()]; at = k;
  sel = k; const [name, text, x, , z] = places[k]; $('#place h2').textContent = name; $('#place p').textContent = text; $('#back').hidden = false;
  mark(k);
  const t = V(x, 1.5, z + 1); fly = { p: V(x * .92, 15, z + 21), t };
}
function overview() { sel = null; $('#place h2').textContent = 'Hayward'; $('#place p').textContent = 'Press a letter or choose a place to walk there.'; $('#back').hidden = true; mark(); fly = { p: homeP(), t: home.t.clone() }; }
$('#back').onclick = overview;
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (inside) return tavernKey(e); const k = e.key.toUpperCase(); if (places[k]) go(k); else if (e.key === 'Escape') overview(); });
controls.addEventListener('start', () => fly = null);

// ---------- player: saved in this browser ----------
const today = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
let player; try { player = JSON.parse(localStorage.getItem('fk-player')); } catch {}
player = load(player, today());
const STATS = { // what the panel shows, by element
  hp: p => p.hitpts + '/' + p.totalhit, str: p => p.strength, dex: p => p.dex, magic: p => p.spec, hunts: p => p.forest, skill: p => p.skill, exp: p => p.exp, hunger: p => HUNGER[p.hunger], gold: p => p.coins,
};
function setStat(id, v) { // flashes when it changes
  const e = $('#' + id), had = e.textContent; if (had === String(v)) return;
  e.textContent = v; if (had) { e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); }
}
function drawPlayer() {
  Object.entries(STATS).forEach(([id, read]) => setStat(id, read(player))); $('#hpbar').style.width = player.hitpts / player.totalhit * 100 + '%';
  try { localStorage.setItem('fk-player', JSON.stringify(player)); } catch {}
}
drawPlayer();
$('#again').onclick = () => { player = newPlayer(today()); drawPlayer(); if (inside) location.reload(); };

// ---------- places you can go into ----------
const visits = {
  T: { title: "Hayward Farmer's Tavern", view: buildInterior(), run: () => tavern(io, player) },
  E: { title: 'Hayward Forest', view: buildClearing(town.shapes), run: from => forest(io, player, from === 'B') },
};
let room = visits.T.view, inside = false, answer = null, hurry = null;
const NAMES = { bartender: 'Bartender', harvey: 'Harvey', bill: 'Bill', third: 'Farmer', you: 'You' };
const wait = ms => new Promise(r => setTimeout(r, ms));
const choice = ([k, label, cost]) => el('button', { onclick: () => answer?.(k) }, k !== ' ' && el('kbd', {}, k), el('span', {}, label), cost && el('small', {}, typeof cost === 'number' ? cost + ' gold' : cost));
const io = {
  say(text, who = '', name) {
    if (stale) { stale = false; $('#talk').replaceChildren(); }
    const label = name ?? NAMES[who];
    $('#talk').append(el('p', { className: who }, label && el('b', {}, label), text.replace(/  +/g, ' '))); $('#talk').scrollTop = 1e6; room.speak?.(who);
  },
  pause: (ms = 1000) => player.quick ? undefined : new Promise(r => { const t = setTimeout(done, ms); function done() { clearTimeout(t); hurry = null; r(); } hurry = done; }),
  scene: name => room.show(name), changed: drawPlayer,
  foe(m) { foe = m; $('#foe').hidden = !m; room.foe?.(m); if (m) { $('#foe b').textContent = m.name; $('#foe small').textContent = m.weapon; drawFoe(); } },
  async strike(by, hit, damage, how) {
    room.strike(by, hit, how); await io.pause(260);
    const target = by === 'you' ? 'foe' : 'you'; if (hit && (damage || how !== 'magic')) floatText(target, '-' + damage, how === 'special' ? 'big' : ''); else if (!hit && how !== 'magic') floatText(target, 'Miss', 'miss');
    drawFoe(); await io.pause(how === 'magic' ? 1000 : 640);
  },
  async fallen(who) { drawFoe(); room.fallen(who); await io.pause(who === 'you' ? 1400 : 900); },
  choose: (options, { menu, enter, cancel } = {}) => new Promise(done => {
    const box = $('#acts'), focus = box.contains(document.activeElement);
    answer = k => { if (!options.some(o => o[0] === k)) return; answer = null; if (menu) stale = true; box.replaceChildren(); done(k); };
    answer.cancel = cancel; answer.enter = enter;
    box.className = menu ? 'menu' : ''; box.replaceChildren(...options.filter(([, label]) => label).map(choice));
    if (focus) box.firstChild.focus(); $('#talk').scrollTop = 1e6;
  }),
  ask: (max, hints = [], verb = hints.length ? 'Ask' : 'Say it') => new Promise(done => {
    const box = $('#acts'), end = v => { answer = null; box.replaceChildren(); done(v); }; answer = () => {}; answer.end = end;
    const input = el('input', { maxLength: max, autocomplete: 'off', ariaLabel: hints.length ? 'Ask about' : 'Your answer', placeholder: hints.length ? 'Ask about\u2026' : '' });
    const form = el('form', { onsubmit: e => { e.preventDefault(); end(input.value); } }, input, el('button', {}, verb));
    box.className = 'ask'; box.replaceChildren(...[hints.length && el('div', {}, ...hints.map(w => el('button', { onclick: () => end(w) }, w))), form].filter(Boolean));
    input.focus(); $('#talk').scrollTop = 1e6;
  }),
};
function tavernKey(e) {
  if (hurry && [' ', 'Enter'].includes(e.key)) { e.preventDefault(); return hurry(); }
  if (!answer || e.repeat) return;
  if (e.key === 'Escape') return answer.end ? answer.end('') : answer.cancel && answer(answer.cancel);
  if (answer.end || (e.target.tagName === 'BUTTON' && [' ', 'Enter'].includes(e.key))) return;
  if (e.key === 'Enter') { e.preventDefault(); return answer.enter && answer(answer.enter); } // or the same press submits the next form
  if (e.key.length === 1 && e.key !== ' ') { e.preventDefault(); answer(e.key.toUpperCase()); }
}
$('#talk').onclick = () => hurry?.();
let foe = null, stale = false;
function drawFoe() { if (!foe) return; const n = Math.max(0, foe.now); $('#foe em').textContent = `${n}/${foe.hit}`; $('#foe i').style.width = n / foe.hit * 100 + '%'; $('#foestats').textContent = `Strength ${foe.str}, dexterity ${foe.dex}`; }
function floatText(who, text, kind) {
  const s = el('span', { className: 'float ' + kind }, text), [x, y] = room.spot(who, innerWidth, innerHeight);
  Object.assign(s.style, { left: x + 'px', top: y + 'px' }); document.body.append(s); setTimeout(() => s.remove(), 1100);
}
async function visit(k) {
  inside = true; $('#fade').classList.add('on'); await wait(260); document.body.classList.add('inside');
  for (let from; visits[k];) {
    room = visits[k].view; at = k; route = []; hero.position.set(nodes[k][0], 0, nodes[k][1]); stale = false;
    $('#scene h2').textContent = visits[k].title; $('#talk').replaceChildren(); resize(); room.enter(); $('#fade').classList.remove('on');
    const way = await visits[k].run(from); from = way; k = { T: 'T', B: 'E' }[way];
    $('#fade').classList.add('on'); await wait(260); $('#acts').replaceChildren(); io.foe(null);
  }
  document.body.classList.remove('inside'); inside = false; resize(); $('#fade').classList.remove('on'); overview(); wake();
}
function wake() { if (!player.risen) return; player.risen = false; drawPlayer(); $('#place p').textContent = 'You can faintly remember two faries hovering over you. Then you awake in the fields with hardly any energy and the cut that took your life is still sore but nearly healed.'; }
// minimap painted from the real terrain: 72 by 48 of the island, from -36, -25
const mm = $('#map'), mc = mm.getContext('2d'), toMap = (x, z) => [(x + 36) / 72 * mm.width, (z + 25) / 48 * mm.height];
function mapColor(x, z) {
  const h = height(x, z);
  if (inField(x, z)) return [156, 116, 70];
  if (h > -.3 && roadDist(x, z) < .9) return [214, 180, 128];
  if (h < 0) return h < -.62 ? [47, 118, 134] : [226, 204, 148];
  return x > 24 ? [70, 112, 58] : [122, 160, 76];
}
function drawMap({ width: w, height: h }) {
  const canvas = el('canvas', { width: w, height: h }), c = canvas.getContext('2d'), image = c.createImageData(w, h);
  for (let i = 0; i < w * h; i++) image.data.set([...mapColor(-36 + (i % w) / w * 72, -25 + Math.floor(i / w) / h * 48), 255], i * 4);
  c.putImageData(image, 0, 0); c.fillStyle = '#7c3f2a';
  sites.slice(1).forEach(([x, z, sw, sd]) => c.fillRect(...toMap(x - sw * .65, z - sd * .55), sw * 1.3 / 72 * w, sd * 1.1 / 48 * h)); return canvas;
}
const base = drawMap(mm);

const homeP = () => { const k = Math.max(1, 1.72 / camera.aspect); return home.t.clone().add(home.p.clone().sub(home.t).multiplyScalar(Math.min(k, 1.5))); };
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); { const k = homeP().distanceTo(home.t) / home.p.distanceTo(home.t); scene.fog.near = 74 * k; scene.fog.far = 135 * k; } controls.maxDistance = Math.max(68, homeP().distanceTo(home.t) + 2); if (!sel) { camera.position.copy(homeP()); controls.target.copy(home.t); }
  const b = $('#scene').getBoundingClientRect(), wide = b.top < h * .3; for (const v of Object.values(visits)) v.view.resize(w, h, wide ? w - b.left : 0, wide ? 0 : h - b.top, wide || !inside ? 0 : $('#me').getBoundingClientRect().bottom + 30); }
addEventListener('resize', resize); resize();
const start = player.hitpts < 1 ? 'E' : { '#tavern': 'T', '#forest': 'E' }[location.hash]; if (start) { at = sel = start; hero.position.set(nodes[start][0], 0, nodes[start][1]); } else wake();

const clock = new THREE.Clock(), still = matchMedia('(prefers-reduced-motion: reduce)').matches; let T = 8;
const tmp = V();
function tick() {
  const dt = Math.min(.05, clock.getDelta()); if (!still) T += dt;
  if (document.body.classList.contains('inside')) { room.tick(dt, T, still); renderer.render(room.scene, room.camera); if (foe) { const [x, y] = room.spot('foe', innerWidth, innerHeight); $('#foe').style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; } return requestAnimationFrame(tick); }
  if (visits[sel] && !route.length && !inside) visit(sel);
  if (fly) { const f = still ? 1 : 1 - Math.exp(-dt * 2.6); camera.position.lerp(fly.p, f); controls.target.lerp(fly.t, f); if (camera.position.distanceTo(fly.p) < .05) fly = null; }
  controls.update();
  if (route.length) { const [x, z] = nodes[route[0]], dx = x - hero.position.x, dz = z - hero.position.z, d = Math.hypot(dx, dz), s = still ? d : dt * 7; if (d <= s + .02) { hero.position.x = x; hero.position.z = z; route.shift(); } else { hero.position.x += dx / d * s; hero.position.z += dz / d * s; hero.rotation.y = Math.atan2(dx, dz); } }
  hero.position.y = height(hero.position.x, hero.position.z) + (route.length ? Math.abs(Math.sin(T * 11)) * .14 : 0); if (at === 'D') hero.position.y = Math.max(hero.position.y, .1);
  ring.position.set(hero.position.x, height(hero.position.x, hero.position.z) + .1, hero.position.z); ring.material.opacity = .75 + .25 * Math.sin(T * 3);
  town.tick(T);
  renderer.render(scene, camera);
  Object.values(pins).forEach(({ b, v }) => {
    tmp.copy(v).project(camera); b.style.transform = `translate(${((tmp.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - tmp.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-100%)`;
    b.style.visibility = Math.abs(tmp.x) < 1.05 && Math.abs(tmp.y) < 1.05 ? 'visible' : 'hidden';
  });
  mc.drawImage(base, 0, 0); mc.fillStyle = '#ffe08a'; mc.strokeStyle = '#2b1c12'; mc.lineWidth = 3; mc.beginPath(); mc.arc(...toMap(hero.position.x, hero.position.z), 7, 0, 7); mc.fill(); mc.stroke();
  requestAnimationFrame(tick);
}
tick();
