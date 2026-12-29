import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildInterior } from './interior.js';
import { buildClearing } from './clearing.js';
import { tavern, newPlayer, load, HUNGER } from './rules.js';
import { forest } from './forest.js';

let seed = 11; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rr = (a, b) => a + R() * (b - a);
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- places, laid out as on the original hayward.ans ----------
const nodes = {
  c: [4, 6], w: [-8, 4, 'c'], e: [8, 1, 'c'], n: [8, -9, 'e'], nw: [-4, -9.8, 'n'], mw: [-8, .4, 'w'], ne: [13, .5, 'e'],
  t: [8, 11, 'c'], iw: [-10, 12.5, 'w'],
  V: [-6, -11.6, 'nw'], M: [-15, -.8, 'mw'], G: [16, -10.6, 'n'], E: [26, 3, 'H'], B: [-22.5, -1, 'M'], W: [11.3, -1.4, 'ne'],
  A: [15.3, -1.4, 'ne'], H: [21, 1, 'ne'], S: [2, 3.6, 'c'], T: [16, 11.2, 't'], I: [-17, 12.6, 'iw'], D: [-25, 3.6, 'w'], F: [2, 15.5, 'c'],
};
const places = {
  V: ['Farms', 'Visit the farms that cover the island.', -6, 6.4, -15.5],
  M: ['Market', 'Sell your fish. Known for its cheap prices.', -15, 5, -5],
  G: ['Guild Hall', 'Read your mail and check the lists.', 16, 9.2, -15.5],
  E: ['Forest', 'Explore the woods and kill things.', 28, 6.6, -1],
  B: ['Beach', 'Catch fish along the shore.', -23.5, 2, -3],
  W: ['Weapons', 'Arm yourself before heading out.', 11.3, 5, -4.5],
  A: ['Armour', 'Buy protection for the road.', 15.7, 5, -4.5],
  S: ['Stables', 'See the stable hands about a horse.', 2, 5.4, 0],
  H: ['Training Hall', 'Increase your power.', 21, 9.6, -2.6],
  T: ['Tavern', 'Restore your power. Poor but comfortable.', 16, 6.6, 7],
  I: ['Inn', 'Take a room for the night.', -17, 7.6, 8.5],
  D: ['Docks', 'Boats leave here for the other towns.', -29.5, 3, 3.6],
  F: ['Fields', 'Make camp and log off until tomorrow.', 2, 2.4, 16],
};
const segs = Object.values(nodes).filter(n => n[2]).map(n => [n[0], n[1], ...nodes[n[2]].slice(0, 2)]);
function roadDist(x, z) {
  let m = 99;
  for (const [a, b, c, d] of segs) {
    const dx = c - a, dz = d - b, t = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)));
    m = Math.min(m, Math.hypot(x - a - t * dx, z - b - t * dz));
  }
  return Math.min(m, Math.max(0, Math.hypot(x - 4, z - 6) - 1.8));
}
const coast = z => -27 + 1.8 * Math.sin(z * .2) + .7 * Math.sin(z * .63 + 1);
const wob = (x, z) => Math.sin(x * .35 + z * .2) * .5 + Math.sin(z * .5 - x * .17) * .5;
function height(x, z) {
  const west = ss(coast(z) - 5, coast(z) + 3.5, x), north = ss(-29 + wob(x, 0), -22, z), land = Math.min(west, north);
  const hill = ss(12, 24, z) * (1.1 + wob(x, z) * .8) + ss(23, 40, x) * (1.8 + wob(x, z) * .7);
  return -2.4 + land * 2.5 + hill * land;
}

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
document.getElementById('game').appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#9fd0dc'); scene.fog = new THREE.Fog('#a9d3d8', 74, 135);
const camera = new THREE.PerspectiveCamera(36, 1, .5, 220);
const home = { p: V(-2.6, 39, 46.5), t: V(-2.6, 0, -.6) };
const controls = new OrbitControls(camera, renderer.domElement);
Object.assign(controls, { enableDamping: true, minDistance: 14, maxDistance: 68, minPolarAngle: .35, maxPolarAngle: .98, minAzimuthAngle: -.7, maxAzimuthAngle: .7 });
camera.position.copy(home.p); controls.target.copy(home.t);
scene.add(new THREE.HemisphereLight('#cfe8ff', '#6d6a3c', 1.25));
const sun = new THREE.DirectionalLight('#ffd49a', 3.5);
sun.position.set(-34, 34, 16); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 40, bottom: -40, near: 1, far: 120 });
sun.shadow.bias = -.0004; sun.shadow.normalBias = .05; scene.add(sun);

