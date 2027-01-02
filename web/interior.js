// The tavern room: "one large room, a long wooden bar spans the far wall and many round tables fill the hardwood floor".
import * as THREE from 'three';
import { mirror, person, solid, times, TIMBER } from './kit.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- what is in the room ----------
const WOOD = '#6d4527', BEAM = '#56351f', PANEL = '#6d4124', STONE = '#8d8577', IRON = '#3b3634', FRAME = '#4b2f1e';
const FLOOR = ['#8b5a34', '#7e502d', '#96643b'], BOTTLES = ['#4d7b52', '#8d3a2b', '#c7883a', '#3f6d80', '#d8c79c'];
const mug = (x, y, z, c = '#b98046') => [['cyl', c, .13, .12, .3, x, y, z, 9], ['cyl', '#f6ead0', .12, .12, .05, x, y + .29, z, 9], ['box', c, .1, .16, .05, x + .16, y + .07, z]];
const stool = (x, z) => [['cyl', '#8a5a34', .34, .34, .1, x, .62, z, 12], [[.2, .2], [-.2, .2], [.2, -.2], [-.2, -.2]].map(([a, b]) => ['box', TIMBER, .08, .62, .08, x + a, 0, z + b])];
const table = (x, z) => [['cyl', '#a06a3c', 1.15, 1.15, .13, x, 1, z, 20], ['cyl', '#7a4c29', 1.18, 1.18, .06, x, .96, z, 20], ['cyl', TIMBER, .16, .22, 1, x, 0, z, 8], ['cyl', TIMBER, .6, .7, .12, x, 0, z, 8]];
const bottle = (i, y, x = -5 + i * .42, h = .34 + (i * 7 % 4) * .06, c = BOTTLES[(i * 3 + y * 10 | 0) % 5]) => [['cyl', c, .1, .11, h, x, y + .1, -6.1, 8], ['cyl', c, .04, .05, .16, x, y + .1 + h, -6.1, 6]];
const cask = (x) => [['cyl', '#8a5329', .5, .5, 1, x, .15, -6, 12, Math.PI / 2], ['cyl', IRON, .52, .52, .1, x, .95, -5.72, 12, Math.PI / 2]];
const lookout = z => [['box', FRAME, .2, 1.7, 1.5, 8.8, 1.7, z], ['glowBox', '#e9bd74', .24, 1.4, 1.2, 8.78, 2.55, z], ['box', FRAME, .3, 1.4, .08, 8.76, 1.85, z], ['box', FRAME, .3, .08, 1.2, 8.76, 2.5, z]];
const lantern = (x, z) => [['cyl', IRON, .02, .02, 2, x, 4.1, z, 4], ['cyl', IRON, .06, .3, .18, x, 4.05, z, 8], ['cyl', IRON, .24, .24, .06, x, 3.5, z, 8], ['glowCyl', '#ffd27a', .17, .45, x, 3.8, z]];

