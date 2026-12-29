// The tavern room: "one large room, a long wooden bar spans the far wall and many round tables fill the hardwood floor".
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function buildInterior({ Kit, person, flat, capture }) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#1a100b');
  const camera = new THREE.PerspectiveCamera(40, 1, .1, 80);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const mesh = draw => { const [solid, glow] = capture(() => draw(new Kit(0, 0, 0, 0))); const g = new THREE.Group();
    if (solid.length) { const m = new THREE.Mesh(mergeGeometries(solid), flat()); m.castShadow = m.receiveShadow = true; g.add(m); }
    if (glow.length) g.add(new THREE.Mesh(mergeGeometries(glow), new THREE.MeshBasicMaterial({ vertexColors: true })));
    scene.add(g); return g; };
  const mug = (k, x, y, z, c = '#b98046') => k.cyl(c, .13, .12, .3, x, y, z, 9).cyl('#f6ead0', .12, .12, .05, x, y + .29, z, 9).box(c, .1, .16, .05, x + .16, y + .07, z);
  const stool = (k, x, z) => { k.cyl('#8a5a34', .34, .34, .1, x, .62, z, 12); for (const [a, b] of [[.2, .2], [-.2, .2], [.2, -.2], [-.2, -.2]]) k.box('#5b3a22', .08, .62, .08, x + a, 0, z + b); };
  const table = (k, x, z) => { k.cyl('#a06a3c', 1.15, 1.15, .13, x, 1, z, 20).cyl('#7a4c29', 1.18, 1.18, .06, x, .96, z, 20).cyl('#5b3a22', .16, .22, 1, x, 0, z, 8).cyl('#5b3a22', .6, .7, .12, x, 0, z, 8); };
  const FARMERS = V(4, 0, 1.3);

  mesh(k => {
    for (let i = 0; i < 26; i++) for (let j = 0; j < 3; j++) k.box(['#8b5a34', '#7e502d', '#96643b'][(i * 7 + j * 5) % 3], .69, .1, 5.2, -8.75 + i * .7, -.1, -4 + j * 5.24 + (i % 2) * .5);
    k.box('#d8bd8c', 18, 5.4, .3, 0, 0, -6.6); for (const s of [-1, 1]) k.box('#cdb081', .3, 5.4, 13, s * 9, 0, 0);
    for (let i = 0; i <= 6; i++) k.box('#56351f', .3, 5.4, .3, -8.85 + i * 2.95, 0, -6.4); k.box('#56351f', 18, .3, .35, 0, 5.2, -6.4).box('#6d4527', 18, 1, .12, 0, 0, -6.42);
    for (const s of [-1, 1]) { for (const z of [-3, 0, 3, 6]) k.box('#56351f', .3, 5.4, .3, s * 8.85, 0, z); k.box('#6d4527', .12, 1, 13, s * 8.82, 0, 0); }
    // bar
    k.box('#6d4124', 11, 1.25, .8, -1.2, 0, -3.5).box('#b27a45', 11.5, .14, 1.15, -1.2, 1.25, -3.45); for (let i = 0; i < 9; i++) k.box('#835130', 1.02, .85, .08, -6 + i * 1.2, .2, -3.08);
    for (let i = 0; i < 5; i++) stool(k, -5.6 + i * 2.1 + (i > 1 ? .55 : 0), -2.2);
    // shelves, bottles and casks
    for (const y of [2.1, 3.15]) { k.box('#6d4124', 8.2, .1, .5, -1.2, y, -6.1); for (let i = 0; i < 19; i++) { const x = -5 + i * .42, h = .34 + (i * 7 % 4) * .06, c = ['#4d7b52', '#8d3a2b', '#c7883a', '#3f6d80', '#d8c79c'][(i * 3 + y * 10 | 0) % 5]; k.cyl(c, .1, .11, h, x, y + .1, -6.1, 8).cyl(c, .04, .05, .16, x, y + .1 + h, -6.1, 6); } }
    for (let i = 0; i < 4; i++) k.cyl('#8a5329', .5, .5, 1, -3.6 + i * 1.5, .15, -6, 12, Math.PI / 2).cyl('#3b3634', .52, .52, .1, -3.6 + i * 1.5, .95, -5.72, 12, Math.PI / 2);
    mug(k, -5.3, 1.39, -3.5); mug(k, 1.9, 1.39, -3.6); mug(k, 2.35, 1.39, -3.4);
    // hearth on the left wall
    k.box('#8d8577', 1.2, 2.5, .6, -8.3, 0, -.4).box('#8d8577', 1.2, 2.5, .6, -8.3, 0, 2.4).box('#7b7468', 1.35, .8, 3.5, -8.25, 2.3, 1).box('#8d8577', 1, 2.4, 2.4, -8.4, 3.1, 1).box('#2a201c', .3, 2.3, 2.3, -8.75, 0, 1).box('#6d675d', 1.6, .12, 3.4, -8, 0, 1);
    for (const [z, r] of [[.6, .2], [1.3, -.25]]) k.cyl('#4b2f1e', .14, .14, 1.4, -8.2, .1 + Math.abs(r) * .4, z, 7, Math.PI / 2, 0, r);
    // back door to the forest, windows
    k.box('#4b2f1e', 1.9, 3.1, .2, 6.6, 0, -6.4).box('#7a4a29', 1.55, 2.85, .3, 6.6, 0, -6.38).box('#d9a441', .12, .12, .4, 7.1, 1.35, -6.35); for (const y of [.5, 2]) k.box('#3b3634', 1.55, .12, .34, 6.6, y, -6.38);
    for (const z of [-1.6, 3.2]) { k.box('#4b2f1e', .2, 1.7, 1.5, 8.8, 1.7, z); k.put(new THREE.BoxGeometry(.24, 1.4, 1.2), '#e9bd74', 8.78, 2.55, z, 0, 0, 0, k.glowList); k.box('#4b2f1e', .3, 1.4, .08, 8.76, 1.85, z).box('#4b2f1e', .3, .08, 1.2, 8.76, 2.5, z); }
    // tables
    for (const [x, z] of [[4, 1.3], [-4.8, 1.2], [-3.6, 4.6], [6.6, -2.2]]) table(k, x, z);
    for (const [x, z] of [[4, -.35], [5.65, 1.3], [4.3, 2.95], [2.35, 1.6], [-6.4, 1], [-3.2, 1.5], [-4.8, -.4], [-5.2, 4.6], [-2, 4.4], [7.9, -1.6], [5.3, -1.6]]) stool(k, x, z);
    mug(k, 4, 1.13, .65, '#b84a3c'); mug(k, 4.65, 1.13, 1.35, '#4f7192'); mug(k, 4.15, 1.13, 1.9, '#8a5a94'); k.cyl('#caa56a', .3, .24, .14, 3.7, 1.13, 1.35, 12).ball('#c98a42', .2, 3.7, 1.3, 1.35, .7);
    mug(k, -4.6, 1.13, 1.1);
    // hanging lanterns
    for (const [x, z] of [[-4, -.6], [3.6, .4], [0, -4.2]]) { k.cyl('#3b3634', .02, .02, 2, x, 4.1, z, 4).cyl('#3b3634', .06, .3, .18, x, 4.05, z, 8).cyl('#3b3634', .24, .24, .06, x, 3.5, z, 8); k.put(new THREE.CylinderGeometry(.17, .17, .45, 8), '#ffd27a', x, 3.8, z, 0, 0, 0, k.glowList); }
  });
  const feast = mesh(k => { for (let i = 0; i < 6; i++) { const x = -3 + i * .62, z = -3.4 + (i % 2) * .3; k.cyl('#e4d6b8', .29, .22, .06, x, 1.39, z, 14); if (i % 3 === 0) k.ball('#b5652f', .19, x, 1.52, z, .75).cyl('#f1e6cc', .04, .04, .3, x + .2, 1.5, z, 6, 0, 0, 1.2); else if (i % 3 === 1) k.box('#e5bd50', .3, .17, .2, x, 1.45, z); else for (const d of [-.1, .1]) k.ball('#cf4636', .11, x + d, 1.54, z); } });
  const cup = mesh(k => mug(k, -.75, 1.39, -3.15, '#a83232')); feast.visible = cup.visible = false;

  scene.add(new THREE.HemisphereLight('#ffe2b8', '#4b2c18', 1.15));
  const key = new THREE.SpotLight('#ffd9a0', 260, 40, .85, .7); key.position.set(4, 12, 8); key.target.position.set(-.5, 0, -1); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0005; key.shadow.normalBias = .04; scene.add(key, key.target);
  const lamp = (x, y, z, i, c = '#ffb45e') => { const l = new THREE.PointLight(c, i, 14); l.position.set(x, y, z); scene.add(l); return l; };
  lamp(-4, 3.5, -.6, 16); lamp(3.6, 3.5, .4, 18); lamp(0, 3.5, -4.4, 22); const hearth = lamp(-7.4, 1.2, 1, 34, '#ff7a30');
  const flames = [[.6, .75, '#ff7a22'], [1.35, .65, '#ff8d2b'], [1, 1.1, '#ffb23c'], [.95, .6, '#ffe590']].map(([z, h, c], i) => { const m = new THREE.Mesh(new THREE.ConeGeometry(.28, h, 7).translate(0, h / 2, 0), new THREE.MeshBasicMaterial({ color: c })); m.position.set(-8.2 + i * .06, .2, z); scene.add(m); return m; });

  const put = (m, x, y, z, r, s = 1.3) => { m.position.set(x, y, z); m.rotation.y = r; m.scale.setScalar(s); m.userData.y = y; scene.add(m); return m; };
  const cast = {
    bartender: put(person('#e8dcc0', '#8d8577'), -1, 0, -4.6, 0, 1.5),
    harvey: put(person('#b84a3c', '#5a3820'), 4, .3, -.35, 0),
    third: put(person('#4f7192', '#2f241d'), 5.65, .3, 1.3, -Math.PI / 2),
    bill: put(person('#8a5a94', '#c08a3e'), 4.3, .3, 2.95, Math.PI),
  };
  const hero = put(person('#2f6f9f', '#6b3f1f', '#c23b34'), 0, 0, 5, Math.PI);
  const shots = {
    room: { p: V(0, 8.6, 14.2), t: V(0, .6, -.6), h: [.6, 2.4], r: Math.PI },
    bar: { p: V(1.7, 4.3, 3.4), t: V(-1.2, 1.5, -3.8), h: [-1.2, -2.2], r: Math.PI },
    table: { p: V(.4, 4.9, 6.6), t: V(4, 1, 1.1), h: [2.35, 1.6], r: Math.PI / 2 },
  };
  let shot = shots.room, speaker = null, until = 0, now = 0;
  const eye = { p: V(0, 0, 0), t: V(0, 0, 0) }, want = V(0, 0, 0); let zoom = 1;
  const aim = () => want.copy(shot.p).sub(shot.t).multiplyScalar(zoom).add(shot.t);

  return {
    scene, camera,
    enter() { shot = shots.room; feast.visible = cup.visible = false; hero.position.set(.6, 0, 6); eye.p.copy(aim()); eye.t.copy(shot.t); },
    show(name) { if (name === 'meal') feast.visible = true; else if (name === 'drink') cup.visible = true; else shot = shots[name]; },
    speak(who) { if (cast[who]) { speaker = cast[who]; until = now + 1.1; } },
    // keep the action clear of the dialogue panel: right side when wide, bottom when narrow
    resize(w, h, panelW, panelH) { const vw = w - panelW, vh = h - panelH; camera.aspect = w / h; camera.fov = 2 * Math.atan(Math.tan(20 * Math.PI / 180) * h / vh) * 180 / Math.PI; camera.setViewOffset(w, h, panelW / 2, panelH / 2, w, h); zoom = Math.max(1, 1.3 / (vw / vh)); camera.updateProjectionMatrix(); },
    tick(dt, T, still) {
      now += dt; const f = still ? 1 : 1 - Math.exp(-dt * 3.2);
      eye.p.lerp(aim(), f); eye.t.lerp(shot.t, f); camera.position.copy(eye.p); camera.lookAt(eye.t);
      const dx = shot.h[0] - hero.position.x, dz = shot.h[1] - hero.position.z, d = Math.hypot(dx, dz), s = still ? d : Math.min(d, dt * 5);
      const seated = shot === shots.table && d < .3;
      if (d > .02) { hero.position.x += dx / d * s; hero.position.z += dz / d * s; hero.rotation.y = Math.atan2(dx, dz); hero.position.y = Math.abs(Math.sin(T * 11)) * .1; } else { hero.rotation.y = shot.r; hero.position.y = 0; }
      if (seated) hero.position.y = .3;
      for (const [i, m] of Object.values(cast).entries()) { m.position.y = m.userData.y + (m === speaker && now < until && !still ? Math.abs(Math.sin(now * 12)) * .12 : Math.sin(T * 1.6 + i) * .012); }
      cast.bartender.rotation.y = shot === shots.bar ? 0 : Math.sin(T * .5) * .5;
      if (!still) { hearth.intensity = 32 + Math.sin(T * 13) * 4 + Math.sin(T * 7.3) * 4; flames.forEach((m, i) => m.scale.set(1, .85 + .25 * Math.sin(T * 9 + i * 2), 1)); }
    },
  };
}