// ---------- static geometry batching: one mesh per material ----------
let batch = [], glow = [];
function capture(draw) { const keep = [batch, glow], mine = [[], []]; [batch, glow] = mine; draw(); [batch, glow] = keep; return mine; }
const col = new THREE.Color();
function add(g, color, m, list = batch) {
  g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.applyMatrix4(m); 
  col.set(color); const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 3) { const k = .94 + R() * .1; for (let j = 0; j < 3; j++) a.set([col.r * k, col.g * k, col.b * k], (i + j) * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.computeVertexNormals(); list.push(g);
}
class Kit { // local-space builder anchored on the terrain
  get glowList() { return glow; }
  constructor(x, z, ry = 0, y) { this.m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y ?? height(x, z), z); }
  put(g, c, x, y, z, rx = 0, ry = 0, rz = 0, list) {
    const l = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z);
    add(g, c, l.premultiply(this.m), list); return this;
  }
  box(c, w, h, d, x = 0, y = 0, z = 0, rx, ry, rz) { return this.put(new THREE.BoxGeometry(w, h, d), c, x, y + h / 2, z, rx, ry, rz); }
  cyl(c, r1, r2, h, x, y, z, n = 8, rx, ry, rz) { return this.put(new THREE.CylinderGeometry(r1, r2, h, n), c, x, y + h / 2, z, rx, ry, rz); }
  ball(c, r, x, y, z, sy = 1) { const g = new THREE.IcosahedronGeometry(r, 1); g.scale(1, sy, 1); return this.put(g, c, x, y, z); }
  lit(w, h, x, y, z, ry = 0, c = '#f2a030') { this.box('#4b2f1e', w + .16, h + .16, .1, x, y - .08, z, 0, ry); return this.put(new THREE.BoxGeometry(w, h, .16), c, x, y + h / 2, z, 0, ry, 0, glow); }
  roof(c, w, h, d, y, x = 0, z = 0, gable = '#e9d6ab') { // ridge along x; layered courses
    const a = Math.atan2(h, d / 2), L = Math.hypot(h, d / 2) + .35, N = 6;
    const s = new THREE.Shape([new THREE.Vector2(-d / 2 + .3, 0), new THREE.Vector2(d / 2 - .3, 0), new THREE.Vector2(0, h - .2)]);
    const p = new THREE.ExtrudeGeometry(s, { depth: w - .7, bevelEnabled: false }); p.translate(0, 0, -(w - .7) / 2);
    this.put(p, gable, x, y, z, 0, Math.PI / 2);
    for (const sgn of [1, -1]) for (let i = 0; i < N; i++) {
      const t = (i + .5) / N * L, cc = new THREE.Color(c).multiplyScalar(i % 2 ? .93 : 1.04);
      this.box(cc, w, .2, L / N + .16, x, y + h - Math.sin(a) * t - .02, z + sgn * Math.cos(a) * t, sgn * (a - .09));
    }
    return this.box(new THREE.Color(c).multiplyScalar(.72), w + .1, .22, .34, x, y + h, z);
  }
  frame(w, h, d, y, wall, x = 0, z = 0) { // timber-framed storey
    this.box(wall, w, h, d, x, y, z); const T = '#5b3a22', f = .14;
    for (const s of [1, -1]) {
      for (const yy of [0, h - .2]) { this.box(T, w + f, .2, f, x, y + yy, z + s * d / 2); this.box(T, f, .2, d + f, x + s * w / 2, y + yy, z); }
      const n = Math.max(2, Math.round(w / 1.7)); for (let i = 0; i <= n; i++) this.box(T, .17, h, f, x - w / 2 + w * i / n, y, z + s * d / 2);
      for (const zz of [-d / 2, 0, d / 2]) this.box(T, f, h, .17, x + s * w / 2, y, z + zz);
    } return this;
  }
  door(x, z, w = 1, h = 1.7, c = '#6e4023') { this.box('#3f2817', w + .3, h + .15, .16, x, 0, z); return this.box(c, w, h, .24, x, 0, z).box('#d9a441', .1, .1, .3, x + w * .3, h * .5, z); }
  sign(x, y, z, c) { return this.box('#4b2f1e', .1, .1, 1, x, y + .85, z + .5).box(c, .1, .75, .75, x, y, z + .55); }
  flag(x, y, z, c) { this.cyl('#4b2f1e', .05, .05, 2.2, x, y, z, 5); flags.push([V(x + .02, y + 1.8, z).applyMatrix4(this.m), c]); return this; }
}
const flags = [], smokes = [];
const smoke = (k, x, y, z) => smokes.push(V(x, y, z).applyMatrix4(k.m));

