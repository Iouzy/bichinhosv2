import * as THREE from 'three';
import { Builder } from './builder.js';
import { roundDoor } from './buildings.js';
import { PLACES } from './layout.js';
import { solidMaterial } from './materials.js';
import { heart, lightString } from './vintage.js';

const WOOD = '#8a5f42';
const WOOD_DARK = '#5d3d2e';
const CREAM = '#fff3dc';
const CHROME = '#dfe6ea';
const FLOATING = 14;

/** Fogueira na praia, café numa caravana antiga e lanternas a boiar no mar. */
export function createBeach(terrain, rng, colliders, lamps, smoke) {
  const group = new THREE.Group();
  group.name = 'praia';
  const ground = terrain.groundHeightAt;
  const solid = solidMaterial();
  solid.side = THREE.DoubleSide;
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const b = new Builder();
  const { cafe, fogueira } = PLACES;
  const at = (x, z, yaw = 0) => b.at(x, ground(x, z), z, yaw);

  // Roda de pedras com a lenha ao meio.
  at(fogueira.x, fogueira.z);
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2;
    b.ball(0.2 + (i % 3) * 0.03, '#7d7884', { x: Math.cos(a) * 0.85, y: 0.08, z: Math.sin(a) * 0.85, s: [1.1, 0.8, 1], sides: 9, top: '#b9b3b8' });
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257;
    b.cylinder(0.075, 0.09, 1.0, WOOD_DARK, { x: Math.cos(a) * 0.27, y: 0.38, z: Math.sin(a) * 0.27, rz: Math.cos(a) * 0.62, rx: -Math.sin(a) * 0.62, sides: 8, top: '#2f2226' });
  }
  colliders.push({ x: fogueira.x, z: fogueira.z, r: 0.95 });

  // Quatro troncos para sentar, virados para o lume.
  const seats = [];
  for (const a of [0.5, 1.9, 3.6, 5.1]) {
    const [x, z] = [fogueira.x + Math.sin(a) * 2.5, fogueira.z + Math.cos(a) * 2.5];
    at(x, z, a);
    b.add(new THREE.CylinderGeometry(0.24, 0.26, 1.7, 14).rotateZ(Math.PI / 2), WOOD, { y: 0.22, top: '#b07d55' });
    for (const side of [-1, 1]) b.add(new THREE.CylinderGeometry(0.22, 0.22, 0.02, 14).rotateZ(Math.PI / 2), '#e2bd8c', { x: side * 0.86, y: 0.22 });
    for (const side of [-0.4, 0.4]) seats.push({ x: x + Math.cos(a) * side, z: z - Math.sin(a) * side, yaw: a + Math.PI, y: 0.45 });
  }

  // Rádio de cassetes, com os altifalantes acesos.
  at(fogueira.x + 1.6, fogueira.z - 2.5, -0.57);
  b.box(1.0, 0.52, 0.26, '#e85d8a', { y: 0.34, radius: 0.07, top: '#ff93b4' });
  for (const side of [-1, 1]) {
    b.add(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 20).rotateX(Math.PI / 2), '#3a3040', { x: side * 0.3, y: 0.32, z: 0.14 });
    b.add(new THREE.TorusGeometry(0.18, 0.022, 6, 22), '#8ff5e0', { x: side * 0.3, y: 0.32, z: 0.165, glow: true });
    b.ball(0.05, CHROME, { x: side * 0.3, y: 0.32, z: 0.165, sides: 8 });
  }
  b.box(0.2, 0.13, 0.03, '#ffe9b8', { y: 0.36, z: 0.14, glow: true });
  for (let i = 0; i < 4; i++) b.box(0.045, 0.03, 0.03, ['#ffd84a', '#8fd3c4', '#ffffff', '#6b45e0'][i], { x: -0.09 + i * 0.06, y: 0.54, z: 0.14 });
  b.tube([[-0.4, 0.58, 0], [-0.36, 0.8, 0], [0.36, 0.8, 0], [0.4, 0.58, 0]], 0.025, CHROME, { sides: 6 });
  b.cylinder(0.009, 0.009, 0.5, CHROME, { x: 0.38, y: 0.8, rz: -0.4, sides: 5 });
  colliders.push({ x: fogueira.x + 1.6, z: fogueira.z - 2.5, r: 0.4 });

  // Pranchas espetadas na areia.
  [['#ff9f6b', CREAM], ['#5fc4c0', '#ffd84a'], ['#f2a7b5', '#a52f48']].forEach(([color, stripe], i) => {
    const [x, z] = [fogueira.x - 6.6 - i * 0.85, fogueira.z - 5.2 + i * 0.25];
    at(x, z, 0.3 + i * 0.12);
    b.ball(1, color, { y: 1.05, s: [0.33, 1.25, 0.05], rz: 0.06 - i * 0.05, sides: 20 });
    b.box(0.07, 2.2, 0.115, stripe, { y: 1.05, rz: 0.06 - i * 0.05 });
    colliders.push({ x, z, r: 0.3 });
  });

  // Fios de luzes em volta do lume.
  const poles = [[-4.4, -2.6], [4.4, -3.2], [4.7, 2.2]].map(([dx, dz]) => {
    const [x, z] = [fogueira.x + dx, fogueira.z + dz];
    at(x, z).cylinder(0.06, 0.09, 3.3, WOOD, { y: 1.55, sides: 9 });
    colliders.push({ x, z, r: 0.14 });
    return [x, ground(x, z) + 3.1, z];
  });
  b.at(0, 0, 0);
  lightString(b, poles[0], poles[1], 12);
  lightString(b, poles[1], poles[2], 8);
  // Duas luzes juntas: o lume alumia mais do que um candeeiro.
  for (const side of [-0.4, 0.4]) lamps.push([fogueira.x + side, ground(fogueira.x, fogueira.z) + 1.5, fogueira.z]);
  smoke.push([fogueira.x, ground(fogueira.x, fogueira.z) + 1.3, fogueira.z]);

  // Café: caravana arredondada, em duas cores, com toldo e chávena de néon.
  {
    const { x, z, yaw } = cafe;
    at(x, z, yaw);
    const d = 1.45;
    b.box(6.4, 2.7, d * 2, '#7fd1c7', { y: 1.75, radius: 0.7, top: '#a9e6dd' });
    b.box(6.46, 1.15, d * 2 + 0.06, '#fff6e6', { y: 1.1, radius: 0.5 });
    for (const y of [1.66, 0.62]) b.box(6.5, 0.07, d * 2 + 0.1, CHROME, { y, radius: 0.03 });
    for (const px of [-2.0, 2.0]) {
      b.add(new THREE.CylinderGeometry(0.44, 0.44, 0.3, 22).rotateX(Math.PI / 2), '#3a3038', { x: px, y: 0.36, z: d - 0.02 });
      b.add(new THREE.CylinderGeometry(0.29, 0.29, 0.32, 22).rotateX(Math.PI / 2), '#fbf6ea', { x: px, y: 0.36, z: d });
      b.add(new THREE.CylinderGeometry(0.17, 0.17, 0.34, 18).rotateX(Math.PI / 2), CHROME, { x: px, y: 0.36, z: d + 0.01 });
    }
    roundDoor(b, { x: 0, y: 1.2, z: d + 0.06, color: '#f2705f' });
    b.box(1.7, 0.16, 0.7, WOOD, { y: 0.08, z: d + 0.5 });
    // Janelas largas com balcão e toldo às riscas.
    for (const side of [-1, 1]) {
      const px = side * 2.05;
      b.box(1.55, 0.95, 0.08, CHROME, { x: px, y: 2.1, z: d + 0.02 });
      b.box(1.4, 0.8, 0.06, '#ffe6b0', { x: px, y: 2.1, z: d + 0.05, glow: true });
      b.box(1.7, 0.08, 0.4, '#f2705f', { x: px, y: 1.58, z: d + 0.2 });
      for (let i = 0; i < 6; i++) b.box(0.29, 0.05, 0.85, i % 2 ? CREAM : '#f2705f', { x: px - 0.725 + i * 0.29, y: 2.72, z: d + 0.38, rx: 0.42 });
      // Batidos ao balcão.
      for (let i = 0; i < 2; i++) {
        const sx = px - 0.35 + i * 0.7;
        b.cylinder(0.09, 0.06, 0.26, ['#ffb3c7', '#c9a27a', '#a9e6dd', '#ffe08a'][i + (side > 0 ? 2 : 0)], { x: sx, y: 1.75, z: d + 0.26, sides: 14 });
        b.ball(0.09, '#ffffff', { x: sx, y: 1.9, z: d + 0.26, s: [1, 0.7, 1], sides: 10 });
        b.ball(0.035, '#d9304f', { x: sx, y: 1.98, z: d + 0.26, sides: 8 });
      }
    }
    // Letreiro no telhado: chávena com um coração a sair.
    for (const px of [-0.55, 0.55]) b.cylinder(0.04, 0.04, 0.6, CHROME, { x: px, y: 3.3, sides: 8 });
    b.box(1.7, 1.25, 0.14, '#3d3350', { y: 4.05, radius: 0.06 });
    b.tube([[-0.5, 4.05, 0.1], [-0.42, 3.72, 0.1], [0, 3.62, 0.1], [0.3, 3.72, 0.1], [0.38, 4.05, 0.1], [-0.5, 4.05, 0.1]], 0.035, '#ffd27d', { glow: true, steps: 30, sides: 6 });
    b.add(new THREE.TorusGeometry(0.14, 0.035, 6, 16, Math.PI * 1.2).rotateZ(-Math.PI * 0.6), '#ffd27d', { x: 0.42, y: 3.9, z: 0.1, glow: true });
    b.add(heart(0.17), '#ff7fa8', { x: -0.06, y: 4.36, z: 0.1, glow: true });
    // Mesinhas lá fora.
    for (const [dx, dz, color] of [[-3.1, 3.7, '#ff93b4'], [3.1, 3.9, '#ffd27d']]) {
      const [tx, tz] = [x + dx, z + dz];
      at(tx, tz);
      b.cylinder(0.55, 0.55, 0.06, CREAM, { y: 0.78, sides: 24 });
      b.cylinder(0.05, 0.05, 0.78, CHROME, { y: 0.39, sides: 8 });
      b.cylinder(0.3, 0.34, 0.05, CHROME, { y: 0.03, sides: 20 });
      for (const side of [-1, 1]) {
        b.cylinder(0.24, 0.24, 0.1, color, { x: side * 0.95, y: 0.48, sides: 18 });
        b.cylinder(0.035, 0.035, 0.46, CHROME, { x: side * 0.95, y: 0.23, sides: 8 });
        b.cylinder(0.2, 0.22, 0.04, CHROME, { x: side * 0.95, y: 0.02, sides: 16 });
      }
      b.cylinder(0.03, 0.03, 1.7, WOOD, { y: 1.6, sides: 8 });
      for (let i = 0; i < 8; i++) b.add(new THREE.ConeGeometry(1.15, 0.45, 2, 1, true, (i / 8) * Math.PI * 2, Math.PI / 4), i % 2 ? CREAM : color, { y: 2.45 });
      colliders.push({ x: tx, z: tz, r: 0.6 });
      for (const side of [-1, 1]) colliders.push({ x: tx + side * 0.95, z: tz, r: 0.25 });
    }
    colliders.push({ x, z, hw: 3.3, hd: d + 0.05, yaw, h: 4.6 });
    lamps.push([x, ground(x, z) + 3, z + 2.6]);
  }

  const scenery = b.build(solid, glow);
  const casters = scenery.children.filter((mesh) => mesh.castShadow);
  group.add(scenery);

  // Chamas: línguas que crescem e encolhem, cada uma ao seu ritmo.
  const flames = [];
  [[0, 0, 1.25, '#ff7a2b'], [0.17, 0.1, 0.95, '#ff9a35'], [-0.16, 0.08, 1.0, '#ff8f30'], [0.02, -0.17, 0.85, '#ffb03d'], [0, 0.03, 0.7, '#ffe890']].forEach(([dx, dz, h, color], i) => {
    const mesh = new THREE.Mesh(new THREE.LatheGeometry([[0.001, 0], [0.2, 0.12], [0.17, 0.42], [0.07, 0.75], [0.001, 1]].map(([r, y]) => new THREE.Vector2(r, y)), 12), new THREE.MeshBasicMaterial({ color }));
    mesh.position.set(fogueira.x + dx, ground(fogueira.x, fogueira.z) + 0.2, fogueira.z + dz);
    flames.push({ mesh, h, phase: i * 1.7 });
    group.add(mesh);
  });

  // Lanternas de papel a boiar ao largo.
  const lantern = new Builder();
  lantern.box(0.55, 0.62, 0.55, '#ffb45e', { y: 0.4, top: '#ffe9ae', glow: true, radius: 0.08 });
  lantern.box(0.7, 0.08, 0.7, WOOD, { y: 0.06, glow: true });
  const lanternMaterial = new THREE.MeshBasicMaterial({ vertexColors: true });
  const floating = new THREE.InstancedMesh(lantern.build(null, lanternMaterial).children[0].geometry, lanternMaterial, FLOATING);
  floating.frustumCulled = false;
  const drift = Array.from({ length: FLOATING }, () => ({ x: -26 + rng() * 60, z: 90 + rng() * 20, phase: rng() * 9, s: 0.8 + rng() * 0.6 }));
  group.add(floating);
  const dummy = new THREE.Object3D();

  let reach = 110;
  function update(time, night, wet, position) {
    const away = Math.hypot(position.x - fogueira.x, position.z - fogueira.z);
    group.visible = away < reach;
    if (!group.visible) return;
    for (const mesh of casters) mesh.castShadow = away < 38;
    glow.color.setScalar(0.62 + night * 0.6);
    const fire = THREE.MathUtils.smoothstep(night, 0.15, 0.5) * (1 - wet * 0.8);
    for (const { mesh, h, phase } of flames) {
      mesh.visible = fire > 0.03;
      const beat = 0.82 + 0.13 * Math.sin(time * 9 + phase) + 0.09 * Math.sin(time * 15.7 + phase * 2);
      mesh.scale.set(1.15 * fire, h * beat * fire, 1.15 * fire);
      mesh.rotation.set(Math.sin(time * 5 + phase) * 0.09, time * 0.6 + phase, Math.cos(time * 4.3 + phase) * 0.09);
    }
    floating.visible = night > 0.2;
    if (!floating.visible) return;
    drift.forEach((d, i) => {
      dummy.position.set(d.x + Math.sin(time * 0.07 + d.phase) * 3, -0.05 + Math.sin(time * 1.1 + d.phase) * 0.07, d.z + Math.cos(time * 0.06 + d.phase) * 2);
      dummy.rotation.set(Math.sin(time * 0.9 + d.phase) * 0.06, time * 0.1 + d.phase, Math.cos(time * 0.8 + d.phase) * 0.06);
      dummy.scale.setScalar(d.s * THREE.MathUtils.smoothstep(night, 0.2, 0.6) + 0.001);
      dummy.updateMatrix();
      floating.setMatrixAt(i, dummy.matrix);
    });
    floating.instanceMatrix.needsUpdate = true;
  }
  return { group, seats, update, setReach: (metres) => (reach = metres) };
}
