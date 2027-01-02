// Draws each monster on the page that monsters-page.mjs writes.
import * as THREE from 'three';
import { MONSTERS } from './monsters.js';
import { buildLook } from './looks.js';

const W = 300, H = 220, renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.toneMapping = THREE.ACESFilmicToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, .1, 60), sun = new THREE.DirectionalLight('#ffe0a6', 3.6); sun.position.set(6, 12, 9);
MONSTERS.forEach((m, i) => {
  const scene = new THREE.Scene(), g = buildLook(m.look), ball = new THREE.Box3().setFromObject(g).getBoundingSphere(new THREE.Sphere());
  scene.add(g, sun, new THREE.HemisphereLight('#d8f0e0', '#4a5a2c', 1.35));
  camera.position.copy(ball.center).add(new THREE.Vector3(.75, .35, 1).setLength(ball.radius / Math.sin(Math.PI / 12))); camera.lookAt(ball.center);
  renderer.render(scene, camera); document.images[i].src = renderer.domElement.toDataURL();
});
