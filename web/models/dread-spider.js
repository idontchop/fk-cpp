// Eight jointed legs, and eyes that glow.
import { mirror } from '../kit.js';

const LEGS = [.95, .35, -.3, -.95]; // how far forward each pair reaches
const leg = (reach, i, s, hip = .4 - i * .16, knee = [hip + reach * .85, 1.95, s * (1.05 - Math.abs(reach) * .25)]) => [
  ['limb', '#3a2f42', [hip, 1.05, s * .3], knee, .11, .09], ['limb', '#2c2433', knee, [hip + reach * 1.75, 0, s * (1.75 - Math.abs(reach) * .5)], .09, .03],
];
export default [
  ['ball', '#3a2f42', .85, -.7, 1.15, 0, .85], ['ball', '#4d3f57', .5, .4, 1, 0, .85], ['box', '#c23b34', .5, .08, .22, -.7, 1.84],
  [-.22, -.08, .08, .22].map(z => ['glowBall', '#ff5a3c', .07, .86, 1.12 + Math.abs(z) * .4, z]),
  mirror(s => [['cyl', '#e8dcc0', .02, .07, .3, .85, .62, s * .12, 5], LEGS.map((reach, i) => leg(reach, i, s))]),
];