const shell = [
  times(26, i => times(3, j => ['box', FLOOR[(i * 7 + j * 5) % 3], .69, .1, 5.2, -8.75 + i * .7, -.1, -4 + j * 5.24 + (i % 2) * .5])),
  ['box', '#d8bd8c', 18, 5.4, .3, 0, 0, -6.6], mirror(s => ['box', '#cdb081', .3, 5.4, 13, s * 9, 0, 0]),
  times(7, i => ['box', BEAM, .3, 5.4, .3, -8.85 + i * 2.95, 0, -6.4]), ['box', BEAM, 18, .3, .35, 0, 5.2, -6.4], ['box', WOOD, 18, 1, .12, 0, 0, -6.42],
  mirror(s => [[-3, 0, 3, 6].map(z => ['box', BEAM, .3, 5.4, .3, s * 8.85, 0, z]), ['box', WOOD, .12, 1, 13, s * 8.82, 0, 0]]),
];
const bar = [
  ['box', PANEL, 11, 1.25, .8, -1.2, 0, -3.5], ['box', '#b27a45', 11.5, .14, 1.15, -1.2, 1.25, -3.45], times(9, i => ['box', '#835130', 1.02, .85, .08, -6 + i * 1.2, .2, -3.08]),
  times(5, i => stool(-5.6 + i * 2.1 + (i > 1 ? .55 : 0), -2.2)),
  [2.1, 3.15].map(y => [['box', PANEL, 8.2, .1, .5, -1.2, y, -6.1], times(19, i => bottle(i, y))]), times(4, i => cask(-3.6 + i * 1.5)),
  mug(-5.3, 1.39, -3.5), mug(1.9, 1.39, -3.6), mug(2.35, 1.39, -3.4),
];
const fireplace = [ // on the left wall
  [-.4, 2.4].map(z => ['box', STONE, 1.2, 2.5, .6, -8.3, 0, z]), ['box', '#7b7468', 1.35, .8, 3.5, -8.25, 2.3, 1], ['box', STONE, 1, 2.4, 2.4, -8.4, 3.1, 1], ['box', '#2a201c', .3, 2.3, 2.3, -8.75, 0, 1], ['box', '#6d675d', 1.6, .12, 3.4, -8, 0, 1],
  [[.6, .2], [1.3, -.25]].map(([z, r]) => ['cyl', FRAME, .14, .14, 1.4, -8.2, .1 + Math.abs(r) * .4, z, 7, Math.PI / 2, 0, r]),
];
const backDoor = [['box', FRAME, 1.9, 3.1, .2, 6.6, 0, -6.4], ['box', '#7a4a29', 1.55, 2.85, .3, 6.6, 0, -6.38], ['box', '#d9a441', .12, .12, .4, 7.1, 1.35, -6.35], [.5, 2].map(y => ['box', IRON, 1.55, .12, .34, 6.6, y, -6.38])];
const seating = [
  [[4, 1.3], [-4.8, 1.2], [-3.6, 4.6], [6.6, -2.2]].map(at => table(...at)),
  [[4, -.35], [5.65, 1.3], [4.3, 2.95], [2.35, 1.6], [-6.4, 1], [-3.2, 1.5], [-4.8, -.4], [-5.2, 4.6], [-2, 4.4], [7.9, -1.6], [5.3, -1.6]].map(at => stool(...at)),
  mug(4, 1.13, .65, '#b84a3c'), mug(4.65, 1.13, 1.35, '#4f7192'), mug(4.15, 1.13, 1.9, '#8a5a94'), ['cyl', '#caa56a', .3, .24, .14, 3.7, 1.13, 1.35, 12], ['ball', '#c98a42', .2, 3.7, 1.3, 1.35, .7], mug(-4.6, 1.13, 1.1),
];
const LANTERNS = [[-4, -.6], [3.6, .4], [0, -4.2]];
const ROOM = [shell, bar, fireplace, backDoor, [-1.6, 3.2].map(lookout), seating, LANTERNS.map(at => lantern(...at))];

const DISHES = [
  (x, z) => [['ball', '#b5652f', .19, x, 1.52, z, .75], ['cyl', '#f1e6cc', .04, .04, .3, x + .2, 1.5, z, 6, 0, 0, 1.2]], // meat on the bone
  (x, z) => ['box', '#e5bd50', .3, .17, .2, x, 1.45, z], // cheese
  (x, z) => [-.1, .1].map(d => ['ball', '#cf4636', .11, x + d, 1.54, z]), // apples
];
const FEAST = times(6, i => { const x = -3 + i * .62, z = -3.4 + (i % 2) * .3; return [['cyl', '#e4d6b8', .29, .22, .06, x, 1.39, z, 14], DISHES[i % 3](x, z)]; });

const LAMPS = [[-4, 3.5, -.6, 16], [3.6, 3.5, .4, 18], [0, 3.5, -4.4, 22]]; // x, y, z, brightness
const FLAMES = [[.6, .75, '#ff7a22'], [1.35, .65, '#ff8d2b'], [1, 1.1, '#ffb23c'], [.95, .6, '#ffe590']]; // z, height, color
const CAST = { // colors, then x, y, z, turn, size
  bartender: [['#e8dcc0', '#8d8577'], -1, 0, -4.6, 0, 1.5],
  harvey: [['#b84a3c', '#5a3820'], 4, .3, -.35, 0],
  third: [['#4f7192', '#2f241d'], 5.65, .3, 1.3, -Math.PI / 2],
  bill: [['#8a5a94', '#c08a3e'], 4.3, .3, 2.95, Math.PI],
};
const SHOTS = { // where the camera is, what it looks at, where you stand and which way you face
  room: { p: V(0, 8.6, 14.2), t: V(0, .6, -.6), h: [.6, 2.4], r: Math.PI },
  bar: { p: V(1.7, 4.3, 3.4), t: V(-1.2, 1.5, -3.8), h: [-1.2, -2.2], r: Math.PI },
  table: { p: V(.4, 4.9, 6.6), t: V(4, 1, 1.1), h: [2.35, 1.6], r: Math.PI / 2 },
};

