// A clearing in Hayward forest, and everything that can jump out of it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function buildClearing({ Kit, person, flat, capture, pine, oak, tuft, bloom, rock }) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#5f8f86'); scene.fog = new THREE.Fog('#5f8f86', 17, 40);
  const camera = new THREE.PerspectiveCamera(36, 1, .1, 90), V = (x, y, z) => new THREE.Vector3(x, y, z);
  let seed = 5; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, rr = (a, b) => a + R() * (b - a);
  const solid = draw => { const [s, g] = capture(() => draw(new Kit(0, 0, 0, 0))), group = new THREE.Group(); const m = new THREE.Mesh(mergeGeometries(s), flat()); m.castShadow = m.receiveShadow = true; group.add(m);
    if (g.length) group.add(new THREE.Mesh(mergeGeometries(g), new THREE.MeshBasicMaterial({ vertexColors: true }))); return group; };

  const G = new THREE.PlaneGeometry(70, 60, 140, 120).rotateX(-Math.PI / 2).translate(0, 0, -8), P = G.attributes.position, cols = new Float32Array(P.count * 3), c = new THREE.Color();
  const path = x => 1.1 + Math.sin(x * .28) * .8;
  const rise = (x, z) => Math.max(0, Math.hypot(x * .8, z) - 8) * .09 + (Math.sin(x * .7) + Math.cos(z * .8)) * .06;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), d = Math.abs(z - path(x)) + Math.sin(x * 2.3 + z) * .15; P.setY(i, rise(x, z) - .05);
    c.set('#5d8a3a').lerp(new THREE.Color('#79a846'), .5 + .5 * Math.sin(x * .8 + z * .6)); c.lerp(new THREE.Color('#b99560'), 1 - Math.min(1, Math.max(0, (d - 1) / .6))); cols.set([c.r, c.g, c.b], i * 3); }
  G.setAttribute('color', new THREE.BufferAttribute(cols, 3)); G.computeVertexNormals(); const ground = new THREE.Mesh(G, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); ground.receiveShadow = true; scene.add(ground);
  const scatter = (geo, n, pick, a, b) => { const list = []; for (let i = 0; i < n * 8 && list.length < n; i++) { const x = rr(-24, 24), z = rr(-26, 8); if (!pick(x, z)) continue; const s = rr(a, b); list.push(new THREE.Matrix4().compose(V(x, rise(x, z) - .08, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rr(0, 6.3), 0)), V(s, s * rr(.9, 1.2), s))); }
    const m = new THREE.InstancedMesh(geo, flat(), list.length); list.forEach((q, i) => { m.setMatrixAt(i, q); m.setColorAt(i, c.setScalar(rr(.82, 1.1))); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); };
  const taken = [], apart = (x, z, d) => !taken.some(([a, b]) => Math.hypot(a - x, b - z) < d) && !!taken.push([x, z]);
  const woods = (x, z) => (z < -4.6 || Math.abs(x) > 8.5) && z < 3 && Math.abs(z - path(x)) > 2 && apart(x, z, 1.9);
  scatter(pine, 80, woods, 1.3, 2.3); scatter(oak, 45, woods, 1.2, 1.9);
  const open = (x, z) => Math.abs(z - path(x)) > 1.4 && Math.abs(x) < 13 && z > -9; scatter(tuft, 420, open, .8, 1.6); scatter(bloom, 70, open, .8, 1.3); scatter(rock, 16, (x, z) => open(x, z) && Math.abs(x) > 4, .6, 1.3);
  scene.add(solid(k => k.cyl('#6f4a2c', .42, .5, 4.2, -5.4, -1.72, -3.1, 9, 0, .3, Math.PI / 2).cyl('#c9a06a', .43, .43, .1, -3.32, .33, -3.1, 9, 0, 0, Math.PI / 2).cyl('#6f4a2c', .6, .75, .8, 5.6, -.1, -3.4, 10).cyl('#c9a06a', .56, .56, .05, 5.6, .7, -3.4, 10)));

  scene.add(new THREE.HemisphereLight('#d8f0e0', '#4a5a2c', 1.35));
  const sun = new THREE.DirectionalLight('#ffe0a6', 3.6); sun.position.set(-9, 17, 9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 15, bottom: -15, near: 1, far: 50 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .04; scene.add(sun);
  const flash = new THREE.PointLight('#8fd0ff', 0, 14); flash.position.set(0, 3, 2); scene.add(flash);

  // ---------- monsters, all facing +x ----------
  const blob = (k, color, x, y, z, rx, ry, rz, tilt = 0) => k.put(new THREE.SphereGeometry(1, 10, 7).rotateZ(Math.PI / 2).scale(rx, ry, rz), color, x, y, z, 0, 0, tilt);
  const limb = (k, color, a, b, r0, r1 = r0) => { const p = V(...a), q = V(...b), d = q.clone().sub(p), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())); p.add(q).multiplyScalar(.5); k.put(new THREE.CylinderGeometry(r1, r0, d.length(), 7), color, p.x, p.y, p.z, e.x, e.y, e.z); };
  const beast = ({ c: body, belly = body, l = 1.6, h = .8, leg = .6, head = .5, snout = .4, ears = 'point', tail = 'thin', legs = '#3b2a20', extra }) => k => {
    const y = leg + h / 2, hx = l / 2 + head * .3, hy = leg + h * .95;
    blob(k, body, -l * .2, y, 0, l * .4, h * .54, h * .43); blob(k, body, l * .2, y + h * .05, 0, l * .38, h * .6, h * .47); blob(k, belly, 0, y - h * .14, 0, l * .5, h * .42, h * .4); limb(k, body, [l * .3, y, 0], [hx + .05, hy + head * .15, 0], h * .42, head * .42);
    blob(k, body, hx + .1, hy + head * .2, 0, head * .62, head * .5, head * .5); k.box(belly, snout, head * .42, head * .5, hx + head * .5 + snout / 2, hy - head * .12).box('#1f1714', .1, .1, head * .3, hx + head * .5 + snout + .08, hy + head * .12);
    for (const s of [-1, 1]) { k.box('#ffe27a', .06, .09, .09, hx + head * .5 + .1, hy + head * .32, s * head * .27).box('#1a1210', .07, .06, .04, hx + head * .5 + .11, hy + head * .33, s * head * .27);
      if (ears === 'point') k.cyl(body, 0, head * .2, head * .5, hx, hy + head * .6, s * head * .28, 4); if (ears === 'long') k.box(body, head * .22, head * 1.3, head * .16, hx - .06, hy + head * .55, s * head * .22, 0, 0, .25).box('#e8a9a0', .03, head, head * .09, hx + .02, hy + head * .65, s * head * .22, 0, 0, .25); if (ears === 'round') k.ball(body, head * .2, hx - .05, hy + head * .68, s * head * .32); if (ears === 'flop') k.box(legs, head * .2, head * .6, head * .12, hx - .05, hy + head * .1, s * head * .5);
      for (const x of [-1, 1]) { limb(k, body, [x * l * .3, y - h * .1, s * h * .25], [x * l * .37, leg * .55, s * h * .28], h * .24, h * .13); limb(k, legs, [x * l * .37, leg * .6, s * h * .28], [x * l * .36, .04, s * h * .28], h * .13, h * .1); k.box(legs, h * .3, .1, h * .22, x * l * .36 + h * .06, 0, s * h * .28); } }
    if (tail === 'bushy') { blob(k, body, -l / 2 - h * .4, y + .02, 0, h * .62, h * .26, h * .24, -.35); blob(k, belly, -l / 2 - h * .85, y + .2, 0, h * .28, h * .19, h * .18, -.35); } if (tail === 'thin') k.box(body, h * .8, .12, .12, -l / 2 - h * .3, y + .15, 0, 0, 0, -.5); if (tail === 'puff') k.ball('#f7efe2', h * .24, -l / 2 - .05, y + .1, 0);
    if (tail === 'curl') { blob(k, body, -l / 2 - .22, y + .25, 0, .3, .42, .2, .5); blob(k, body, -l / 2 - .38, y + .72, 0, .3, .5, .24); blob(k, belly, -l / 2 - .2, y + 1.12, 0, .32, .24, .2, -.5); }
    extra?.(k, { l, h, leg, hx, hy, head });
  };
  const folk = (tunic, hair, dress, s = 1.35) => () => { const m = person(tunic, hair); m.position.set(0, 0, 0); m.rotation.y = Math.PI / 2; m.scale.setScalar(s); const g = new THREE.Group(); g.add(m, solid(dress)); return g; };
  const suit = (hair, tie, item) => folk('#2f3a4d', hair, k => { k.box('#f4efe6', .06, .5, .24, .4, 1.05).box(tie, .08, .46, .1, .42, 1.02); item(k); });
  const M = {
    'Wolf': beast({ c: '#77808a', belly: '#aab1b5', l: 1.9, h: .85, leg: .75, head: .6, snout: .5, tail: 'bushy', legs: '#666e77' }),
    'Bear': beast({ c: '#6b4327', belly: '#8d6440', l: 2.5, h: 1.45, leg: .7, head: .95, snout: .45, ears: 'round', tail: 'none', legs: '#573520' }),
    'Red Squirrel': beast({ c: '#c4502a', belly: '#f0c79a', l: .85, h: .6, leg: .3, head: .5, snout: .18, tail: 'curl', legs: '#a33f20' }),
    'Red Rabbit': beast({ c: '#c25540', belly: '#eec3ac', l: .95, h: .65, leg: .3, head: .5, snout: .16, ears: 'long', tail: 'puff', legs: '#a34431' }),
    'Red Fox': beast({ c: '#d4662a', belly: '#f7e6cf', l: 1.5, h: .6, leg: .6, head: .5, snout: .45, tail: 'bushy', legs: '#3a2720' }),
    'Rabid Dog': beast({ c: '#9a7448', belly: '#c9a877', l: 1.7, h: .75, leg: .7, head: .58, snout: .42, ears: 'flop', legs: '#7e5c36', extra: (k, d) => { for (const z of [-.08, .06]) k.ball('#f5f8f5', .09, d.hx + d.head * .5 + .35, d.hy - .1, z); } }),
    'Wild Boar': beast({ c: '#5c4638', belly: '#79604e', l: 1.9, h: 1, leg: .5, head: .75, snout: .45, legs: '#3f2f26', extra: (k, d) => { for (const s of [-1, 1]) k.cyl('#f4ead2', 0, .07, .35, d.hx + d.head * .75, d.hy, s * .27, 6, 0, 0, -.3); for (let i = 0; i < 6; i++) k.cyl('#2f231d', 0, .1, .35, d.l / 2 - i * .28, d.leg + d.h - .05, 0, 4); } }),
    'Warplant': k => { k.cyl('#4d7f35', .16, .28, 2.1, 0, 0, 0, 8).ball('#a8324f', .62, .15, 2.4, 0, .85).cyl('#f2c14b', .34, .2, .3, .58, 2.25, 0, 9, 0, 0, -1.3).ball('#3a1220', .22, .74, 2.38, 0); for (let i = 0; i < 8; i++) { const a = i * .785; k.cyl('#d2506d', 0, .2, .75, .1 + Math.cos(a) * .12, 2.05 + Math.sin(a) * .62, Math.cos(a) * .62, 4, a, 0, 0); } for (let i = 0; i < 7; i++) { const a = i * .9; k.box(i % 2 ? '#5f9a3f' : '#4d8436', 1.35, .08, .36, Math.cos(a) * .7, .35 + (i % 3) * .3, Math.sin(a) * .7, 0, -a, .45); } for (let i = 0; i < 5; i++) k.cyl('#6b4a2c', .05, .1, .9, Math.cos(i * 1.26) * .4, -.35, Math.sin(i * 1.26) * .4, 5, Math.sin(i * 1.26) * 1.3, 0, -Math.cos(i * 1.26) * 1.3); },
    'Dread Spider': k => { k.ball('#3a2f42', .85, -.7, 1.15, 0, .85).ball('#4d3f57', .5, .4, 1, 0, .85).box('#c23b34', .5, .08, .22, -.7, 1.84); for (const z of [-.22, -.08, .08, .22]) k.put(new THREE.IcosahedronGeometry(.07, 1), '#ff5a3c', .86, 1.12 + Math.abs(z) * .4, z, 0, 0, 0, k.glowList); for (const s of [-1, 1]) { k.cyl('#e8dcc0', .02, .07, .3, .85, .62, s * .12, 5); for (let i = 0; i < 4; i++) { const a = [.95, .35, -.3, -.95][i], x0 = .4 - i * .16, knee = [x0 + a * .85, 1.95, s * (1.05 - Math.abs(a) * .25)], foot = [x0 + a * 1.75, 0, s * (1.75 - Math.abs(a) * .5)]; limb(k, '#3a2f42', [x0, 1.05, s * .3], knee, .11, .09); limb(k, '#2c2433', knee, foot, .09, .03); } } },
    'Barney': k => { const c = '#8a4fa8', b = '#7fbf5a'; k.ball(c, .85, 0, 1.25, 0, 1.15).ball(b, .66, .28, 1.2, 0, 1.15).ball(c, .56, .15, 2.55, 0, .9).box(c, .62, .34, .62, .62, 2.2).box('#f8f4ea', .5, .08, .56, .68, 2.26); for (const s of [-1, 1]) k.box(c, .42, .8, .42, .05, 0, s * .4).box('#f2d254', .2, .14, .4, .34, 0, s * .4).box(c, .7, .2, .2, .75, 1.55, s * .62, 0, 0, .35).ball('#fff', .11, .58, 2.75, s * .2).ball('#1f1714', .06, .68, 2.76, s * .2); k.cyl(c, 0, .5, 1.6, -1.1, .15, 0, 8, 0, 0, 1.9); },
    'Savage': folk('#a0623a', '#20150f', k => { k.box('#7f4a28', .62, .3, .85, 0, .55).box('#c23b34', .5, .1, .62, 0, 1.95).cyl('#e2ab3e', 0, .09, .5, 0, 2.1, 0, 4).box('#cfd4d6', .09, 1, .13, .75, 1.2, .5, 0, 0, -.5).box('#6b4527', .3, .08, .2, .5, 1.18, .5); }),
    'Dwarf': folk('#4f6b3c', '#8a3f1d', k => { k.ball('#b5582a', .26, .26, 1.0, 0, 1.5).cyl('#8d8f93', .06, .34, .34, 0, 1.42, 0, 8).box('#cfd4d6', .07, .45, .1, .6, .75, .4, 0, 0, -.8); }, 1),
    'Bill Clinton': suit('#b9b4ab', '#b8343a', k => k.box('#6b4527', .12, .5, .1, .6, .9, .45).box('#6b4527', .1, .3, .08, .6, 1.35, .32, .5).box('#6b4527', .1, .3, .08, .6, 1.35, .58, -.5)),
    'George Bush': suit('#8d8a86', '#3a66a8', k => k.cyl('#a8804a', .03, .05, 2.7, 1, 1, .45, 5, 0, 0, -.8)),
    'IRS Agent': suit('#2f241d', '#3a3a3a', k => k.box('#8a5a34', .08, .65, .5, .68, .95, .2).box('#fbf7ea', .04, .56, .42, .74, .98, .2)),
  };
  const heights = { Bear: 3, 'Wild Boar': 2.2, Warplant: 3.6, Barney: 3.6, 'Dread Spider': 2.5, 'Red Squirrel': 2.3, 'Red Rabbit': 2.1 };
  const cache = {}; let foe = null, tall = 2.7;

  const hero = person('#2f6f9f', '#6b3f1f', '#c23b34'), HX = -2.1, FX = 2.1; hero.scale.setScalar(1.35); scene.add(hero);
  const dagger = solid(k => k.box('#dfe5e8', .08, .75, .12, .72, 1.05, .42, 0, 0, -.9).box('#6b4527', .24, .08, .22, .5, 1, .42)); const you = new THREE.Group(); you.add(hero, dagger); scene.add(you); hero.rotation.y = Math.PI / 2;
  const spear = solid(k => k.cyl('#a83232', .045, .045, 2.2, 0, -1.1, 0, 6, 0, 0, Math.PI / 2).cyl('#cfd4d6', 0, .12, .4, -1.2, -.2, 0, 5, 0, 0, Math.PI / 2)); spear.visible = false; scene.add(spear);

  let now = 0, move = null, down = { you: 0, foe: 0 }, zoom = 1, arrive = 0, shake = 0;
  const eye = V(0, 0, 0), look = V(0, 1, 0), wide = { p: V(-1.5, 5.4, 13.5), t: V(-.4, 1.2, -.6) }, near = { p: V(-1.1, 3.7, 12), t: V(-.1, 1.5, 0) }, want = V(0, 0, 0);
  const shot = () => foe ? near : wide, aim = () => want.copy(shot().p).sub(shot().t).multiplyScalar(zoom).add(shot().t), v = V(0, 0, 0);
  return {
    scene, camera,
    enter() { down.you = down.foe = 0; eye.copy(aim()); look.copy(shot().t); you.position.set(HX - 5, 0, path(HX - 5) - .6); },
    show() {},
    foe(m) { if (foe) foe.visible = false; foe = null; down.foe = 0; if (!m) return; const make = M[m.name]; foe = cache[m.name] ??= (() => { const g = make.length ? solid(make) : make(); const w = new THREE.Group(); w.add(g); g.rotation.y = Math.PI; scene.add(w); return w; })(); foe.visible = true; tall = heights[m.name] ?? 2.7; arrive = now; },
    strike(by, hit, how) { move = { by, hit, how, t: now }; if (hit && by === 'foe') shake = now; },
    fallen(who) { down[who] = now || .001; },
    spot(who, w, h) { const g = who === 'foe' ? foe : you; if (!g) return [w / 2, h / 2]; v.set(who === 'foe' ? FX + .25 : g.position.x, (who === 'foe' ? tall : 2.9), g.position.z).project(camera); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; },
    resize(w, h, pw, ph, pt = 0) { const vw = w - pw, vh = h - ph - pt; camera.aspect = w / h; camera.fov = 2 * Math.atan(Math.tan(18 * Math.PI / 180) * h / vh) * 180 / Math.PI; camera.setViewOffset(w, h, pw / 2, (ph - pt) / 2, w, h); zoom = Math.max(1, 1.2 / (vw / vh)); camera.updateProjectionMatrix(); },
    tick(dt, T, still) {
      now += dt; const f = still ? 1 : 1 - Math.exp(-dt * 3); eye.lerp(aim(), f); look.lerp(shot().t, f); camera.position.copy(eye);
      const q = now - shake; if (!still && shake && q < .3) camera.position.x += Math.sin(q * 70) * .07 * (1 - q / .3); camera.lookAt(look);
      const home = { you: HX, foe: FX }, z = path(0) - .6, d = home.you - you.position.x;
      const walking = Math.abs(d) > .03 && !move; if (walking) you.position.x += still ? d : Math.sign(d) * Math.min(Math.abs(d), dt * 6); you.position.y = walking && !still ? Math.abs(Math.sin(T * 11)) * .12 : 0; you.position.z = z;
      if (foe) { const a = still ? 1 : Math.min(1, (now - arrive) / .45); foe.position.set(FX + (1 - a) * 5, Math.sin(a * Math.PI) * .7 + (still ? 0 : Math.abs(Math.sin(T * 2.4)) * .05), z); }
      const pose = { you: 0, foe: 0 }; flash.intensity = 0; spear.visible = false;
      if (move) {
        const t = (now - move.t) / .6; if (t >= 1) { move = null; you.position.x = HX; }
        else if (!still) { const go = Math.sin(Math.min(1, t * 1.1) * Math.PI), s = move.by === 'you' ? 1 : -1, me = move.by === 'you' ? you : foe, it = move.by === 'you' ? foe : you, other = move.by === 'you' ? 'foe' : 'you';
          if (move.how === 'magic') flash.intensity = go * 120;
          else if (move.how === 'shot') { spear.visible = t < .55; spear.rotation.z = s > 0 ? Math.PI : 0; spear.position.set(-s * 2 + s * t * 7.5, 1.7 + (move.hit ? 0 : t * 3), z); }
          else me.position.x = home[move.by] + s * go * 2.1;
          if (it && t > .4) { const k = Math.sin((t - .4) / .6 * Math.PI); if (move.hit) { it.position.x = home[other] + s * k * .55; pose[other] = k * .25; } else if (move.how !== 'magic') it.position.z = z - k * .7; } }
      }
      for (const who of ['you', 'foe']) { const g = who === 'you' ? you : foe; if (!g) continue; const fall = down[who] ? (still ? 1 : Math.min(1, (now - down[who]) / .5)) : 0, s = who === 'you' ? 1 : -1; g.rotation.set(fall * -1.45, 0, pose[who] * s); g.position.y += fall * .3; }
    },
  };
}
