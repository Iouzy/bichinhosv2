// Página de trabalho (não entra no jogo): mostra os bichos em ação.
// Na consola ou nos testes: __galeria.show([{ species, look, action, mood, speed, time, yaw }], { cols, ... })
import * as THREE from 'three';
import { createAnimal, SPECIES } from './index.js';
import { WORLD_SIZE } from './Animal.js';

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.body.append(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#bfe3ea');
scene.add(new THREE.HemisphereLight('#dff1ff', '#b9a37c', 1.7));
const sun = new THREE.DirectionalLight('#fff0d2', 2.6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.006;
scene.add(sun, sun.target);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: '#a9d08a', roughness: 1 }));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);
const camera = new THREE.PerspectiveCamera(24, 1, 0.05, 60);
let current = [];

function show(items, { cols = items.length, gap = 0.62, elevation = items.length > cols ? 0.75 : 0.28, zoom = 1, focus = 0.2 } = {}) {
  current.forEach(({ animal }) => animal.dispose());
  const rows = Math.ceil(items.length / cols);
  current = items.map((item, i) => {
    const animal = createAnimal({ species: item.species, look: item.look, seed: i + 1, growth: item.growth ?? 1 });
    animal.group.scale.divideScalar(WORLD_SIZE);
    animal.group.position.set(((i % cols) - (cols - 1) / 2) * gap, 0, (Math.floor(i / cols) - (rows - 1) / 2) * gap * 1.4);
    animal.group.rotation.y = item.yaw ?? 0.5;
    for (const [slot, [id, color]] of Object.entries(item.wear ?? {})) animal.wear(slot, id, color);
    if (item.mood) animal.setMood(item.mood);
    if (item.speed) animal.setSpeed(item.speed);
    if (item.action) animal.play(item.action);
    const until = item.time ?? 1.5;
    if (item.time !== undefined) animal.nextBlink = 99;
    for (let t = 0; t < until; t += 1 / 60) animal.update(1 / 60);
    scene.add(animal.group);
    return { animal, item };
  });
  resize();
  const span = Math.max((cols * gap) / camera.aspect, (rows - 1) * gap * 1.4 * Math.sin(elevation) + gap * 0.95);
  const dist = (span / 2 / Math.tan((camera.fov * Math.PI) / 360) + rows * gap * 0.5) / zoom;
  camera.position.set(0, focus + Math.sin(elevation) * dist, Math.cos(elevation) * dist);
  camera.lookAt(0, focus, 0);
  const s = Math.max(cols, rows) * gap;
  Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 0.1, far: 12 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.position.set(1.8, 3.4, 2.6);
  renderer.render(scene, camera);
}

function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}

window.__galeria = { show, SPECIES, renderer, scene, camera, current: () => current };
const all = Object.keys(SPECIES).map((species) => ({ species, time: undefined }));
show(all);
if (!new URLSearchParams(location.search).has('parado')) {
  const clock = new THREE.Timer();
  const acts = ['parado', 'sentar', 'lavar', 'brincar', 'festas', 'espreguicar', 'saltar', 'rebolar', 'falar', 'cheirar', 'dormir', 'pedir', 'cocar'];
  let wait = 2;
  addEventListener('resize', () => { resize(); });
  renderer.setAnimationLoop(() => {
    clock.update();
    const dt = clock.getDelta();
    wait -= dt;
    if (wait < 0) { wait = 2.6; for (const { animal } of current) animal.play(acts[Math.floor(Math.random() * acts.length)]); }
    for (const { animal } of current) animal.update(dt);
    renderer.render(scene, camera);
  });
}
