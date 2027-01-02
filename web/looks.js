// Turns the `look` of a monster file into a model facing +x. The words it understands are listed in monster-check.js.
import * as THREE from 'three';
import { mirror, person, solid, times } from './kit.js';
import models from './models/all.js';

// `s` is the side: -1 or 1. hx and hy are the middle of the head, y the middle of the body.
const EARS = {
  point: ({ body, head, hx, hy }, s) => ['cyl', body, 0, head * .2, head * .5, hx, hy + head * .6, s * head * .28, 4],
  long: ({ body, head, hx, hy }, s) => [['box', body, head * .22, head * 1.3, head * .16, hx - .06, hy + head * .55, s * head * .22, 0, 0, .25], ['box', '#e8a9a0', .03, head, head * .09, hx + .02, hy + head * .65, s * head * .22, 0, 0, .25]],
  round: ({ body, head, hx, hy }, s) => ['ball', body, head * .2, hx - .05, hy + head * .68, s * head * .32],
  flop: ({ legs, head, hx, hy }, s) => ['box', legs, head * .2, head * .6, head * .12, hx - .05, hy + head * .1, s * head * .5],
};
const TAILS = {
  bushy: ({ body, belly, l, h, y }) => [['blob', body, -l / 2 - h * .4, y + .02, 0, h * .62, h * .26, h * .24, -.35], ['blob', belly, -l / 2 - h * .85, y + .2, 0, h * .28, h * .19, h * .18, -.35]],
  thin: ({ body, l, h, y }) => ['box', body, h * .8, .12, .12, -l / 2 - h * .3, y + .15, 0, 0, 0, -.5],
  puff: ({ l, h, y }) => ['ball', '#f7efe2', h * .24, -l / 2 - .05, y + .1, 0],
  curl: ({ body, belly, l, y }) => [['blob', body, -l / 2 - .22, y + .25, 0, .3, .42, .2, .5], ['blob', body, -l / 2 - .38, y + .72, 0, .3, .5, .24], ['blob', belly, -l / 2 - .2, y + 1.12, 0, .32, .24, .2, -.5]],
};
const trunk = ({ body, belly, l, h, head, snout, y, hx, hy }) => [
  ['blob', body, -l * .2, y, 0, l * .4, h * .54, h * .43], ['blob', body, l * .2, y + h * .05, 0, l * .38, h * .6, h * .47], ['blob', belly, 0, y - h * .14, 0, l * .5, h * .42, h * .4], ['limb', body, [l * .3, y, 0], [hx + .05, hy + head * .15, 0], h * .42, head * .42],
  ['blob', body, hx + .1, hy + head * .2, 0, head * .62, head * .5, head * .5], ['box', belly, snout, head * .42, head * .5, hx + head * .5 + snout / 2, hy - head * .12], ['box', '#1f1714', .1, .1, head * .3, hx + head * .5 + snout + .08, hy + head * .12],
];
const eye = ({ head, hx, hy }, s) => [['box', '#ffe27a', .06, .09, .09, hx + head * .5 + .1, hy + head * .32, s * head * .27], ['box', '#1a1210', .07, .06, .04, hx + head * .5 + .11, hy + head * .33, s * head * .27]];
const leg = ({ body, legs, l, h, leg, y }, s, end) => [
  ['limb', body, [end * l * .3, y - h * .1, s * h * .25], [end * l * .37, leg * .55, s * h * .28], h * .24, h * .13], ['limb', legs, [end * l * .37, leg * .6, s * h * .28], [end * l * .36, .04, s * h * .28], h * .13, h * .1],
  ['box', legs, h * .3, .1, h * .22, end * l * .36 + h * .06, 0, s * h * .28],
];
const beast = ({ color: body = '#77808a', belly = body, legs = '#3b2a20', length: l = 1.6, height: h = .8, legLength = .6, head = .5, snout = .4, ears = 'point', tail = 'thin', foam, tusks, bristles }) => {
  const b = { body, belly, legs, l, h, leg: legLength, head, snout, y: legLength + h / 2, hx: l / 2 + head * .3, hy: legLength + h * .95 }, { hx, hy } = b;
  return solid([
    trunk(b), mirror(s => [eye(b, s), EARS[ears]?.(b, s), mirror(end => leg(b, s, end))]), TAILS[tail]?.(b),
    foam && [-.08, .06].map(z => ['ball', '#f5f8f5', .09, hx + head * .5 + .35, hy - .1, z]),
    tusks && mirror(s => ['cyl', '#f4ead2', 0, .07, .35, hx + head * .75, hy, s * .27, 6, 0, 0, -.3]),
    bristles && times(6, i => ['cyl', '#2f231d', 0, .1, .35, l / 2 - i * .28, legLength + h - .05, 0, 4]),
  ]);
};

const HOLDS = {
  sword: [['box', '#cfd4d6', .09, 1, .13, .75, 1.2, .5, 0, 0, -.5], ['box', '#6b4527', .3, .08, .2, .5, 1.18, .5]],
  axe: ['box', '#cfd4d6', .095, .61, .135, .81, 1.01, .54, 0, 0, -.8],
  slingshot: [['box', '#6b4527', .12, .5, .1, .6, .9, .45], ['box', '#6b4527', .1, .3, .08, .6, 1.35, .32, .5], ['box', '#6b4527', .1, .3, .08, .6, 1.35, .58, -.5]],
  pole: ['cyl', '#a8804a', .03, .05, 2.7, 1, 1, .45, 5, 0, 0, -.8],
  clipboard: [['box', '#8a5a34', .08, .65, .5, .68, .95, .2], ['box', '#fbf7ea', .04, .56, .42, .74, .98, .2]],
};
const folk = ({ color = '#6b6f76', hair = '#3b3f45', tie, belt, headband, feather, beard, helmet, holds }) => {
  const m = person(color, hair); m.rotation.y = Math.PI / 2; m.scale.setScalar(1.35);
  return new THREE.Group().add(m, solid([
    tie && [['box', '#f4efe6', .06, .5, .24, .4, 1.05], ['box', tie, .08, .46, .1, .42, 1.02]],
    belt && ['box', belt, .62, .3, .85, 0, .55],
    headband && ['box', headband, .5, .1, .62, 0, 1.95],
    feather && ['cyl', feather, 0, .09, .5, 0, 2.1, 0, 4],
    beard && ['ball', beard, .35, .35, 1.35, 0, 1.5],
    helmet && ['cyl', helmet, .08, .46, .46, 0, 1.92, 0, 8],
    HOLDS[holds],
  ]));
};

// A monster with no look gets a plain figure in grey.
export function buildLook({ body = 'person', model, size = 1, ...look } = {}) {
  const g = model ? solid(models[model]) : { beast, person: folk }[body](look);
  g.scale.setScalar(size); return g;
}