{ // Inn
  const k = new Kit(-17, 8.5); k.box('#9b9282', 7.6, .5, 5.2, 0, -.2).box('#a98a62', 7.2, 2.2, 4.8, 0, .2).frame(7.8, 2, 5.3, 2.3, '#ecdcb6');
  k.roof('#b5552f', 8.8, 2.6, 6.4, 4.2).door(0, 2.45, 1.3, 1.8);
  for (const x of [-2.6, -1.5, 1.5, 2.6]) k.lit(.65, .85, x, 1, 2.42); for (const x of [-2.9, -1, 1, 2.9]) k.lit(.65, .8, x, 2.85, 2.7);
  k.box('#8d8577', .9, 3, .9, 2.4, 5.1, -1).box('#6d675d', 1.1, .25, 1.1, 2.4, 8.0, -1).sign(-1.2, 1.7, 2.4, '#3f7a8a'); smoke(k, 2.4, 8.4, -1);
}
{ // Tavern
  const k = new Kit(16, 7); k.box('#9b9282', 8.8, .5, 5, 0, -.2).box('#8f5d35', 8.4, 2.4, 4.6, 0, .2).frame(5.2, 1.5, 4.9, 2.5, '#e6cfa0', -1.4);
  k.roof('#4d5a66', 9.4, 1.6, 5.8, 2.6, 0, 0, '#8f5d35').roof('#566573', 5.8, 2.2, 5.9, 3.9, -1.4).door(-1.2, 2.35, 1.4, 1.8);
  for (const x of [-3.3, 1, 2.9]) k.lit(.95, .9, x, 1, 2.33); for (const x of [-2.6, -.3]) k.lit(.7, .7, x, 2.9, 2.5);
  k.box('#8d8577', .9, 3.6, .9, 3, 2.4, -.8).box('#6d675d', 1.1, .25, 1.1, 3, 6, -.8).sign(.1, 1.7, 2.4, '#d9a441'); smoke(k, 3, 6.4, -.8);
  for (const [x, z] of [[3.5, 3.2], [4.2, 2.9], [3.9, 3.7]]) k.cyl('#8a5329', .34, .34, .85, x, 0, z, 10).cyl('#3d3a38', .37, .37, .1, x, .55, z, 10);
  k.box('#9a6a3c', 1.8, .12, .8, 1.5, .75, 4).box('#7a4f2b', .2, .75, .6, 1.5, 0, 4).box('#7a4f2b', 1.8, .1, .3, 1.5, .4, 4.8);
}
{ // Guild hall: castle keep
  const k = new Kit(16, -15.5), S = '#b9b2a3', D = '#989184'; k.box(S, 9, 4.6, 5.6, 0, -.2);
  for (let i = 0; i < 8; i++) for (const z of [2.7, -2.7]) k.box(D, .7, .7, .4, -4 + i * 1.14, 4.4, z);
  for (const x of [-4.5, 4.5]) for (const z of [2.6, -2.6]) { k.cyl(S, 1.25, 1.4, 6.6, x, -.2, z, 12).cyl(D, 1.5, 1.3, .5, x, 6.2, z, 12).cyl('#3e6684', 0, 1.6, 2.3, x, 6.7, z, 12); }
  k.box(S, 3.2, 6.2, 3, 0, 0, -.6).roof('#3e6684', 3.8, 1.6, 3.6, 6.2, 0, -.6, S).box(D, 2.6, 3.2, .5, 0, 0, 2.8).box('#5f3b20', 1.7, 2.4, .7, 0, 0, 2.85);
  for (const x of [-.45, 0, .45]) k.box('#35302b', .07, 2.4, .8, x, 0, 2.85); for (const x of [-2.6, 2.6]) k.lit(.5, 1.2, x, 2, 2.84).box('#a83232', .8, 1.7, .08, x * .72, 1.5, 2.95);
  k.lit(.6, 1, 0, 4.6, .95).flag(-4.5, 8.7, 2.6, '#c23b34').flag(4.5, 8.7, 2.6, '#c23b34').flag(0, 7.7, -.6, '#e2ab3e');
}
{ // Training hall tower
  const k = new Kit(21, -2.6), S = '#b1a794'; k.cyl(S, 2, 2.4, 5.4, 0, -.2, 0, 10).cyl('#5b3a22', 2.6, 2.1, .4, 0, 5, 0, 10).cyl('#e9d6ab', 2.35, 2.35, 1.5, 0, 5.4, 0, 10).cyl('#a8482b', 0, 3.1, 2.7, 0, 6.8, 0, 10);
  k.door(0, 2.25, 1.2, 1.9).lit(.5, .9, 0, 3, 2.1).lit(.6, .7, 0, 5.7, 2.28).flag(0, 9.2, 0, '#c23b34');
  for (const x of [3.3, 4.6]) k.cyl('#7a4f2b', .1, .12, 1.7, x, 0, 2.6, 6).box('#c9a35c', .5, .8, .4, x, .75, 2.6).box('#7a4f2b', 1.3, .12, .12, x, 1.25, 2.6).ball('#d9b777', .25, x, 1.85, 2.6);
}
{ // Weapons + armour smithy
  const k = new Kit(13.3, -4.8); k.box('#9b9282', 9, .5, 4.4, 0, -.2).frame(8.6, 2.5, 4, .2, '#d9b888').roof('#c08a35', 9.6, 2, 5.4, 2.6);
  k.door(-2, 2.05).door(2, 2.05, 1, 1.7, '#3e6684'); for (const x of [-3.4, -.6, .6, 3.4]) k.lit(.65, .8, x, 1.1, 2.06);
  k.box('#77706a', 1.1, 3.4, 1.1, 0, 2, -1.2); smoke(k, 0, 5.6, -1.2);
  k.sign(-2.8, 1.8, 2, '#b8443a').sign(2.8, 1.8, 2, '#3e6684').box('#4a4744', .9, .3, .45, 0, .6, 3.2).cyl('#6b4527', .3, .35, .6, 0, 0, 3.2);
  for (const x of [-4, -3.7, -3.4]) k.box('#cfd4d6', .08, 1.5, .1, x, .2, 2.5, -.2).box('#8a5329', .3, .08, .12, x, .55, 2.6);
}
{ // Stables
  const k = new Kit(2, 0); k.box('#8d5a31', 9.4, 2.5, .3, 0, 0, -2); for (const x of [-4.7, -2.35, 0, 2.35, 4.7]) k.box('#6e4323', .3, 2.6, 4.1, x);
  k.roof('#c9a14e', 10.4, 2.1, 5.8, 2.6, 0, 0, '#8d5a31'); for (const x of [-3.5, -1.2, 1.2, 3.5]) k.box('#a56f3d', 2, .14, .14, x, .95, 2.1).box('#a56f3d', 2, .14, .14, x, .5, 2.1);
  k.cyl('#dcb64f', .7, .7, 1, 5.9, .65, 1.5, 12, Math.PI / 2).cyl('#dcb64f', .7, .7, 1, 5.9, .65, .3, 12, Math.PI / 2); 
}
{ // Market: long hall with striped stalls
  const k = new Kit(-15, -5); k.box('#9b9282', 13.4, .4, 4.4, 0, -.2, -.6).frame(12.8, 2.4, 3.4, .1, '#ead7ad', 0, -.9).roof('#8e6a43', 13.8, 1.9, 4.6, 2.5, 0, -.9);
  for (const x of [-6.9, 6.9]) k.box('#b1a794', 1.7, 4, 2, x, -.1, -.9).cyl('#a8482b', 0, 1.55, 1.4, x, 3.9, -.9, 4, 0, Math.PI / 4);
  [['#c23b34'], ['#e2ab3e'], ['#3f7a8a'], ['#c23b34'], ['#5f8a45']].forEach(([c], i) => { const x = -5 + i * 2.5;
    for (let j = 0; j < 5; j++) k.box(j % 2 ? '#f5ead0' : c, .42, .1, 1.9, x - .84 + j * .42, 1.95, 1.9, .28);
    for (const s of [-.95, .95]) k.box('#6b4527', .1, 1.75, .1, x + s, 0, 2.75); k.box('#9a6a3c', 1.9, .75, .8, x, 0, 2);
    for (let j = 0; j < 6; j++) k.ball(['#d2493a', '#e8b23f', '#86a83e', '#b9cdd3', '#e07b39'][i], .17, x - .7 + (j % 3) * .65, .86, 1.8 + (j > 2) * .35); });
}
{ // Barn and farmhouse
  const k = new Kit(-6, -15.5); k.box('#a83c2e', 5.4, 3, 5, 0, -.1).roof('#6d4a35', 6.2, 2.4, 6, 2.9, 0, 0, '#a83c2e');
  k.box('#f1e6cc', 2.2, 2.3, .1, 0, 0, 2.52).box('#8c2f25', 1.95, 2.1, .18, 0, 0, 2.52).box('#f1e6cc', .12, 2.7, .24, 0, -.25, 2.52, 0, 0, .75).box('#f1e6cc', .12, 2.7, .24, 0, -.25, 2.52, 0, 0, -.75);
  k.cyl('#b1a794', 1.1, 1.1, 5, 4.2, -.1, -.9, 12).cyl('#6d675d', 0, 1.35, 1.3, 4.2, 4.9, -.9, 12);
}
{ // Docks
  const k = new Kit(-28.5, 3.6, 0, 0); for (let i = 0; i < 18; i++) k.box(i % 2 ? '#a87a4c' : '#96693e', .46, .14, 2.1, 4 - i * .5, .35, 0);
  for (let i = 0; i < 5; i++) for (const z of [-1, 1]) k.cyl('#6b4527', .14, .16, 2.9, 3 - i * 2, -2, z, 7);
  for (let i = 0; i < 8; i++) k.box(i % 2 ? '#a87a4c' : '#96693e', 1.8, .14, .46, -3.6, .35, 1.2 + i * .5);
  k.box('#9a6a3c', .7, .6, .7, -1, .5, -.5).box('#8a5329', .5, .45, .5, -.3, .5, -.6).cyl('#8a5329', .3, .3, .7, 1.2, .5, .6, 10);
  k.cyl('#6b4527', .06, .08, 2, -4.7, .5, -.8, 6).put(new THREE.BoxGeometry(.32, .4, .32), '#ffd27a', -4.7, 2.5, -.8, 0, 0, 0, glow);
}
// beach gear, plaza well, fences, stones
{ const k = new Kit(-23.8, -3); k.box('#8a5329', .1, 1.7, .1, -1.2).box('#8a5329', .1, 1.7, .1, 1.2).box('#8a5329', 2.6, .1, .1, 0, 1.6);
  for (let i = 0; i < 5; i++) k.box('#9fb9bf', .16, .55, .08, -.9 + i * .45, 1.0); k.cyl('#a87a4c', .4, .32, .5, 1.9, 0, .5, 10); }
{ const k = new Kit(-.6, 8.6); k.cyl('#a59c8c', .95, 1.05, .9, 0, 0, 0, 12).cyl('#3a7f92', .75, .75, .1, 0, .84, 0, 12); for (const s of [-.85, .85]) k.box('#6b4527', .13, 2, .13, s, .3); k.roof('#a8482b', 2.3, .7, 1.6, 2.2); }
function fence(x1, z1, x2, z2) { const n = Math.round(Math.hypot(x2 - x1, z2 - z1) / 1.3), a = Math.atan2(-(z2 - z1), x2 - x1), L = Math.hypot(x2 - x1, z2 - z1) / n;
  for (let i = 0; i <= n; i++) { const x = x1 + (x2 - x1) * i / n, z = z1 + (z2 - z1) * i / n, k = new Kit(x, z, a); k.box('#8a6340', .16, .95, .16); if (i < n) k.box('#a17a50', L, .1, .07, L / 2, .35).box('#a17a50', L, .1, .07, L / 2, .7); } }
