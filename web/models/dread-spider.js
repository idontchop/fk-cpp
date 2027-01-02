// Eight jointed legs, and eyes that glow.
import * as THREE from 'three';
import { limb } from '../kit.js';

export default k => { k.ball('#3a2f42', .85, -.7, 1.15, 0, .85).ball('#4d3f57', .5, .4, 1, 0, .85).box('#c23b34', .5, .08, .22, -.7, 1.84); for (const z of [-.22, -.08, .08, .22]) k.put(new THREE.IcosahedronGeometry(.07, 1), '#ff5a3c', .86, 1.12 + Math.abs(z) * .4, z, 0, 0, 0, k.glowList); for (const s of [-1, 1]) { k.cyl('#e8dcc0', .02, .07, .3, .85, .62, s * .12, 5); for (let i = 0; i < 4; i++) { const a = [.95, .35, -.3, -.95][i], x0 = .4 - i * .16, knee = [x0 + a * .85, 1.95, s * (1.05 - Math.abs(a) * .25)], foot = [x0 + a * 1.75, 0, s * (1.75 - Math.abs(a) * .5)]; limb(k, '#3a2f42', [x0, 1.05, s * .3], knee, .11, .09); limb(k, '#2c2433', knee, foot, .09, .03); } } };
