// A large purple dinosaur.
import { mirror } from '../kit.js';

const SKIN = '#8a4fa8', BELLY = '#7fbf5a';
export default [
  ['ball', SKIN, .85, 0, 1.25, 0, 1.15], ['ball', BELLY, .66, .28, 1.2, 0, 1.15], ['ball', SKIN, .56, .15, 2.55, 0, .9], ['box', SKIN, .62, .34, .62, .62, 2.2], ['box', '#f8f4ea', .5, .08, .56, .68, 2.26],
  mirror(s => [
    ['box', SKIN, .42, .8, .42, .05, 0, s * .4], ['box', '#f2d254', .2, .14, .4, .34, 0, s * .4], // leg
    ['box', SKIN, .7, .2, .2, .75, 1.55, s * .62, 0, 0, .35], // arm
    ['ball', '#fff', .11, .58, 2.75, s * .2], ['ball', '#1f1714', .06, .68, 2.76, s * .2], // eye
  ]),
  ['cyl', SKIN, 0, .5, 1.6, -1.1, .15, 0, 8, 0, 0, 1.9],
];