fence(-24, -20.8, -10, -20.8); fence(-24, -20.8, -24, -11); fence(-24, -11, -10, -11); fence(-10, -20.8, -10, -11);
fence(-8, 16.5, -2, 17); fence(6, 17, 13, 16);
{ const k = new Kit(-13.5, -14); k.box('#7a4f2b', .13, 2.1, .13).box('#7a4f2b', 1.7, .12, .12, 0, 1.3).box('#3e6684', .8, .9, .35, 0, .75).ball('#dcb64f', .3, 0, 1.95, 0).cyl('#8a5329', 0, .5, .5, 0, 2.1, 0, 8); }

// ---------- terrain ----------
const size = [150, 100], G = new THREE.PlaneGeometry(...size, 420, 280).rotateX(-Math.PI / 2); G.translate(8, 0, 4);
const pos = G.attributes.position, cols = new Float32Array(pos.count * 3);
const cA = '#7fae45 #6a9c3d #93bd52 #e6cf96 #c9a570 #b98f5b #8a9a5c #54803a'.split(' ').map(c => new THREE.Color(c));
const inField = (x, z) => x > -23.4 && x < -10.6 && z > -20.3 && z < -11.5;
for (let i = 0; i < pos.count; i++) {
  const x = pos.getX(i), z = pos.getZ(i), h = height(x, z), rd = roadDist(x, z);
  col.copy(cA[0]).lerp(cA[1], ss(-.6, .8, wob(x * 1.4, z * 1.5))).lerp(cA[2], ss(.3, 1, wob(z * .9, x)) * .6);
  col.lerp(cA[7], ss(21, 29, x) * .6);
  if (inField(x, z)) col.copy(cA[5]).multiplyScalar(.72 + .2 * Math.sin(z * 5.2));
  const plowed = z > 17.5 && x > -10 && x < 24 ? ss(17.5, 18.5, z) : 0;
  if (plowed) { const p = Math.floor((x + 10) / 8.5); col.lerp(new THREE.Color(['#d9b545', '#86a844', '#e0c25a', '#739a3c'][p % 4]).multiplyScalar(.92 + .1 * Math.sin(x * 4.5)), plowed * .9); }
  if (h > -.5) col.lerp(cA[4], 1 - ss(.75, 1.25, rd + wob(x * 3, z * 3) * .18));
  col.lerp(cA[3], 1 - ss(-.25, .06, h + wob(x * 2, z * 2) * .04)); if (h < -.9) col.lerp(new THREE.Color('#4f9d9c'), .6);
  pos.setY(i, h + (rd > 1.4 ? (R() - .5) * .05 : 0)); cols.set([col.r, col.g, col.b], i * 3);
}
G.setAttribute('color', new THREE.BufferAttribute(cols, 3)); G.computeVertexNormals();
const ground = new THREE.Mesh(G, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); ground.receiveShadow = true; scene.add(ground);

