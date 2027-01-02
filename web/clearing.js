// A clearing in Hayward forest, where the monsters jump out.
import * as THREE from 'three';
import { flat, person, solid } from './kit.js';
import { buildLook } from './looks.js';

export function buildClearing({ pine, oak, tuft, bloom, rock }) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#5f8f86'); scene.fog = new THREE.Fog('#5f8f86', 17, 40);
  const camera = new THREE.PerspectiveCamera(36, 1, .1, 90), V = (x, y, z) => new THREE.Vector3(x, y, z);
  let seed = 5; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, rr = (a, b) => a + R() * (b - a);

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
    foe(m) { if (foe) foe.visible = false; foe = null; down.foe = 0; if (!m) return; foe = cache[m.name] ??= (() => { const w = new THREE.Group(), g = buildLook(m.look); w.add(g); g.rotation.y = Math.PI; w.userData.tall = new THREE.Box3().setFromObject(w).max.y; scene.add(w); return w; })(); foe.visible = true; tall = foe.userData.tall; arrive = now; },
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