// ---------- the scene ----------
function spotlight() {
  const key = new THREE.SpotLight('#ffd9a0', 260, 40, .85, .7); key.position.set(4, 12, 8); key.target.position.set(-.5, 0, -1);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0005; key.shadow.normalBias = .04; return key;
}
const lamp = (x, y, z, brightness, c = '#ffb45e') => { const l = new THREE.PointLight(c, brightness, 14); l.position.set(x, y, z); return l; };
const flame = ([z, h, color], i) => { const m = new THREE.Mesh(new THREE.ConeGeometry(.28, h, 7).translate(0, h / 2, 0), new THREE.MeshBasicMaterial({ color })); m.position.set(-8.2 + i * .06, .2, z); return m; };
const figure = (colors, x, y, z, turn, size = 1.3) => { const m = person(...colors); m.position.set(x, y, z); m.rotation.y = turn; m.scale.setScalar(size); m.userData.y = y; return m; };

export function buildInterior() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#1a100b');
  const camera = new THREE.PerspectiveCamera(40, 1, .1, 80);
  const room = solid(ROOM), feast = solid(FEAST), cup = solid(mug(-.75, 1.39, -3.15, '#a83232')); feast.visible = cup.visible = false;
  const key = spotlight(), hearth = lamp(-7.4, 1.2, 1, 34, '#ff7a30'), flames = FLAMES.map(flame);
  const cast = Object.fromEntries(Object.entries(CAST).map(([who, place]) => [who, figure(...place)])), hero = figure(['#2f6f9f', '#6b3f1f', '#c23b34'], 0, 0, 5, Math.PI);
  scene.add(room, feast, cup, new THREE.HemisphereLight('#ffe2b8', '#4b2c18', 1.15), key, key.target, ...LAMPS.map(l => lamp(...l)), hearth, ...flames, ...Object.values(cast), hero);

  let shot = SHOTS.room, speaker = null, until = 0, now = 0;
  const eye = { p: V(0, 0, 0), t: V(0, 0, 0) }, want = V(0, 0, 0); let zoom = 1;
  const aim = () => want.copy(shot.p).sub(shot.t).multiplyScalar(zoom).add(shot.t);

  return {
    scene, camera,
    enter() { shot = SHOTS.room; feast.visible = cup.visible = false; hero.position.set(.6, 0, 6); eye.p.copy(aim()); eye.t.copy(shot.t); },
    show(name) { if (name === 'meal') feast.visible = true; else if (name === 'drink') cup.visible = true; else shot = SHOTS[name]; },
    speak(who) { if (cast[who]) { speaker = cast[who]; until = now + 1.1; } },
    // keep the action clear of the dialogue panel: right side when wide, bottom when narrow
    resize(w, h, panelW, panelH) { const vw = w - panelW, vh = h - panelH; camera.aspect = w / h; camera.fov = 2 * Math.atan(Math.tan(20 * Math.PI / 180) * h / vh) * 180 / Math.PI; camera.setViewOffset(w, h, panelW / 2, panelH / 2, w, h); zoom = Math.max(1, 1.3 / (vw / vh)); camera.updateProjectionMatrix(); },
    tick(dt, T, still) {
      now += dt; const f = still ? 1 : 1 - Math.exp(-dt * 3.2);
      eye.p.lerp(aim(), f); eye.t.lerp(shot.t, f); camera.position.copy(eye.p); camera.lookAt(eye.t);
      const dx = shot.h[0] - hero.position.x, dz = shot.h[1] - hero.position.z, d = Math.hypot(dx, dz), s = still ? d : Math.min(d, dt * 5);
      const seated = shot === SHOTS.table && d < .3;
      if (d > .02) { hero.position.x += dx / d * s; hero.position.z += dz / d * s; hero.rotation.y = Math.atan2(dx, dz); hero.position.y = Math.abs(Math.sin(T * 11)) * .1; } else { hero.rotation.y = shot.r; hero.position.y = 0; }
      if (seated) hero.position.y = .3;
      Object.values(cast).forEach((m, i) => { m.position.y = m.userData.y + (m === speaker && now < until && !still ? Math.abs(Math.sin(now * 12)) * .12 : Math.sin(T * 1.6 + i) * .012); });
      cast.bartender.rotation.y = shot === SHOTS.bar ? 0 : Math.sin(T * .5) * .5;
      if (!still) { hearth.intensity = 32 + Math.sin(T * 13) * 4 + Math.sin(T * 7.3) * 4; flames.forEach((m, i) => m.scale.set(1, .85 + .25 * Math.sin(T * 9 + i * 2), 1)); }
    },
  };
}