// ---------- water: depth tint, shoreline foam, moving glints ----------
const water = new THREE.Mesh(new THREE.PlaneGeometry(260, 200).rotateX(-Math.PI / 2).translate(-10, -.62, -30), new THREE.ShaderMaterial({
  transparent: true, uniforms: { t: { value: 0 } },
  vertexShader: `varying vec3 w; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader: `varying vec3 w; uniform float t;
  float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float wb(float x,float z){return sin(x*.35+z*.2)*.5+sin(z*.5-x*.17)*.5;}
  void main(){ float c=-27.+1.8*sin(w.z*.2)+.7*sin(w.z*.63+1.); float a=smoothstep(c-5.,c+3.5,w.x), b=smoothstep(-29.+wb(w.x,0.),-22.,w.z); float hgt=-2.4+min(a,b)*2.5; float d=-.62-hgt;
  float r=n(w.xz*.9+vec2(t*.35,t*.2))*.6+n(w.xz*2.1-vec2(t*.3,-t*.4))*.4;
  vec3 k=mix(vec3(.16,.60,.60),vec3(.035,.27,.40),smoothstep(0.,1.6,d)); k+=smoothstep(.66,.74,r)*vec3(.16,.2,.17);
  float foam=smoothstep(.62,.7,sin(d*11.-t*1.4+r*3.)*.5+.5)*(1.-smoothstep(.15,.75,d)); foam=max(foam,1.-smoothstep(.0,.1,d)); k=mix(k,vec3(.92,.97,.93),foam*.8);
  float far=smoothstep(62.,125.,distance(cameraPosition,w)); k=mix(k,vec3(.42,.68,.72),far);
  gl_FragColor=vec4(k,mix(.66,.97,smoothstep(0.,1.2,d))); 
  #include <colorspace_fragment>
  }` })); scene.add(water);

// ---------- instanced vegetation ----------
const flat = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .9, ...o });
function sprite(parts) { const l = []; for (const [g, c, x, y, z] of parts) add(g, c, new THREE.Matrix4().makeTranslation(x, y, z), l); return mergeGeometries(l); }
const cone = (r, h) => new THREE.ConeGeometry(r, h, 8), ico = r => new THREE.IcosahedronGeometry(r, 1), cy = (a, b, h) => new THREE.CylinderGeometry(a, b, h, 6);
const pine = sprite([[cy(.16, .24, 1.2), '#6b4527', 0, .5, 0], [cone(1.35, 1.9), '#3c6f3f', 0, 1.8, 0], [cone(1.08, 1.7), '#467f45', 0, 2.75, 0], [cone(.72, 1.5), '#55904c', 0, 3.7, 0]]);
const oak = sprite([[cy(.18, .3, 1.7), '#6f4a2c', 0, .8, 0], [ico(1.25), '#5f9a3f', 0, 2.5, 0], [ico(.95), '#73ab48', .75, 2.1, .3], [ico(.9), '#528b3a', -.7, 2.2, -.2], [ico(.75), '#84b850', .1, 3.3, .2]]);
const autumn = sprite([[cy(.18, .3, 1.7), '#6f4a2c', 0, .8, 0], [ico(1.2), '#d08a35', 0, 2.5, 0], [ico(.9), '#e0a344', .7, 2.1, .3], [ico(.85), '#bd7430', -.7, 2.2, -.1]]);
const tuft = sprite([[cone(.09, .5), '#8dbb4b', 0, .22, 0], [cone(.08, .4), '#79a840', .14, .18, .05], [cone(.08, .42), '#a0c95a', -.12, .18, .08]]);
const bloom = sprite([[cy(.02, .02, .35), '#5f9a3f', 0, .15, 0], [ico(.1), '#f6e7c0', 0, .38, 0], [ico(.09), '#e6705c', .22, .3, .1], [ico(.09), '#f0c04a', -.15, .33, .18]]);
const crop = sprite([[cone(.17, .75), '#7fb03f', 0, .35, 0], [cone(.13, .55), '#9cc650', .15, .28, 0], [ico(.13), '#ef8a36', -.05, .16, .14]]);
const wheat = sprite([[cone(.1, 1), '#e6c050', 0, .45, 0], [cone(.09, .85), '#d6aa3e', .16, .4, .05], [cone(.09, .9), '#f0d070', -.13, .42, .08]]);
const rock = sprite([[new THREE.DodecahedronGeometry(.5), '#a09a8d', 0, .15, 0], [new THREE.DodecahedronGeometry(.3), '#8b867b', .5, .05, .2]]);
const sites = [[-.6, 8.6, 1.6, 1.4], [-17, 8.5, 5.6, 4], [16, 7, 5.8, 4.4], [16, -15.5, 6.6, 4.8], [21, -2.6, 4.2, 4], [13.3, -4.8, 5.4, 3.4], [2, 0, 7, 3.6], [-15, -5, 8.4, 3.6], [-6, -15.5, 6, 4]];
const free = (x, z, p = 0) => height(x, z) > -.05 && roadDist(x, z) > 1.5 + p && !inField(x, z) && !(x > -24.8 && x < -9.4 && z < -10.4 && z > -21.4) && sites.every(([a, b, w, d]) => Math.abs(x - a) > w + p || Math.abs(z - b) > d + p);
function scatter(geo, n, pick, s0, s1, shadow = true) {
  const mats = []; for (let i = 0; i < n * 6 && mats.length < n; i++) { const q = pick(i); if (!q) continue; const [x, z] = q, s = rr(s0, s1);
    mats.push(new THREE.Matrix4().compose(V(x, height(x, z) - .04, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rr(-.05, .05), rr(0, 6.3), 0)), V(s, s * rr(.88, 1.15), s))); }
  const m = new THREE.InstancedMesh(geo, flat(), mats.length); mats.forEach((a, i) => { m.setMatrixAt(i, a); m.setColorAt(i, col.setScalar(rr(.86, 1.12))); }); m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
}
const taken = [], spaced = (x, z, d) => { if (taken.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < d * d)) return false; taken.push([x, z]); return true; };
const wood = () => { const z = rr(-25, 32), x = rr(24.2 + Math.abs(z - 3) * .06, 52); return free(x, z) && spaced(x, z, 1.55) && [x, z]; };
scatter(pine, 210, wood, .85, 1.5); scatter(oak, 120, wood, .85, 1.35); scatter(autumn, 14, wood, .8, 1.15);
scatter(oak, 26, () => { const x = rr(-24, 23), z = rr(-23, 16); return free(x, z, .9) && spaced(x, z, 3) && [x, z]; }, .6, .95);
scatter(pine, 26, () => { const x = rr(-14, 30), z = rr(-23.5, -20); return free(x, z, .4) && spaced(x, z, 1.9) && [x, z]; }, .7, 1.15);
const meadow = () => { const x = rr(-27, 34), z = rr(-23, 17.4); return free(x, z, -.3) && [x, z]; };
scatter(tuft, 1500, meadow, .6, 1.3, false); scatter(bloom, 260, meadow, .7, 1.2, false); scatter(rock, 46, meadow, .4, 1);
scatter(rock, 26, () => { const z = rr(-20, 26), x = coast(z) + rr(-2.6, .8); return Math.abs(z - 4) > 3 && Math.abs(z + 2) > 2.5 && [x, z]; }, .7, 1.7);
scatter(crop, 230, i => i < 230 && [-22.6 + (i % 23) * .53, -19.8 + Math.floor(i / 23) * .86 + rr(-.05, .05)], .8, 1.1);
scatter(wheat, 1500, () => { const x = rr(-9.6, 24), z = rr(18.6, 30); return Math.floor((x + 10) / 8.5) % 2 === 0 && [x, z]; }, .75, 1.1);

// ---------- figures ----------
function person(tunic, hair = '#5a3820', cape) { const p = [[cy(.22, .36, .8), tunic, 0, .72, 0], [ico(.24), '#efbf94', 0, 1.35, 0], [new THREE.SphereGeometry(.27, 8, 5, 0, 6.3, 0, 1.5), hair, 0, 1.4, 0], [cy(.08, .08, .4), '#4a3526', .13, .2, 0], [cy(.08, .08, .4), '#4a3526', -.13, .2, 0], [new THREE.BoxGeometry(.14, .55, .16), tunic, .34, .8, 0], [new THREE.BoxGeometry(.14, .55, .16), tunic, -.34, .8, 0]];
  if (cape) p.push([new THREE.BoxGeometry(.6, .85, .08), cape, 0, .75, -.3], [new THREE.BoxGeometry(.07, 1.1, .05), '#dfe5e8', .2, 1, -.4]);
  const m = new THREE.Mesh(sprite(p), flat()); m.castShadow = true; scene.add(m); return m; }
const folk = [['#7a5ca0', 'c', 'w'], ['#4f7f56', 'M', 'mw'], ['#b5763a', 'n', 'nw'], ['#3f7a8a', 'ne', 'H'], ['#a5493d', 't', 'T'], ['#8b7d4a', 'iw', 'I'], ['#5f6f9c', 'D', 'w']].map(([c, a, b], i) => ({ m: person(c, ['#5a3820', '#2f241d', '#c08a3e'][i % 3]), a: nodes[a], b: nodes[b], o: i * 3.7 }));
const horse = c => sprite([[new THREE.BoxGeometry(1.5, .75, .6), c, 0, 1.1, 0], [new THREE.BoxGeometry(.4, .95, .4), c, .8, 1.6, 0], [new THREE.BoxGeometry(.7, .36, .34), c, 1.05, 2, 0], [new THREE.BoxGeometry(.12, .8, .2), '#3a2618', .56, 1.8, 0], [new THREE.BoxGeometry(.12, .7, .16), '#3a2618', -.8, 1.05, 0], ...[[.6, .2], [.6, -.2], [-.6, .2], [-.6, -.2]].map(([x, z]) => [new THREE.BoxGeometry(.2, .8, .2), c, x, .4, z])]);
[[-1.6, 1.2, -1.57, '#8a5a34'], [3.2, 1.2, -1.57, '#d8cbb4'], [-5.6, 1.4, .5, '#8f5630']].forEach(([x, z, r, c]) => { const m = new THREE.Mesh(horse(c), flat()); m.position.set(x, height(x, z), z); m.rotation.y = r; m.castShadow = true; scene.add(m); });
const sheep = sprite([[ico(.42), '#f3ecdc', 0, .6, 0], [ico(.34), '#fbf6ea', -.3, .62, 0], [ico(.18), '#3d342e', .45, .72, 0], [cy(.05, .05, .4), '#3d342e', .15, .2, .15], [cy(.05, .05, .4), '#3d342e', -.25, .2, -.15]]);
scatter(sheep, 9, () => { const x = rr(-24, -11), z = rr(15, 20); return spaced(x, z, 1.6) && [x, z]; }, .9, 1.15);
const hero = person('#2f6f9f', '#6b3f1f', '#c23b34'); hero.scale.setScalar(1.35); let at = 'c', route = []; hero.position.set(4, height(4, 6), 6.8);
const ring = new THREE.Mesh(new THREE.RingGeometry(.75, .95, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, depthWrite: false })); scene.add(ring);
function boat(x, z, r, sail) { const s = new THREE.Shape(); s.moveTo(-1.6, -.6); s.lineTo(1, -.6); s.quadraticCurveTo(1.9, -.35, 2.2, 0); s.quadraticCurveTo(1.9, .35, 1, .6); s.lineTo(-1.6, .6);
  const l = [], g = new THREE.ExtrudeGeometry(s, { depth: .55, bevelEnabled: true, bevelSize: .08, bevelThickness: .05, bevelSegments: 1 }).rotateX(-Math.PI / 2); add(g, '#8a5329', new THREE.Matrix4(), l); add(new THREE.BoxGeometry(2.3, .1, .85), '#5b3a22', new THREE.Matrix4().makeTranslation(-.2, .62, 0), l);
  if (sail) { add(cy(.06, .08, 3.8), '#6b4527', new THREE.Matrix4().makeTranslation(.2, 2.3, 0), l); const t = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(-1.9, .1), new THREE.Vector2(0, 2.9)]); add(new THREE.ExtrudeGeometry(t, { depth: .06, bevelEnabled: false }), sail, new THREE.Matrix4().makeTranslation(.12, 1.1, 0), l); add(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(1.5, 0), new THREE.Vector2(0, 2.5)]), { depth: .06, bevelEnabled: false }), '#fbf1da', new THREE.Matrix4().makeTranslation(.3, 1.1, 0), l); }
  const m = new THREE.Mesh(mergeGeometries(l), flat({ side: 2 })); m.position.set(x, -.75, z); m.rotation.y = r; m.castShadow = true; scene.add(m); return m; }
const boats = [boat(-30.5, .9, .1, '#f6e6c4'), boat(-35.2, 7, 1.4), boat(-37, -9, -.5, '#d8604a')];

const solid = new THREE.Mesh(mergeGeometries(batch), flat()); solid.castShadow = solid.receiveShadow = true; scene.add(solid);
scene.add(new THREE.Mesh(mergeGeometries(glow), new THREE.MeshBasicMaterial({ vertexColors: true })));
const flagM = flags.map(([p, c]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, .75, 8, 1).translate(.7, 0, 0), new THREE.MeshStandardMaterial({ color: c, side: 2 })); m.position.copy(p); m.castShadow = true; scene.add(m); return m; });
const puffs = smokes.flatMap(p => Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(ico(.4), new THREE.MeshStandardMaterial({ color: '#fff7ea', transparent: true, depthWrite: false })); scene.add(m); return { m, p, o: i / 7 }; }));

// ---------- HUD ----------
const $ = s => document.querySelector(s), pins = {};
for (const [k, [name, , x, y, z]] of Object.entries(places)) {
  const b = document.createElement('button'); b.className = 'pin'; b.innerHTML = `<kbd>${k}</kbd><span>${name}</span>`; b.onclick = () => go(k); $('#pins').appendChild(b); pins[k] = { b, v: V(x, y + height(x, z) * .5, z) };
}
let fly = null, sel = null;
const up = k => { const l = [k]; while (nodes[l.at(-1)][2]) l.push(nodes[l.at(-1)][2]); return l; };
function go(k) {
  const A = up(at), B = up(k), m = A.find(n => B.includes(n)); route = [...A.slice(route.length ? 0 : 1, A.indexOf(m) + 1), ...B.slice(0, B.indexOf(m)).reverse()]; at = k;
  sel = k; const [name, text, x, , z] = places[k]; $('#place h2').textContent = name; $('#place p').textContent = text; $('#back').hidden = false;
  for (const j in pins) pins[j].b.classList.toggle('on', j === k);
  const t = V(x, 1.5, z + 1); fly = { p: V(x * .92, 15, z + 21), t };
}
function overview() { sel = null; $('#place h2').textContent = 'Hayward'; $('#place p').textContent = 'Press a letter or choose a place to walk there.'; $('#back').hidden = true; for (const j in pins) pins[j].b.classList.remove('on'); fly = { p: homeP(), t: home.t.clone() }; }
$('#back').onclick = overview;
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (inside) return tavernKey(e); const k = e.key.toUpperCase(); if (places[k]) go(k); else if (e.key === 'Escape') overview(); });
controls.addEventListener('start', () => fly = null);

// ---------- player: saved in this browser ----------
const today = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
let player; try { player = JSON.parse(localStorage.getItem('fk-player')); } catch {}
player = load(player, today());
function drawPlayer() {
  const p = player, set = (id, v) => { const e = $(id); if (e.textContent === String(v)) return; const had = e.textContent; e.textContent = v; if (had) { e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); } };
  set('#hp', p.hitpts + '/' + p.totalhit); $('#hpbar').style.width = p.hitpts / p.totalhit * 100 + '%'; set('#str', p.strength); set('#dex', p.dex); set('#magic', p.spec); set('#hunts', p.forest); set('#skill', p.skill); set('#exp', p.exp); set('#hunger', HUNGER[p.hunger]); set('#gold', p.coins);
  try { localStorage.setItem('fk-player', JSON.stringify(p)); } catch {}
}
drawPlayer();
$('#again').onclick = () => { player = newPlayer(today()); drawPlayer(); if (inside) location.reload(); };

// ---------- places you can go into ----------
const tools = { Kit, person, flat, capture, pine, oak, tuft, bloom, rock }, visits = {
  T: { title: "Hayward Farmer's Tavern", view: buildInterior(tools), run: () => tavern(io, player) },
  E: { title: 'Hayward Forest', view: buildClearing(tools), run: from => forest(io, player, from === 'B') },
};
let room = visits.T.view, inside = false, answer = null, hurry = null;
const NAMES = { bartender: 'Bartender', harvey: 'Harvey', bill: 'Bill', third: 'Farmer', you: 'You' };
const wait = ms => new Promise(r => setTimeout(r, ms));
const io = {
  say(text, who = '', name) {
    if (stale) { stale = false; $('#talk').replaceChildren(); }
    const p = document.createElement('p'); p.className = who; const label = name ?? NAMES[who];
    if (label) { const b = document.createElement('b'); b.textContent = label; p.append(b); }
    p.append(text.replace(/  +/g, ' ')); $('#talk').append(p); $('#talk').scrollTop = 1e6; room.speak?.(who);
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
    const box = $('#acts'), focus = box.contains(document.activeElement); box.className = menu ? 'menu' : ''; box.replaceChildren();
    answer = k => { if (!options.some(o => o[0] === k)) return; answer = null; if (menu) stale = true; box.replaceChildren(); done(k); };
    answer.cancel = cancel; answer.enter = enter;
    for (const [k, label, cost] of options) { if (!label) continue; const b = document.createElement('button'); if (k !== ' ') { const d = document.createElement('kbd'); d.textContent = k; b.append(d); } const t = document.createElement('span'); t.textContent = label; b.append(t); if (cost) { const c = document.createElement('small'); c.textContent = typeof cost === 'number' ? cost + ' gold' : cost; b.append(c); } b.onclick = () => answer?.(k); box.append(b); }
    if (focus) box.firstChild.focus(); $('#talk').scrollTop = 1e6;
  }),
  ask: (max, hints = [], verb = hints.length ? 'Ask' : 'Say it') => new Promise(done => {
    const box = $('#acts'), f = document.createElement('form'), i = document.createElement('input'), go = document.createElement('button'); box.className = 'ask'; box.replaceChildren();
    const end = v => { answer = null; box.replaceChildren(); done(v); }; answer = () => {}; answer.end = end;
    i.maxLength = max; i.autocomplete = 'off'; i.setAttribute('aria-label', hints.length ? 'Ask about' : 'Your answer'); i.placeholder = hints.length ? 'Ask about\u2026' : ''; go.textContent = verb; f.append(i, go); f.onsubmit = e => { e.preventDefault(); end(i.value); };
    if (hints.length) { const h = document.createElement('div'); for (const w of hints) { const b = document.createElement('button'); b.textContent = w; b.onclick = () => end(w); h.append(b); } box.append(h); }
    box.append(f); i.focus(); $('#talk').scrollTop = 1e6;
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
function floatText(who, text, kind) { const s = document.createElement('span'); s.className = 'float ' + kind; s.textContent = text; const [x, y] = room.spot(who, innerWidth, innerHeight); s.style.left = x + 'px'; s.style.top = y + 'px'; document.body.append(s); setTimeout(() => s.remove(), 1100); }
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
// minimap painted from the real terrain
const mm = $('#map'), mc = mm.getContext('2d'), base = document.createElement('canvas'); base.width = mm.width; base.height = mm.height; { const c = base.getContext('2d'), im = c.createImageData(base.width, base.height);
  for (let j = 0; j < base.height; j++) for (let i = 0; i < base.width; i++) { const x = -36 + i / base.width * 72, z = -25 + j / base.height * 48, h = height(x, z); let q = h < -.62 ? [47, 118, 134] : h < 0 ? [226, 204, 148] : x > 24 ? [70, 112, 58] : [122, 160, 76]; if (h > -.3 && roadDist(x, z) < .9) q = [214, 180, 128]; if (inField(x, z)) q = [156, 116, 70]; im.data.set([...q, 255], (j * base.width + i) * 4); }
  c.putImageData(im, 0, 0); c.fillStyle = '#7c3f2a'; for (const [a, b, w, d] of sites.slice(1)) c.fillRect((a + 36 - w * .65) / 72 * base.width, (b + 25 - d * .55) / 48 * base.height, w * 1.3 / 72 * base.width, d * 1.1 / 48 * base.height); }

const homeP = () => { const k = Math.max(1, 1.72 / camera.aspect); return home.t.clone().add(home.p.clone().sub(home.t).multiplyScalar(Math.min(k, 1.5))); };
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); { const k = homeP().distanceTo(home.t) / home.p.distanceTo(home.t); scene.fog.near = 74 * k; scene.fog.far = 135 * k; } controls.maxDistance = Math.max(68, homeP().distanceTo(home.t) + 2); if (!sel) { camera.position.copy(homeP()); controls.target.copy(home.t); }
  const b = $('#scene').getBoundingClientRect(), wide = b.top < h * .3; for (const v of Object.values(visits)) v.view.resize(w, h, wide ? w - b.left : 0, wide ? 0 : h - b.top, wide || !inside ? 0 : $('#me').getBoundingClientRect().bottom + 30); }
addEventListener('resize', resize); resize();
const start = player.hitpts < 1 ? 'E' : { '#tavern': 'T', '#forest': 'E' }[location.hash]; if (start) { at = sel = start; hero.position.set(nodes[start][0], 0, nodes[start][1]); } else wake();

const clock = new THREE.Clock(), still = matchMedia('(prefers-reduced-motion: reduce)').matches; let T = 8;
const tmp = V();
function tick() {
  const dt = Math.min(.05, clock.getDelta()); if (!still) T += dt; water.material.uniforms.t.value = T;
  if (document.body.classList.contains('inside')) { room.tick(dt, T, still); renderer.render(room.scene, room.camera); if (foe) { const [x, y] = room.spot('foe', innerWidth, innerHeight); $('#foe').style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; } return requestAnimationFrame(tick); }
  if (visits[sel] && !route.length && !inside) visit(sel);
  if (fly) { const f = still ? 1 : 1 - Math.exp(-dt * 2.6); camera.position.lerp(fly.p, f); controls.target.lerp(fly.t, f); if (camera.position.distanceTo(fly.p) < .05) fly = null; }
  controls.update();
  if (route.length) { const [x, z] = nodes[route[0]], dx = x - hero.position.x, dz = z - hero.position.z, d = Math.hypot(dx, dz), s = still ? d : dt * 7; if (d <= s + .02) { hero.position.x = x; hero.position.z = z; route.shift(); } else { hero.position.x += dx / d * s; hero.position.z += dz / d * s; hero.rotation.y = Math.atan2(dx, dz); } }
  hero.position.y = height(hero.position.x, hero.position.z) + (route.length ? Math.abs(Math.sin(T * 11)) * .14 : 0); if (at === 'D') hero.position.y = Math.max(hero.position.y, .1);
  ring.position.set(hero.position.x, height(hero.position.x, hero.position.z) + .1, hero.position.z); ring.material.opacity = .75 + .25 * Math.sin(T * 3);
  for (const f of folk) { const q = (Math.sin(T * .16 + f.o) + 1) / 2, x = f.a[0] + (f.b[0] - f.a[0]) * q, z = f.a[1] + (f.b[1] - f.a[1]) * q + .5, s = Math.sign(Math.cos(T * .16 + f.o)); f.m.position.set(x, height(x, z) + Math.abs(Math.sin(T * 6 + f.o)) * .05, z); f.m.rotation.y = Math.atan2((f.b[0] - f.a[0]) * s, (f.b[1] - f.a[1]) * s); }
  boats.forEach((b, i) => { b.position.y = -.78 + Math.sin(T * 1.2 + i * 2) * .07; b.rotation.z = Math.sin(T + i) * .03; });
  flagM.forEach((m, i) => { const p = m.geometry.attributes.position; for (let j = 0; j < p.count; j++) { const x = p.getX(j); p.setZ(j, Math.sin(x * 4 - T * 5 + i) * .16 * x); } p.needsUpdate = true; });
  for (const u of puffs) { const q = (T * .13 + u.o) % 1; u.m.position.set(u.p.x + q * q * 2.4, u.p.y + q * 3.6, u.p.z - q * .5); u.m.scale.setScalar(.45 + q * 1.5); u.m.material.opacity = .55 * (1 - q) * ss(0, .1, q); }
  renderer.render(scene, camera);
  for (const k in pins) { tmp.copy(pins[k].v).project(camera); const s = pins[k].b.style; s.transform = `translate(${((tmp.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - tmp.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-100%)`; s.visibility = Math.abs(tmp.x) < 1.05 && Math.abs(tmp.y) < 1.05 ? 'visible' : 'hidden'; }
  mc.drawImage(base, 0, 0); mc.fillStyle = '#ffe08a'; mc.strokeStyle = '#2b1c12'; mc.lineWidth = 3; mc.beginPath(); mc.arc((hero.position.x + 36) / 72 * mm.width, (hero.position.z + 25) / 48 * mm.height, 7, 0, 7); mc.fill(); mc.stroke();
  requestAnimationFrame(tick);
}
tick();
