// The model builder every scene shares: colored boxes, cylinders and balls merged into one mesh.
// A model is a list of parts. A part is a Kit method's name and its arguments, such as ['box', '#8a5329', 1, 2, 1].
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

let seed = 11; export const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const rr = (a, b) => a + R() * (b - a);

// ---------- lists ----------
export const times = (n, make) => Array.from({ length: n }, (_, i) => make(i));
export const mirror = make => [-1, 1].map(make); // the same part on both sides
export function upTo(n, tries, make) { // the first n results that aren't empty
  const found = []; for (let i = 0; i < tries && found.length < n; i++) { const one = make(i); if (one) found.push(one); } return found;
}

// ---------- parts ----------
const col = new THREE.Color();
export function add(g, color, m, list) { // every triangle gets its own slight shade
  g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.applyMatrix4(m);
  const n = g.attributes.position.count, rgb = col.set(color).toArray(), shades = times(n / 3, () => .94 + R() * .1);
  g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => rgb[i % 3] * shades[Math.floor(i / 9)]), 3));
  g.computeVertexNormals(); list.push(g);
}
// Lists may be nested, and empty entries are skipped, so a part can depend on a condition.
export function draw(kit, part) {
  if (!part) return;
  if (typeof part[0] === 'string') kit[part[0]](...part.slice(1)); else part.forEach(p => draw(kit, p));
}
export const TIMBER = '#5b3a22';
export class Kit { // local-space builder
  constructor([x = 0, z = 0, ry = 0, y = 0] = [], out = { parts: [], lights: [] }) { this.m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z); this.out = out; }
  put(g, c, x, y, z, rx = 0, ry = 0, rz = 0, list = this.out.parts) {
    const l = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z);
    add(g, c, l.premultiply(this.m), list);
  }
  box(c, w, h, d, x = 0, y = 0, z = 0, rx, ry, rz) { this.put(new THREE.BoxGeometry(w, h, d), c, x, y + h / 2, z, rx, ry, rz); }
  cyl(c, r1, r2, h, x, y, z, n = 8, rx, ry, rz) { this.put(new THREE.CylinderGeometry(r1, r2, h, n), c, x, y + h / 2, z, rx, ry, rz); }
  ball(c, r, x, y, z, sy = 1) { this.put(new THREE.IcosahedronGeometry(r, 1).scale(1, sy, 1), c, x, y, z); }
  // rounded parts for creatures
  blob(c, x, y, z, rx, ry, rz, tilt = 0) { this.put(new THREE.SphereGeometry(1, 10, 7).rotateZ(Math.PI / 2).scale(rx, ry, rz), c, x, y, z, 0, 0, tilt); }
  limb(c, a, b, r0, r1 = r0) {
    const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), d = q.clone().sub(p), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
    p.add(q).multiplyScalar(.5); this.put(new THREE.CylinderGeometry(r1, r0, d.length(), 7), c, p.x, p.y, p.z, e.x, e.y, e.z);
  }
  // parts that shine, placed by their center
  glow(g, c, x, y, z, ry = 0) { this.put(g, c, x, y, z, 0, ry, 0, this.out.lights); }
  glowBox(c, w, h, d, x, y, z) { this.glow(new THREE.BoxGeometry(w, h, d), c, x, y, z); }
  glowCyl(c, r, h, x, y, z) { this.glow(new THREE.CylinderGeometry(r, r, h, 8), c, x, y, z); }
  glowBall(c, r, x, y, z) { this.glow(new THREE.IcosahedronGeometry(r, 1), c, x, y, z); }
  // parts made of parts
  lit(w, h, x, y, z, ry = 0, c = '#f2a030') { this.box('#4b2f1e', w + .16, h + .16, .1, x, y - .08, z, 0, ry); this.glow(new THREE.BoxGeometry(w, h, .16), c, x, y + h / 2, z, ry); }
  roof(c, w, h, d, y, x = 0, z = 0, gable = '#e9d6ab') { // ridge along x; layered courses
    const a = Math.atan2(h, d / 2), L = Math.hypot(h, d / 2) + .35, N = 6, tone = k => new THREE.Color(c).multiplyScalar(k);
    const s = new THREE.Shape([new THREE.Vector2(-d / 2 + .3, 0), new THREE.Vector2(d / 2 - .3, 0), new THREE.Vector2(0, h - .2)]);
    this.put(new THREE.ExtrudeGeometry(s, { depth: w - .7, bevelEnabled: false }).translate(0, 0, -(w - .7) / 2), gable, x, y, z, 0, Math.PI / 2);
    const course = (side, i, t = (i + .5) / N * L) => ['box', tone(i % 2 ? .93 : 1.04), w, .2, L / N + .16, x, y + h - Math.sin(a) * t - .02, z + side * Math.cos(a) * t, side * (a - .09)];
    draw(this, [[1, -1].map(side => times(N, i => course(side, i))), ['box', tone(.72), w + .1, .22, .34, x, y + h, z]]);
  }
  frame(w, h, d, y, wall, x = 0, z = 0) { // timber-framed storey
    const f = .14, n = Math.max(2, Math.round(w / 1.7));
    draw(this, [['box', wall, w, h, d, x, y, z], [1, -1].map(s => [
      [0, h - .2].map(up => [['box', TIMBER, w + f, .2, f, x, y + up, z + s * d / 2], ['box', TIMBER, f, .2, d + f, x + s * w / 2, y + up, z]]),
      times(n + 1, i => ['box', TIMBER, .17, h, f, x - w / 2 + w * i / n, y, z + s * d / 2]),
      [-d / 2, 0, d / 2].map(across => ['box', TIMBER, f, h, .17, x + s * w / 2, y, z + across]),
    ])]);
  }
  door(x, z, w = 1, h = 1.7, c = '#6e4023') { draw(this, [['box', '#3f2817', w + .3, h + .15, .16, x, 0, z], ['box', c, w, h, .24, x, 0, z], ['box', '#d9a441', .1, .1, .3, x + w * .3, h * .5, z]]); }
  sign(x, y, z, c) { draw(this, [['box', '#4b2f1e', .1, .1, 1, x, y + .85, z + .5], ['box', c, .1, .75, .75, x, y, z + .55]]); }
}

