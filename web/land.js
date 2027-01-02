// The shape of the island: how high the ground is, and where the roads, coast and fields run.
import { nodes } from './town.js';

export const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const roads = Object.values(nodes).filter(([, , next]) => next).map(([x, z, next]) => [x, z, nodes[next][0], nodes[next][1]]);
const toRoad = (x, z, [a, b, c, d]) => {
  const dx = c - a, dz = d - b, t = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - a - t * dx, z - b - t * dz);
};
const toSquare = (x, z) => Math.max(0, Math.hypot(x - 4, z - 6) - 1.8);
export const roadDist = (x, z) => Math.min(...roads.map(r => toRoad(x, z, r)), toSquare(x, z));
export const coast = z => -27 + 1.8 * Math.sin(z * .2) + .7 * Math.sin(z * .63 + 1);
export const wob = (x, z) => Math.sin(x * .35 + z * .2) * .5 + Math.sin(z * .5 - x * .17) * .5;
export function height(x, z) {
  const west = ss(coast(z) - 5, coast(z) + 3.5, x), north = ss(-29 + wob(x, 0), -22, z), land = Math.min(west, north);
  const hill = ss(12, 24, z) * (1.1 + wob(x, z) * .8) + ss(23, 40, x) * (1.8 + wob(x, z) * .7);
  return -2.4 + land * 2.5 + hill * land;
}
export const inField = (x, z) => x > -23.4 && x < -10.6 && z > -20.3 && z < -11.5;
export const nearField = (x, z) => x > -24.8 && x < -9.4 && z < -10.4 && z > -21.4;
