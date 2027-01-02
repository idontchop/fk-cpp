// The model builder every scene shares: colored boxes, cylinders and balls merged into one mesh.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

let seed = 11; export const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const rr = (a, b) => a + R() * (b - a);

// ---------- static geometry batching: one mesh per material ----------
export let batch = [], glow = [];
export function capture(draw) { const keep = [batch, glow], mine = [[], []]; [batch, glow] = mine; draw(); [batch, glow] = keep; return mine; }
export const col = new THREE.Color();
export function add(g, color, m, list = batch) {
  g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.applyMatrix4(m); 
  col.set(color); const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 3) { const k = .94 + R() * .1; for (let j = 0; j < 3; j++) a.set([col.r * k, col.g * k, col.b * k], (i + j) * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.computeVertexNormals(); list.push(g);
}
export class Kit { // local-space builder
  get glowList() { return glow; }
  constructor(x = 0, z = 0, ry = 0, y = 0) { this.m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z); }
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
}

export const flat = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .9, ...o });
export function sprite(parts) { const l = []; for (const [g, c, x, y, z] of parts) add(g, c, new THREE.Matrix4().makeTranslation(x, y, z), l); return mergeGeometries(l); }
export const cone = (r, h) => new THREE.ConeGeometry(r, h, 8), ico = r => new THREE.IcosahedronGeometry(r, 1), cy = (a, b, h) => new THREE.CylinderGeometry(a, b, h, 6);

export function person(tunic, hair = '#5a3820', cape) { const p = [[cy(.22, .36, .8), tunic, 0, .72, 0], [ico(.24), '#efbf94', 0, 1.35, 0], [new THREE.SphereGeometry(.27, 8, 5, 0, 6.3, 0, 1.5), hair, 0, 1.4, 0], [cy(.08, .08, .4), '#4a3526', .13, .2, 0], [cy(.08, .08, .4), '#4a3526', -.13, .2, 0], [new THREE.BoxGeometry(.14, .55, .16), tunic, .34, .8, 0], [new THREE.BoxGeometry(.14, .55, .16), tunic, -.34, .8, 0]];
  if (cape) p.push([new THREE.BoxGeometry(.6, .85, .08), cape, 0, .75, -.3], [new THREE.BoxGeometry(.07, 1.1, .05), '#dfe5e8', .2, 1, -.4]);
  const m = new THREE.Mesh(sprite(p), flat()); m.castShadow = true; return m; }

// Draws with a Kit at the origin and returns the result as one group.
export function solid(draw) {
  const [parts, lights] = capture(() => draw(new Kit())), group = new THREE.Group();
  if (parts.length) { const m = new THREE.Mesh(mergeGeometries(parts), flat()); m.castShadow = m.receiveShadow = true; group.add(m); }
  if (lights.length) group.add(new THREE.Mesh(mergeGeometries(lights), new THREE.MeshBasicMaterial({ vertexColors: true })));
  return group;
}

// ---------- rounded parts for creatures ----------
export const blob = (k, color, x, y, z, rx, ry, rz, tilt = 0) => k.put(new THREE.SphereGeometry(1, 10, 7).rotateZ(Math.PI / 2).scale(rx, ry, rz), color, x, y, z, 0, 0, tilt);
export const limb = (k, color, a, b, r0, r1 = r0) => { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), d = q.clone().sub(p), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); p.add(q).multiplyScalar(.5); k.put(new THREE.CylinderGeometry(r1, r0, d.length(), 7), color, p.x, p.y, p.z, e.x, e.y, e.z); };
