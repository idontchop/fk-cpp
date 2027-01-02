// Hayward as data, laid out as on the original hayward.ans: where you can walk, what is there, and what each building is made of.
import { mirror, times, TIMBER } from './kit.js';

// Crossings in lower case, places in upper case: x, z, and the next node on the way to the middle of town
export const nodes = {
  c: [4, 6], w: [-8, 4, 'c'], e: [8, 1, 'c'], n: [8, -9, 'e'], nw: [-4, -9.8, 'n'], mw: [-8, .4, 'w'], ne: [13, .5, 'e'],
  t: [8, 11, 'c'], iw: [-10, 12.5, 'w'],
  V: [-6, -11.6, 'nw'], M: [-15, -.8, 'mw'], G: [16, -10.6, 'n'], E: [26, 3, 'H'], B: [-22.5, -1, 'M'], W: [11.3, -1.4, 'ne'],
  A: [15.3, -1.4, 'ne'], H: [21, 1, 'ne'], S: [2, 3.6, 'c'], T: [16, 11.2, 't'], I: [-17, 12.6, 'iw'], D: [-25, 3.6, 'w'], F: [2, 15.5, 'c'],
};
// name, what the card says, and where its label floats
export const places = {
  V: ['Farms', 'Visit the farms that cover the island.', -6, 6.4, -15.5],
  M: ['Market', 'Sell your fish. Known for its cheap prices.', -15, 5, -5],
  G: ['Guild Hall', 'Read your mail and check the lists.', 16, 9.2, -15.5],
  E: ['Forest', 'Explore the woods and kill things.', 28, 6.6, -1],
  B: ['Beach', 'Catch fish along the shore.', -23.5, 2, -3],
  W: ['Weapons', 'Arm yourself before heading out.', 11.3, 5, -4.5],
  A: ['Armour', 'Buy protection for the road.', 15.7, 5, -4.5],
  S: ['Stables', 'See the stable hands about a horse.', 2, 5.4, 0],
  H: ['Training Hall', 'Increase your power.', 21, 9.6, -2.6],
  T: ['Tavern', 'Restore your power. Poor but comfortable.', 16, 6.6, 7],
  I: ['Inn', 'Take a room for the night.', -17, 7.6, 8.5],
  D: ['Docks', 'Boats leave here for the other towns.', -29.5, 3, 3.6],
  F: ['Fields', 'Make camp and log off until tomorrow.', 2, 2.4, 16],
};

const windows = (w, h, y, z, ...xs) => xs.map(x => ['lit', w, h, x, y, z]);
const plank = i => i % 2 ? '#a87a4c' : '#96693e';
const KEEP = '#b9b2a3', BATTLEMENT = '#989184', TOWER = '#b1a794';
const STALLS = [['#c23b34', '#d2493a'], ['#e2ab3e', '#e8b23f'], ['#3f7a8a', '#86a83e'], ['#c23b34', '#b9cdd3'], ['#5f8a45', '#e07b39']]; // awning, goods

