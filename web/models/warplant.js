// A flower with teeth-like petals and razor leaves.
import { times } from '../kit.js';

const { cos, sin } = Math;
const petal = a => ['cyl', '#d2506d', 0, .2, .75, .1 + cos(a) * .12, 2.05 + sin(a) * .62, cos(a) * .62, 4, a, 0, 0];
const leaf = (a, i) => ['box', i % 2 ? '#5f9a3f' : '#4d8436', 1.35, .08, .36, cos(a) * .7, .35 + (i % 3) * .3, sin(a) * .7, 0, -a, .45];
const root = a => ['cyl', '#6b4a2c', .05, .1, .9, cos(a) * .4, -.35, sin(a) * .4, 5, sin(a) * 1.3, 0, -cos(a) * 1.3];
export default [
  ['cyl', '#4d7f35', .16, .28, 2.1, 0, 0, 0, 8], ['ball', '#a8324f', .62, .15, 2.4, 0, .85], ['cyl', '#f2c14b', .34, .2, .3, .58, 2.25, 0, 9, 0, 0, -1.3], ['ball', '#3a1220', .22, .74, 2.38, 0],
  times(8, i => petal(i * .785)), times(7, i => leaf(i * .9, i)), times(5, i => root(i * 1.26)),
];