// ---------- meshes ----------
export const flat = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .9, ...o });
export const shiny = geometry => new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true }));
export const shaded = (geometry, material = flat()) => { const m = new THREE.Mesh(geometry, material); m.castShadow = m.receiveShadow = true; return m; };
// Draws the parts around the origin and returns them as one group.
export function solid(parts) {
  const kit = new Kit(), group = new THREE.Group(); draw(kit, parts);
  if (kit.out.parts.length) group.add(shaded(mergeGeometries(kit.out.parts)));
  if (kit.out.lights.length) group.add(shiny(mergeGeometries(kit.out.lights)));
  return group;
}
export function sprite(parts) { const l = []; for (const [g, c, x, y, z] of parts) add(g, c, new THREE.Matrix4().makeTranslation(x, y, z), l); return mergeGeometries(l); }
export const cone = (r, h) => new THREE.ConeGeometry(r, h, 8), ico = r => new THREE.IcosahedronGeometry(r, 1), cy = (a, b, h) => new THREE.CylinderGeometry(a, b, h, 6), block = (w, h, d) => new THREE.BoxGeometry(w, h, d);

export function person(tunic, hair = '#5a3820', cape) {
  const m = new THREE.Mesh(sprite([
    [cy(.22, .36, .8), tunic, 0, .72, 0], [ico(.24), '#efbf94', 0, 1.35, 0], [new THREE.SphereGeometry(.27, 8, 5, 0, 6.3, 0, 1.5), hair, 0, 1.4, 0],
    [cy(.08, .08, .4), '#4a3526', .13, .2, 0], [cy(.08, .08, .4), '#4a3526', -.13, .2, 0], [block(.14, .55, .16), tunic, .34, .8, 0], [block(.14, .55, .16), tunic, -.34, .8, 0],
    ...cape ? [[block(.6, .85, .08), cape, 0, .75, -.3], [block(.07, 1.1, .05), '#dfe5e8', .2, 1, -.4]] : [],
  ]), flat()); m.castShadow = true; return m;
}

// Gives every point of a flat plane its height and color: at(x, z) returns both.
export function paint(plane, at) {
  const P = plane.attributes.position, colors = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { const [y, c] = at(P.getX(i), P.getZ(i)); P.setY(i, y); c.toArray(colors, i * 3); }
  plane.setAttribute('color', new THREE.BufferAttribute(colors, 3)); plane.computeVertexNormals();
  const m = new THREE.Mesh(plane, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); m.receiveShadow = true; return m;
}
// Many copies of one shape. `tint` gives each its brightness.
export function copies(geometry, places, tint) {
  const m = new THREE.InstancedMesh(geometry, flat(), places.length); places.forEach((p, i) => { m.setMatrixAt(i, p); m.setColorAt(i, col.setScalar(tint())); });
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m;
}
export const placed = (x, y, z, [rx, ry, rz], [sx, sy, sz]) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
