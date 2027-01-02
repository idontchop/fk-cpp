// The town and its surroundings: builds everything in town.js on the land, and moves what moves by itself.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit, R, block, cone, copies, cy, draw, flat, ico, paint, person, placed, rr, shaded, shiny, sprite, times, upTo } from './kit.js';
import { coast, height, inField, nearField, roadDist, ss, wob } from './land.js';
import { boats, buildings, horses, nodes, sites, walkers } from './town.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), color = c => new THREE.Color(c);

// ---------- buildings stand on the terrain ----------
class TownKit extends Kit {
  constructor([x, z, turn, y = height(x, z)], out) { super([x, z, turn, y], out); }
  flag(x, y, z, c) { this.cyl('#4b2f1e', .05, .05, 2.2, x, y, z, 5); this.out.flags.push([V(x + .02, y + 1.8, z).applyMatrix4(this.m), c]); }
  smoke(x, y, z) { this.out.smokes.push(V(x, y, z).applyMatrix4(this.m)); }
}
function build() {
  const out = { parts: [], lights: [], flags: [], smokes: [] };
  buildings.forEach(({ at, parts }) => draw(new TownKit(at, out), parts)); return out;
}

// ---------- ground ----------
const [GRASS, DARK_GRASS, LIGHT_GRASS, SAND, DIRT, PLOUGHED, FOREST] = '#7fae45 #6a9c3d #93bd52 #e6cf96 #c9a570 #b98f5b #54803a'.split(' ').map(color), SEABED = color('#4f9d9c');
const CROPS = ['#d9b545', '#86a844', '#e0c25a', '#739a3c'].map(color), cropAt = x => Math.floor((x + 10) / 8.5);
function ground(x, z) { // later colors cover earlier ones
  const h = height(x, z), road = roadDist(x, z), crops = z > 17.5 && x > -10 && x < 24 ? ss(17.5, 18.5, z) : 0;
  const c = inField(x, z) ? PLOUGHED.clone().multiplyScalar(.72 + .2 * Math.sin(z * 5.2))
    : GRASS.clone().lerp(DARK_GRASS, ss(-.6, .8, wob(x * 1.4, z * 1.5))).lerp(LIGHT_GRASS, ss(.3, 1, wob(z * .9, x)) * .6).lerp(FOREST, ss(21, 29, x) * .6);
  if (crops) c.lerp(CROPS[cropAt(x) % 4].clone().multiplyScalar(.92 + .1 * Math.sin(x * 4.5)), crops * .9);
  if (h > -.5) c.lerp(DIRT, 1 - ss(.75, 1.25, road + wob(x * 3, z * 3) * .18));
  c.lerp(SAND, 1 - ss(-.25, .06, h + wob(x * 2, z * 2) * .04));
  if (h < -.9) c.lerp(SEABED, .6);
  return [h + (road > 1.4 ? (R() - .5) * .05 : 0), c];
}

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
  }` }));

// ---------- plants and animals ----------
const SHAPES = {
  pine: [[cy(.16, .24, 1.2), '#6b4527', 0, .5, 0], [cone(1.35, 1.9), '#3c6f3f', 0, 1.8, 0], [cone(1.08, 1.7), '#467f45', 0, 2.75, 0], [cone(.72, 1.5), '#55904c', 0, 3.7, 0]],
  oak: [[cy(.18, .3, 1.7), '#6f4a2c', 0, .8, 0], [ico(1.25), '#5f9a3f', 0, 2.5, 0], [ico(.95), '#73ab48', .75, 2.1, .3], [ico(.9), '#528b3a', -.7, 2.2, -.2], [ico(.75), '#84b850', .1, 3.3, .2]],
  autumn: [[cy(.18, .3, 1.7), '#6f4a2c', 0, .8, 0], [ico(1.2), '#d08a35', 0, 2.5, 0], [ico(.9), '#e0a344', .7, 2.1, .3], [ico(.85), '#bd7430', -.7, 2.2, -.1]],
  tuft: [[cone(.09, .5), '#8dbb4b', 0, .22, 0], [cone(.08, .4), '#79a840', .14, .18, .05], [cone(.08, .42), '#a0c95a', -.12, .18, .08]],
  bloom: [[cy(.02, .02, .35), '#5f9a3f', 0, .15, 0], [ico(.1), '#f6e7c0', 0, .38, 0], [ico(.09), '#e6705c', .22, .3, .1], [ico(.09), '#f0c04a', -.15, .33, .18]],
  crop: [[cone(.17, .75), '#7fb03f', 0, .35, 0], [cone(.13, .55), '#9cc650', .15, .28, 0], [ico(.13), '#ef8a36', -.05, .16, .14]],
  wheat: [[cone(.1, 1), '#e6c050', 0, .45, 0], [cone(.09, .85), '#d6aa3e', .16, .4, .05], [cone(.09, .9), '#f0d070', -.13, .42, .08]],
  rock: [[new THREE.DodecahedronGeometry(.5), '#a09a8d', 0, .15, 0], [new THREE.DodecahedronGeometry(.3), '#8b867b', .5, .05, .2]],
};
const SHEEP = [[ico(.42), '#f3ecdc', 0, .6, 0], [ico(.34), '#fbf6ea', -.3, .62, 0], [ico(.18), '#3d342e', .45, .72, 0], [cy(.05, .05, .4), '#3d342e', .15, .2, .15], [cy(.05, .05, .4), '#3d342e', -.25, .2, -.15]];
const horse = c => [
  [block(1.5, .75, .6), c, 0, 1.1, 0], [block(.4, .95, .4), c, .8, 1.6, 0], [block(.7, .36, .34), c, 1.05, 2, 0], [block(.12, .8, .2), '#3a2618', .56, 1.8, 0], [block(.12, .7, .16), '#3a2618', -.8, 1.05, 0],
  ...[[.6, .2], [.6, -.2], [-.6, .2], [-.6, -.2]].map(([x, z]) => [block(.2, .8, .2), c, x, .4, z]),
];

const free = (x, z, p = 0) => height(x, z) > -.05 && roadDist(x, z) > 1.5 + p && !inField(x, z) && !nearField(x, z) && sites.every(([a, b, w, d]) => Math.abs(x - a) > w + p || Math.abs(z - b) > d + p);
const taken = [], spaced = (x, z, d) => !taken.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < d * d) && !!taken.push([x, z]);
// Where things may stand. Each tries one spot, and returns false when it doesn't fit.
const forest = () => { const z = rr(-25, 32), x = rr(24.2 + Math.abs(z - 3) * .06, 52); return free(x, z) && spaced(x, z, 1.55) && [x, z]; };
const amongHouses = () => { const x = rr(-24, 23), z = rr(-23, 16); return free(x, z, .9) && spaced(x, z, 3) && [x, z]; };
const northCoast = () => { const x = rr(-14, 30), z = rr(-23.5, -20); return free(x, z, .4) && spaced(x, z, 1.9) && [x, z]; };
const meadow = () => { const x = rr(-27, 34), z = rr(-23, 17.4); return free(x, z, -.3) && [x, z]; };
const shore = () => { const z = rr(-20, 26), x = coast(z) + rr(-2.6, .8); return Math.abs(z - 4) > 3 && Math.abs(z + 2) > 2.5 && [x, z]; };
const rows = i => i < 230 && [-22.6 + (i % 23) * .53, -19.8 + Math.floor(i / 23) * .86 + rr(-.05, .05)];
const wheatField = () => { const x = rr(-9.6, 24), z = rr(18.6, 30); return cropAt(x) % 2 === 0 && [x, z]; };
const pasture = () => { const x = rr(-24, -11), z = rr(15, 20); return spaced(x, z, 1.6) && [x, z]; };
// shape, how many at most, where, smallest and largest size. Order matters: later trees keep away from earlier ones.
const GROWING = [
  ['pine', 210, forest, .85, 1.5], ['oak', 120, forest, .85, 1.35], ['autumn', 14, forest, .8, 1.15], ['oak', 26, amongHouses, .6, .95], ['pine', 26, northCoast, .7, 1.15],
  ['tuft', 1500, meadow, .6, 1.3], ['bloom', 260, meadow, .7, 1.2], ['rock', 46, meadow, .4, 1], ['rock', 26, shore, .7, 1.7], ['crop', 230, rows, .8, 1.1], ['wheat', 1500, wheatField, .75, 1.1],
];
const NO_SHADOW = ['tuft', 'bloom'];
function scatter(shape, n, where, small, large) {
  return copies(shape, upTo(n, n * 6, i => {
    const at = where(i); if (!at) return null;
    const [x, z] = at, s = rr(small, large); return placed(x, height(x, z) - .04, z, [rr(-.05, .05), rr(0, 6.3), 0], [s, s * rr(.88, 1.15), s]);
  }), () => rr(.86, 1.12));
}

// ---------- things that move ----------
const HAIR = ['#5a3820', '#2f241d', '#c08a3e'];
const walker = ([tunic, from, to], i) => ({ m: person(tunic, HAIR[i % 3]), a: nodes[from], b: nodes[to], o: i * 3.7 });
function still(geometry, x, y, z, turn, material = flat()) { const m = new THREE.Mesh(geometry, material); m.position.set(x, y, z); m.rotation.y = turn; m.castShadow = true; return m; }
function hull() {
  const s = new THREE.Shape(); s.moveTo(-1.6, -.6); s.lineTo(1, -.6); s.quadraticCurveTo(1.9, -.35, 2.2, 0); s.quadraticCurveTo(1.9, .35, 1, .6); s.lineTo(-1.6, .6);
  return new THREE.ExtrudeGeometry(s, { depth: .55, bevelEnabled: true, bevelSize: .08, bevelThickness: .05, bevelSegments: 1 }).rotateX(-Math.PI / 2);
}
const cloth = (...corners) => new THREE.ExtrudeGeometry(new THREE.Shape(corners.map(c => new THREE.Vector2(...c))), { depth: .06, bevelEnabled: false });
const boat = ([x, z, turn, sail]) => still(sprite([
  [hull(), '#8a5329', 0, 0, 0], [block(2.3, .1, .85), '#5b3a22', -.2, .62, 0],
  ...sail ? [[cy(.06, .08, 3.8), '#6b4527', .2, 2.3, 0], [cloth([0, 0], [-1.9, .1], [0, 2.9]), sail, .12, 1.1, 0], [cloth([0, 0], [1.5, 0], [0, 2.5]), '#fbf1da', .3, 1.1, 0]] : [],
]), x, -.75, z, turn, flat({ side: 2 }));
const flag = ([at, c]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, .75, 8, 1).translate(.7, 0, 0), new THREE.MeshStandardMaterial({ color: c, side: 2 })); m.position.copy(at); m.castShadow = true; return m; };
const puff = (p, o) => ({ m: new THREE.Mesh(ico(.4), new THREE.MeshStandardMaterial({ color: '#fff7ea', transparent: true, depthWrite: false })), p, o });

function walk({ m, a, b, o }, T) {
  const q = (Math.sin(T * .16 + o) + 1) / 2, x = a[0] + (b[0] - a[0]) * q, z = a[1] + (b[1] - a[1]) * q + .5, s = Math.sign(Math.cos(T * .16 + o));
  m.position.set(x, height(x, z) + Math.abs(Math.sin(T * 6 + o)) * .05, z); m.rotation.y = Math.atan2((b[0] - a[0]) * s, (b[1] - a[1]) * s);
}
function wave({ geometry: { attributes: { position: p } } }, i, T) { for (let j = 0; j < p.count; j++) { const x = p.getX(j); p.setZ(j, Math.sin(x * 4 - T * 5 + i) * .16 * x); } p.needsUpdate = true; }
function rise({ m, p, o }, T) { const q = (T * .13 + o) % 1; m.position.set(p.x + q * q * 2.4, p.y + q * 3.6, p.z - q * .5); m.scale.setScalar(.45 + q * 1.5); m.material.opacity = .55 * (1 - q) * ss(0, .1, q); }

function sunlight() {
  const sun = new THREE.DirectionalLight('#ffd49a', 3.5); sun.position.set(-34, 34, 16); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 40, bottom: -40, near: 1, far: 120 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .05; return sun;
}

// Everything draws its shades from one sequence, so the order here decides how the town looks.
export function buildTown() {
  const scene = new THREE.Scene(); scene.background = color('#9fd0dc'); scene.fog = new THREE.Fog('#a9d3d8', 74, 135);
  const out = build(), land = paint(new THREE.PlaneGeometry(150, 100, 420, 280).rotateX(-Math.PI / 2).translate(8, 0, 4), ground);
  const shapes = Object.fromEntries(Object.entries(SHAPES).map(([name, parts]) => [name, sprite(parts)]));
  const plants = GROWING.map(([name, ...how]) => { const m = scatter(shapes[name], ...how); m.castShadow = !NO_SHADOW.includes(name); return m; });
  const folk = walkers.map(walker), steeds = horses.map(([x, z, turn, c]) => still(sprite(horse(c)), x, height(x, z), z, turn)), flock = scatter(sprite(SHEEP), 9, pasture, .9, 1.15);
  const hero = person('#2f6f9f', '#6b3f1f', '#c23b34'), fleet = boats.map(boat), flags = out.flags.map(flag), puffs = out.smokes.flatMap(p => times(7, i => puff(p, i / 7)));
  hero.scale.setScalar(1.35);
  scene.add(new THREE.HemisphereLight('#cfe8ff', '#6d6a3c', 1.25), sunlight(), land, water, ...plants, ...folk.map(f => f.m), ...steeds, flock, hero, ...fleet, shaded(mergeGeometries(out.parts)), shiny(mergeGeometries(out.lights)), ...flags, ...puffs.map(p => p.m));
  return {
    scene, hero, shapes,
    tick(T) {
      water.material.uniforms.t.value = T; folk.forEach(f => walk(f, T)); flags.forEach((m, i) => wave(m, i, T)); puffs.forEach(p => rise(p, T));
      fleet.forEach((b, i) => { b.position.y = -.78 + Math.sin(T * 1.2 + i * 2) * .07; b.rotation.z = Math.sin(T + i) * .03; });
    },
  };
}
