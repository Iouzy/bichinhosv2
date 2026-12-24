import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Builder } from './builder.js';
import { canopy } from './flora.js';
import { PLACES } from './layout.js';
import { leafTexture, plantMaterial, solidMaterial } from './materials.js';

const WHITE = '#fff8ee';
const WOOD = '#8a5f42';
const RING = 5.2; // do coreto às roseiras
const ROSES = 21; // por roseira, quando está toda em flor
const LEAVES = '#6fae5a';
export const FULL = 5;

/** Uma roseira por espécie, com a cor das rosas dela. A ordem é a da roda. As pedras das orelhas usam as mesmas cores. */
export const BUSHES = [
  ['gatinho', '#e2343f'], ['coelho', '#ffd65a'], ['pato', '#7fb2f2'], ['ourico', '#ff9a4d'], ['cachorro', '#fff0dc'],
  ['ovelha', '#b98ae6'], ['lontra', '#5fd0c4'], ['coruja', '#ff86b8'], ['raposa', '#ff6f52'], ['tartaruga', '#c9304e'],
];

/** Ao longe, uma rosa é uma bolinha de cor. */
function distantRose() {
  const ball = new THREE.IcosahedronGeometry(0.12, 0).scale(1, 0.75, 1).translate(0, 0.07, 0).deleteAttribute('uv');
  ball.setAttribute('color', new THREE.Float32BufferAttribute(new Array(ball.attributes.position.count * 3).fill(0.78), 3));
  return ball;
}

/** Rosa aberta: pétalas em espiral, fechadas no meio e reviradas à volta. */
function roseGeometry() {
  const parts = [];
  const petals = 13;
  for (let i = 0; i < petals; i++) {
    const t = i / (petals - 1); // 0 no botão do meio, 1 na volta de fora
    const petal = new THREE.PlaneGeometry(1, 1, 3, 3).toNonIndexed();
    const p = petal.attributes.position;
    const colors = [];
    const normals = [];
    for (let k = 0; k < p.count; k++) {
      const [u, v] = [p.getX(k) * 2, p.getY(k) + 0.5];
      const angle = i * 2.4 + u * (1.15 - t * 0.5);
      // Em concha: alarga em baixo, fecha no meio da rosa e abre a beira nas de fora.
      const belly = Math.sin(Math.min(1, v * 1.25) * 1.57);
      const reach = (0.022 + t * 0.1) * belly + t * t * 0.045 * v ** 3;
      const lift = (0.135 - t * 0.045) * v - t * 0.022 * v ** 4 - Math.abs(u) ** 3 * 0.02 * v;
      p.setXYZ(k, Math.cos(angle) * reach, lift, Math.sin(angle) * reach);
      const c = 0.5 + 0.3 * t + 0.32 * v ** 3;
      colors.push(c, c, c);
      normals.push(Math.cos(angle) * 0.75, 0.66, Math.sin(angle) * 0.75);
    }
    petal.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    petal.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    petal.deleteAttribute('uv');
    parts.push(petal);
  }
  return mergeGeometries(parts);
}