const inn = { at: [-17, 8.5], parts: [
  ['box', '#9b9282', 7.6, .5, 5.2, 0, -.2], ['box', '#a98a62', 7.2, 2.2, 4.8, 0, .2], ['frame', 7.8, 2, 5.3, 2.3, '#ecdcb6'], ['roof', '#b5552f', 8.8, 2.6, 6.4, 4.2], ['door', 0, 2.45, 1.3, 1.8],
  windows(.65, .85, 1, 2.42, -2.6, -1.5, 1.5, 2.6), windows(.65, .8, 2.85, 2.7, -2.9, -1, 1, 2.9),
  ['box', '#8d8577', .9, 3, .9, 2.4, 5.1, -1], ['box', '#6d675d', 1.1, .25, 1.1, 2.4, 8.0, -1], ['sign', -1.2, 1.7, 2.4, '#3f7a8a'], ['smoke', 2.4, 8.4, -1],
] };
const tavern = { at: [16, 7], parts: [
  ['box', '#9b9282', 8.8, .5, 5, 0, -.2], ['box', '#8f5d35', 8.4, 2.4, 4.6, 0, .2], ['frame', 5.2, 1.5, 4.9, 2.5, '#e6cfa0', -1.4],
  ['roof', '#4d5a66', 9.4, 1.6, 5.8, 2.6, 0, 0, '#8f5d35'], ['roof', '#566573', 5.8, 2.2, 5.9, 3.9, -1.4], ['door', -1.2, 2.35, 1.4, 1.8],
  windows(.95, .9, 1, 2.33, -3.3, 1, 2.9), windows(.7, .7, 2.9, 2.5, -2.6, -.3),
  ['box', '#8d8577', .9, 3.6, .9, 3, 2.4, -.8], ['box', '#6d675d', 1.1, .25, 1.1, 3, 6, -.8], ['sign', .1, 1.7, 2.4, '#d9a441'], ['smoke', 3, 6.4, -.8],
  [[3.5, 3.2], [4.2, 2.9], [3.9, 3.7]].map(([x, z]) => [['cyl', '#8a5329', .34, .34, .85, x, 0, z, 10], ['cyl', '#3d3a38', .37, .37, .1, x, .55, z, 10]]),
  ['box', '#9a6a3c', 1.8, .12, .8, 1.5, .75, 4], ['box', '#7a4f2b', .2, .75, .6, 1.5, 0, 4], ['box', '#7a4f2b', 1.8, .1, .3, 1.5, .4, 4.8],
] };
const guildHall = { at: [16, -15.5], parts: [ // a castle keep
  ['box', KEEP, 9, 4.6, 5.6, 0, -.2], times(8, i => [2.7, -2.7].map(z => ['box', BATTLEMENT, .7, .7, .4, -4 + i * 1.14, 4.4, z])),
  [-4.5, 4.5].map(x => [2.6, -2.6].map(z => [['cyl', KEEP, 1.25, 1.4, 6.6, x, -.2, z, 12], ['cyl', BATTLEMENT, 1.5, 1.3, .5, x, 6.2, z, 12], ['cyl', '#3e6684', 0, 1.6, 2.3, x, 6.7, z, 12]])),
  ['box', KEEP, 3.2, 6.2, 3, 0, 0, -.6], ['roof', '#3e6684', 3.8, 1.6, 3.6, 6.2, 0, -.6, KEEP], ['box', BATTLEMENT, 2.6, 3.2, .5, 0, 0, 2.8], ['box', '#5f3b20', 1.7, 2.4, .7, 0, 0, 2.85],
  [-.45, 0, .45].map(x => ['box', '#35302b', .07, 2.4, .8, x, 0, 2.85]), [-2.6, 2.6].map(x => [['lit', .5, 1.2, x, 2, 2.84], ['box', '#a83232', .8, 1.7, .08, x * .72, 1.5, 2.95]]),
  ['lit', .6, 1, 0, 4.6, .95], ['flag', -4.5, 8.7, 2.6, '#c23b34'], ['flag', 4.5, 8.7, 2.6, '#c23b34'], ['flag', 0, 7.7, -.6, '#e2ab3e'],
] };
const trainingHall = { at: [21, -2.6], parts: [
  ['cyl', TOWER, 2, 2.4, 5.4, 0, -.2, 0, 10], ['cyl', TIMBER, 2.6, 2.1, .4, 0, 5, 0, 10], ['cyl', '#e9d6ab', 2.35, 2.35, 1.5, 0, 5.4, 0, 10], ['cyl', '#a8482b', 0, 3.1, 2.7, 0, 6.8, 0, 10],
  ['door', 0, 2.25, 1.2, 1.9], ['lit', .5, .9, 0, 3, 2.1], ['lit', .6, .7, 0, 5.7, 2.28], ['flag', 0, 9.2, 0, '#c23b34'],
  [3.3, 4.6].map(x => [['cyl', '#7a4f2b', .1, .12, 1.7, x, 0, 2.6, 6], ['box', '#c9a35c', .5, .8, .4, x, .75, 2.6], ['box', '#7a4f2b', 1.3, .12, .12, x, 1.25, 2.6], ['ball', '#d9b777', .25, x, 1.85, 2.6]]),
] };
const smithy = { at: [13.3, -4.8], parts: [ // weapons and armour
  ['box', '#9b9282', 9, .5, 4.4, 0, -.2], ['frame', 8.6, 2.5, 4, .2, '#d9b888'], ['roof', '#c08a35', 9.6, 2, 5.4, 2.6], ['door', -2, 2.05], ['door', 2, 2.05, 1, 1.7, '#3e6684'], windows(.65, .8, 1.1, 2.06, -3.4, -.6, .6, 3.4),
  ['box', '#77706a', 1.1, 3.4, 1.1, 0, 2, -1.2], ['smoke', 0, 5.6, -1.2], ['sign', -2.8, 1.8, 2, '#b8443a'], ['sign', 2.8, 1.8, 2, '#3e6684'], ['box', '#4a4744', .9, .3, .45, 0, .6, 3.2], ['cyl', '#6b4527', .3, .35, .6, 0, 0, 3.2],
  [-4, -3.7, -3.4].map(x => [['box', '#cfd4d6', .08, 1.5, .1, x, .2, 2.5, -.2], ['box', '#8a5329', .3, .08, .12, x, .55, 2.6]]),
] };
const stables = { at: [2, 0], parts: [
  ['box', '#8d5a31', 9.4, 2.5, .3, 0, 0, -2], [-4.7, -2.35, 0, 2.35, 4.7].map(x => ['box', '#6e4323', .3, 2.6, 4.1, x]), ['roof', '#c9a14e', 10.4, 2.1, 5.8, 2.6, 0, 0, '#8d5a31'],
  [-3.5, -1.2, 1.2, 3.5].map(x => [.95, .5].map(y => ['box', '#a56f3d', 2, .14, .14, x, y, 2.1])), [1.5, .3].map(z => ['cyl', '#dcb64f', .7, .7, 1, 5.9, .65, z, 12, Math.PI / 2]),
] };
const stall = ([awning, goods], i, x = -5 + i * 2.5) => [
  times(5, j => ['box', j % 2 ? '#f5ead0' : awning, .42, .1, 1.9, x - .84 + j * .42, 1.95, 1.9, .28]), [-.95, .95].map(s => ['box', '#6b4527', .1, 1.75, .1, x + s, 0, 2.75]), ['box', '#9a6a3c', 1.9, .75, .8, x, 0, 2],
  times(6, j => ['ball', goods, .17, x - .7 + (j % 3) * .65, .86, 1.8 + (j > 2) * .35]),
];
const market = { at: [-15, -5], parts: [
  ['box', '#9b9282', 13.4, .4, 4.4, 0, -.2, -.6], ['frame', 12.8, 2.4, 3.4, .1, '#ead7ad', 0, -.9], ['roof', '#8e6a43', 13.8, 1.9, 4.6, 2.5, 0, -.9],
  [-6.9, 6.9].map(x => [['box', TOWER, 1.7, 4, 2, x, -.1, -.9], ['cyl', '#a8482b', 0, 1.55, 1.4, x, 3.9, -.9, 4, 0, Math.PI / 4]]), STALLS.map((s, i) => stall(s, i)),
] };
const farm = { at: [-6, -15.5], parts: [
  ['box', '#a83c2e', 5.4, 3, 5, 0, -.1], ['roof', '#6d4a35', 6.2, 2.4, 6, 2.9, 0, 0, '#a83c2e'], ['box', '#f1e6cc', 2.2, 2.3, .1, 0, 0, 2.52], ['box', '#8c2f25', 1.95, 2.1, .18, 0, 0, 2.52],
  [.75, -.75].map(tilt => ['box', '#f1e6cc', .12, 2.7, .24, 0, -.25, 2.52, 0, 0, tilt]), ['cyl', TOWER, 1.1, 1.1, 5, 4.2, -.1, -.9, 12], ['cyl', '#6d675d', 0, 1.35, 1.3, 4.2, 4.9, -.9, 12],
] };
const docks = { at: [-28.5, 3.6, 0, 0], parts: [
  times(18, i => ['box', plank(i), .46, .14, 2.1, 4 - i * .5, .35, 0]), times(5, i => mirror(z => ['cyl', '#6b4527', .14, .16, 2.9, 3 - i * 2, -2, z, 7])), times(8, i => ['box', plank(i), 1.8, .14, .46, -3.6, .35, 1.2 + i * .5]),
  ['box', '#9a6a3c', .7, .6, .7, -1, .5, -.5], ['box', '#8a5329', .5, .45, .5, -.3, .5, -.6], ['cyl', '#8a5329', .3, .3, .7, 1.2, .5, .6, 10], ['cyl', '#6b4527', .06, .08, 2, -4.7, .5, -.8, 6], ['glowBox', '#ffd27a', .32, .4, .32, -4.7, 2.5, -.8],
] };
const fishRack = { at: [-23.8, -3], parts: [
  [-1.2, 1.2].map(x => ['box', '#8a5329', .1, 1.7, .1, x]), ['box', '#8a5329', 2.6, .1, .1, 0, 1.6], times(5, i => ['box', '#9fb9bf', .16, .55, .08, -.9 + i * .45, 1.0]), ['cyl', '#a87a4c', .4, .32, .5, 1.9, 0, .5, 10],
] };
const well = { at: [-.6, 8.6], parts: [
  ['cyl', '#a59c8c', .95, 1.05, .9, 0, 0, 0, 12], ['cyl', '#3a7f92', .75, .75, .1, 0, .84, 0, 12], [-.85, .85].map(x => ['box', '#6b4527', .13, 2, .13, x, .3]), ['roof', '#a8482b', 2.3, .7, 1.6, 2.2],
] };
const scarecrow = { at: [-13.5, -14], parts: [
  ['box', '#7a4f2b', .13, 2.1, .13], ['box', '#7a4f2b', 1.7, .12, .12, 0, 1.3], ['box', '#3e6684', .8, .9, .35, 0, .75], ['ball', '#dcb64f', .3, 0, 1.95, 0], ['cyl', '#8a5329', 0, .5, .5, 0, 2.1, 0, 8],
] };
function fence(x1, z1, x2, z2) { // a post at each step, with two rails to the next
  const dx = x2 - x1, dz = z2 - z1, n = Math.round(Math.hypot(dx, dz) / 1.3), L = Math.hypot(dx, dz) / n;
  return times(n + 1, i => ({ at: [x1 + dx * i / n, z1 + dz * i / n, Math.atan2(-dz, dx)], parts: [['box', '#8a6340', .16, .95, .16], i < n && [.35, .7].map(y => ['box', '#a17a50', L, .1, .07, L / 2, y])] }));
}
const FENCES = [[-24, -20.8, -10, -20.8], [-24, -20.8, -24, -11], [-24, -11, -10, -11], [-10, -20.8, -10, -11], [-8, 16.5, -2, 17], [6, 17, 13, 16]];