/** Jardim redondo com um coreto ao meio. Cada roseira cresce com o bicho a quem pertence. */
export function createRoses(terrain, rng, colliders, lamps) {
  const group = new THREE.Group();
  group.name = 'roseiral';
  const { x: cx, z: cz } = PLACES.roseiral;
  const ground = terrain.groundHeightAt;
  const b = new Builder();
  const solid = solidMaterial();
  solid.side = THREE.DoubleSide;
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  const base = ground(cx, cz);

  // Coreto branco: chão redondo, colunas, cúpula e um coração no alto.
  b.at(cx, base, cz);
  b.cylinder(1.75, 1.85, 0.16, '#e9d3b4', { y: 0.06, sides: 32, top: '#f6e6cc' });
  const posts = 6;
  for (let i = 0; i < posts; i++) {
    const a = ((i + 0.5) / posts) * Math.PI * 2;
    const [px, pz] = [Math.cos(a) * 1.55, Math.sin(a) * 1.55];
    b.cylinder(0.05, 0.065, 2.5, WHITE, { x: px, y: 1.35, z: pz, sides: 10 });
    b.ball(0.1, WHITE, { x: px, y: 2.62, z: pz, sides: 10 });
    const ribs = [0, 0.33, 0.66, 1].map((t) => [Math.cos(a) * 1.55 * Math.cos(t * 1.5), 2.6 + Math.sin(t * 1.5) * 1.0, Math.sin(a) * 1.55 * Math.cos(t * 1.5)]);
    b.tube(ribs, 0.035, WHITE, { sides: 6, steps: 12 });
    colliders.push({ x: cx + px, z: cz + pz, r: 0.12 });
  }
  for (const [r, y] of [[1.55, 2.6], [1.18, 3.24], [0.6, 3.52]]) b.add(new THREE.TorusGeometry(r, 0.035, 6, 40).rotateX(Math.PI / 2), WHITE, { y });
  b.ball(0.13, '#ffd98a', { y: 3.72, glow: true, sides: 14 });
  b.ball(0.16, '#ffe9b8', { y: 2.75, glow: true, sides: 14 });
  b.cylinder(0.012, 0.012, 0.75, WHITE, { y: 3.2, sides: 5 });
  lamps.push([cx, base + 2.6, cz]);

  // Portão em arco, do lado do caminho.
  const gate = { x: cx - 7.1, z: cz - 0.2 };
  b.at(gate.x, ground(gate.x, gate.z), gate.z, Math.PI / 2);
  for (const side of [-0.14, 0.14]) b.tube([[-1, 0, side], [-1, 1.7, side], [-0.7, 2.45, side], [0, 2.8, side], [0.7, 2.45, side], [1, 1.7, side], [1, 0, side]], 0.045, WHITE, { sides: 6, steps: 30 });
  for (const side of [-1, 1]) colliders.push({ x: gate.x, z: gate.z + side, r: 0.2 });

  const bushes = BUSHES.map(([species, color], i) => {
    // Fica um espaço na roda para quem vem do portão.
    const a = Math.PI + ((i + 1) / (BUSHES.length + 1)) * Math.PI * 2;
    const [x, z] = [cx + Math.cos(a) * RING, cz + Math.sin(a) * RING];
    const y = ground(x, z);
    b.at(x, y, z, Math.atan2(cx - x, cz - z));
    // Canteiro de pedrinhas e uma tabuleta com um novelo da cor das rosas.
    b.cylinder(0.72, 0.78, 0.1, '#6b4630', { y: 0.03, sides: 18, top: '#7d5439' });
    for (let k = 0; k < 13; k++) b.ball(0.12, '#b9b3b8', { x: Math.cos(k * 0.483) * 0.78, y: 0.05, z: Math.sin(k * 0.483) * 0.78, s: [1, 0.7, 1], sides: 7 });
    b.cylinder(0.025, 0.025, 0.5, WOOD, { x: 0.62, y: 0.25, z: 0.72, sides: 6 });
    b.box(0.34, 0.22, 0.04, '#e9c999', { x: 0.62, y: 0.52, z: 0.73 });
    b.ball(0.07, color, { x: 0.62, y: 0.52, z: 0.76, sides: 10 });
    colliders.push({ x, z, r: 0.62 });
    return { species, color: new THREE.Color(color), x, y, z, turn: rng() * 6, stage: 0, shown: 0 };
  });
  group.add(b.build(solid, glow));

  const leafMaterial = plantMaterial({ sway: 0.02, map: leafTexture(rng, { leaves: 60 }) });
  const foliage = canopy(rng, [], [[0, 0.5, 0, 0.5], [0.28, 0.72, 0.12, 0.34], [-0.26, 0.78, -0.1, 0.36], [0, 1.0, 0.05, 0.34]], 190, 0.4);
  const leaves = new THREE.InstancedMesh(foliage, leafMaterial, bushes.length);
  leaves.castShadow = true;
  leaves.receiveShadow = true;
  const flowerMaterial = plantMaterial({ sway: 0.02 });
  // O portão e o coreto também têm rosas, para o jardim nunca estar triste.
  const climbing = [];
  for (let i = 0; i < 26; i++) {
    const t = (i / 25) * Math.PI;
    climbing.push([gate.x + (rng() - 0.5) * 0.4, ground(gate.x, gate.z) + 1.2 + Math.sin(t) * 1.6, gate.z - Math.cos(t) * 1.03]);
  }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    climbing.push([cx + Math.cos(a) * 1.6, base + 2.62 + (rng() - 0.5) * 0.16, cz + Math.sin(a) * 1.6]);
  }
  const [near, far] = [roseGeometry(), distantRose()];
  const flowers = new THREE.InstancedMesh(near, flowerMaterial, climbing.length + bushes.length * ROSES);
  const vineLeaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.46, 0.46), leafMaterial, climbing.length);
  vineLeaves.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Array(12).fill(0.8), 3));
  for (const mesh of [leaves, flowers, vineLeaves]) mesh.frustumCulled = false;
  group.add(leaves, flowers, vineLeaves);

  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const out = new THREE.Vector3();
  const tint = new THREE.Color(LEAVES);
  const pinks = ['#ffd3df', '#ff9dbb', '#fff4ee'].map((c) => new THREE.Color(c));
  climbing.forEach(([x, y, z], i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(rng() * 1.2 - 0.2, rng() * 6, rng() - 0.5);
    dummy.scale.setScalar(0.85 + rng() * 0.4);
    dummy.updateMatrix();
    flowers.setMatrixAt(i, dummy.matrix);
    flowers.setColorAt(i, pinks[i % 3]);
    dummy.position.y -= 0.05;
    dummy.updateMatrix();
    vineLeaves.setMatrixAt(i, dummy.matrix);
    vineLeaves.setColorAt(i, tint);
  });

  function shape(bush, i) {
    const grown = bush.shown / FULL;
    const size = 0.22 + grown * 0.88;
    dummy.position.set(bush.x, bush.y, bush.z);
    dummy.rotation.set(0, bush.turn, 0);
    dummy.scale.set(size, size * 1.05, size);
    dummy.updateMatrix();
    leaves.setMatrixAt(i, dummy.matrix);
    leaves.setColorAt(i, tint);
    for (let k = 0; k < ROSES; k++) {
      // Metade de cima da copa, em espiral, a olhar para fora.
      const a = bush.turn + k * 2.4;
      const lift = 0.12 + ((k + 0.5) / ROSES) * 0.85;
      out.set(Math.cos(a) * Math.sqrt(1 - lift * lift), lift, Math.sin(a) * Math.sqrt(1 - lift * lift));
      dummy.position.set(bush.x + out.x * 0.68 * size, bush.y + (0.62 + out.y * 0.72) * size, bush.z + out.z * 0.68 * size);
      dummy.quaternion.setFromUnitVectors(up, out);
      // O primeiro dia só dá folhas; a seguir as rosas abrem aos poucos.
      const open = THREE.MathUtils.clamp((grown - 0.2) / 0.8 * (ROSES + 1) - ((k * 8) % ROSES), 0, 1);
      dummy.scale.setScalar(open * 1.25 + 0.0001);
      dummy.updateMatrix();
      const n = climbing.length + i * ROSES + k;
      flowers.setMatrixAt(n, dummy.matrix);
      flowers.setColorAt(n, bush.color);
    }
  }
  bushes.forEach(shape);

  let reach = 100;
  let detail = 34; // daqui para lá as rosas são bolinhas
  return {
    group,
    /** Onde está cada roseira, de que espécie é e quanto já cresceu (0 a 5). */
    bushes,
    /** Faz uma roseira chegar a `stage`; cresce à vista. Com `now`, aparece logo assim. */
    grow(species, stage, now = false) {
      const bush = bushes.find((it) => it.species === species);
      if (!bush) return;
      bush.stage = Math.min(FULL, Math.max(0, stage));
      if (now) bush.shown = bush.stage - 0.001;
    },
    setReach(metres) {
      reach = metres;
      detail = metres < 60 ? 17 : 34;
    },
    update(dt, night, position) {
      const away = Math.hypot(position.x - cx, position.z - cz);
      group.visible = away < reach;
      if (!group.visible) return;
      leaves.castShadow = away < 38;
      flowers.geometry = away < detail ? near : far;
      glow.color.setScalar(0.75 + night * 0.5);
      let moved = false;
      bushes.forEach((bush, i) => {
        if (bush.shown === bush.stage) return;
        bush.shown += Math.sign(bush.stage - bush.shown) * Math.min(Math.abs(bush.stage - bush.shown), dt * 0.7);
        shape(bush, i);
        moved = true;
      });
      if (!moved) return;
      leaves.instanceMatrix.needsUpdate = true;
      flowers.instanceMatrix.needsUpdate = true;
    },
  };
}