// at: x, z, and if needed a turn and a height. Without a height, a building stands on the ground.
export const buildings = [inn, tavern, guildHall, trainingHall, smithy, stables, market, farm, docks, fishRack, well, ...FENCES.flatMap(f => fence(...f)), scarecrow];

// Ground that trees and grass keep off: x, z, and half its width and depth. The first is the well, which the map leaves out.
export const sites = [[-.6, 8.6, 1.6, 1.4], [-17, 8.5, 5.6, 4], [16, 7, 5.8, 4.4], [16, -15.5, 6.6, 4.8], [21, -2.6, 4.2, 4], [13.3, -4.8, 5.4, 3.4], [2, 0, 7, 3.6], [-15, -5, 8.4, 3.6], [-6, -15.5, 6, 4]];

// tunic, and the two nodes each walks between
export const walkers = [['#7a5ca0', 'c', 'w'], ['#4f7f56', 'M', 'mw'], ['#b5763a', 'n', 'nw'], ['#3f7a8a', 'ne', 'H'], ['#a5493d', 't', 'T'], ['#8b7d4a', 'iw', 'I'], ['#5f6f9c', 'D', 'w']];
export const horses = [[-1.6, 1.2, -1.57, '#8a5a34'], [3.2, 1.2, -1.57, '#d8cbb4'], [-5.6, 1.4, .5, '#8f5630']]; // x, z, turn, color
export const boats = [[-30.5, .9, .1, '#f6e6c4'], [-35.2, 7, 1.4], [-37, -9, -.5, '#d8604a']]; // x, z, turn, sail
