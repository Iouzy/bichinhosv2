import * as THREE from 'three';
import { Builder } from './builder.js';
import { yarnBall } from './buildings.js';
import { PLACES } from './layout.js';
import { solidMaterial } from './materials.js';

const SAND = '#e6c17c';
const SAND_TOP = '#f7e0ab';
const LEAVES = 46;
const COLORS = [['#ff9fc0', '#fff0f5', '#ef6f9b'], ['#8fd3f0', '#f0fbff', '#4aa5cf'], ['#ffd65a', '#fff6cf', '#f0a92e'], ['#b8e08a', '#f6ffe8', '#7bb84d'], ['#c9a4ee', '#f7efff', '#9468cf']];
export const EGGS = 5;
export const STAGES = 3; // do castelo e do iglu

/** Onde se podem esconder ovos de lã: sítios perto dos caminhos, longe uns dos outros. */
const NESTS = [
  [-13, 9], [10, 13], [-9, 25], [5, 40], [-24, 4], [-30, 18], [13, -4], [-8, -20], [6, -22], [27, 42],
  [16, 33], [-22, 27], [30, 6], [2, 57], [-13, 62],
];

/** O que só existe numa estação: ovos na primavera, castelo no verão, folhas no outono e iglu no inverno. */
export function createFestivals(heightAt, resolve, colliders, rng) {
  const group = new THREE.Group();
  group.name = 'estacoes';
  const solid = solidMaterial({ snowy: false });
  solid.side = THREE.DoubleSide;
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true });

  const eggs = Array.from({ length: EGGS }, (_, i) => {
    const b = new Builder();
    yarnBall(b, 0, 0, 0, 0.24, COLORS[i], 9);
    const object = b.build(solid);
    object.scale.set(0.92, 1.25, 0.92);
    group.add(object);
    return { id: i, x: 0, z: 0, found: false, object };
  });
  const nests = NESTS.map(([x, z]) => resolve({ x, z }, 0.7));

  /** Uma construção por partes: cada uma aparece quando `stage` lá chega. */
  function building(x, z, yaw, r, parts) {
    const collider = { x, z, r, off: true };
    colliders.push(collider);
    const meshes = parts.map((fill, i) => {
      const b = new Builder().at(0, 0, 0, yaw);
      fill(b);
      const part = b.build(solid, glow);
      part.position.set(x, heightAt(x, z), z);
      group.add(part);
      return { part, shown: 0, i };
    });
    const site = {
      x,
      z,
      stage: 0,
      build(stage, now = false) {
        site.stage = stage;
        if (now) for (const m of meshes) m.shown = m.i < stage ? 1 : 0;
      },
      update(dt, on) {
        collider.off = !on || site.stage === 0;
        for (const m of meshes) {
          m.shown += Math.max(-1, Math.min((m.i < site.stage ? 1 : 0) - m.shown, dt * 1.4));
          m.part.visible = on && m.shown > 0.01;
          m.part.scale.set(1, Math.max(0.01, m.shown), 1);
        }
      },
    };
    return site;
  }

  const tower = (b, x, z, r, h) => {
    b.cylinder(r * 0.88, r, h, SAND, { x, y: h / 2, z, sides: 20, top: SAND_TOP });
    for (let i = 0; i < 7; i++) b.box(r * 0.4, 0.14, 0.16, SAND_TOP, { x: x + Math.cos(i * 0.898) * r * 0.76, y: h + 0.06, z: z + Math.sin(i * 0.898) * r * 0.76, ry: -i * 0.898 });
  };
  const castle = building(3, 75, 0.2, 1.7, [
    (b) => {
      b.cylinder(1.75, 2.0, 0.34, SAND, { y: 0.14, sides: 30, top: SAND_TOP });
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) tower(b, x, z, 0.36, 1.05);
    },
    (b) => {
      for (const s of [-1, 1]) {
        b.box(1.5, 0.62, 0.24, SAND, { y: 0.6, z: s, top: SAND_TOP });
        b.box(0.24, 0.62, 1.5, SAND, { x: s, y: 0.6, top: SAND_TOP });
      }
      tower(b, 0, 0, 0.62, 1.9);
      b.add(new THREE.CircleGeometry(0.24, 18), '#8a6238', { y: 0.62, z: 1.13 });
    },
    (b) => {
      b.lathe([[0.7, 1.9], [0.4, 2.25], [0.01, 2.75]], SAND, { top: SAND_TOP, sides: 20 });
      b.cylinder(0.018, 0.018, 0.75, '#8a5f42', { y: 3.05, sides: 6 });
      b.add(new THREE.ConeGeometry(0.17, 0.5, 3).rotateZ(-Math.PI / 2), '#f2545b', { x: 0.26, y: 3.28, s: [1, 1, 0.2] });
      // Conchas nas torres e à porta, e uma pata de gato na parede.
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.add(new THREE.ConeGeometry(0.36, 0.5, 18), '#ff9d8a', { x, y: 1.4, z, top: '#ffd9c7' });
      for (let i = 0; i < 12; i++) b.ball(0.09, ['#ffd9c7', '#ffffff', '#ffb3a1'][i % 3], { x: Math.cos(i * 0.5236) * 1.78, y: 0.34, z: Math.sin(i * 0.5236) * 1.78, s: [1, 0.6, 1], sides: 8 });
    },
  ]);

  // Blocos de neve em fiadas, com a porta virada para a câmara de quem chega do caminho.
  const ring = (b, from, to) => {
    for (let row = from; row < to; row++) {
      const lift = (row / 6) * 1.45;
      const r = Math.cos(lift) * 1.75;
      const count = Math.max(1, Math.round((r * 6.283) / 0.72));
      for (let i = 0; i < count; i++) {
        const a = ((i + (row % 2) / 2) / count) * Math.PI * 2;
        const front = Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2)));
        if (row < 2 && front < 0.36) continue;
        b.box(0.7, 0.4, 0.3, row % 2 ? '#dcecfb' : '#e9f4ff', { x: Math.cos(a) * r, y: 0.2 + Math.sin(lift) * 1.7, z: Math.sin(a) * r, ry: Math.PI / 2 - a, rx: -lift * 0.9, radius: 0.07, top: '#ffffff' });
      }
    }
  };
  const igloo = building(-10, 14, 0.6, 1.95, [
    (b) => ring(b, 0, 2),
    (b) => ring(b, 2, 4),
    (b) => {
      ring(b, 4, 6);
      b.ball(0.55, '#ffffff', { y: 1.72, s: [1, 0.45, 1], sides: 18 });
      b.add(new THREE.TorusGeometry(0.66, 0.17, 10, 22, Math.PI), '#ffffff', { y: 0.12, z: 1.92 });
      b.add(new THREE.CircleGeometry(0.62, 22), '#ffc978', { y: 0.2, z: 1.62, glow: true });
      b.box(1.0, 0.05, 0.9, '#e8506a', { y: 0.05, z: 2.35 });
      for (let i = 0; i < 9; i++) b.ball(0.07, ['#ffd84a', '#ff7f9c', '#7fd8ff'][i % 3], { x: Math.cos(0.17 + i * 0.35) * 0.88, y: 0.16 + Math.sin(0.17 + i * 0.35) * 0.88, z: 1.98, glow: true, sides: 8 });
    },
  ]);

  // Folhas que saltam do monte.
  const pile = { x: PLACES.aboboras.x + 3.4, z: PLACES.aboboras.z + 1.5, t: Infinity };
  const leafMaterial = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  const leaves = new THREE.InstancedMesh(new THREE.CircleGeometry(0.15, 5), leafMaterial, LEAVES);
  leaves.frustumCulled = false;
  const throws = Array.from({ length: LEAVES }, (_, i) => {
    leaves.setColorAt(i, new THREE.Color(['#f08a2c', '#e2562b', '#f7b733', '#cc3f33'][i % 4]));
    return { a: rng() * 6.28, out: 0.5 + rng() * 1.5, up: 3 + rng() * 2.6, spin: 2 + rng() * 5 };
  });
  leaves.visible = false;
  group.add(leaves);
  const dummy = new THREE.Object3D();

  let time = 0;
  return {
    group,
    eggs,
    castle,
    igloo,
    leaves: pile,
    /** Põe os ovos do dia nos ninhos; os de `found` já foram apanhados. */
    layEggs(day, found = []) {
      eggs.forEach((egg, i) => {
        // Cinco ninhos diferentes em cada dia, sempre os mesmos para o mesmo dia.
        const nest = nests[(day * 4 + i * 3) % nests.length];
        Object.assign(egg, { x: nest.x, z: nest.z, found: found.includes(egg.id) });
        egg.object.position.set(egg.x, heightAt(egg.x, egg.z) + 0.26, egg.z);
      });
    },
    /** Atira as folhas do monte ao ar. */
    jump: () => (pile.t = 0),
    update(dt, season, position) {
      time += dt;
      for (const egg of eggs) {
        egg.object.visible = season === 'primavera' && !egg.found && Math.hypot(egg.x - position.x, egg.z - position.z) < 60;
        egg.object.rotation.set(0, egg.id, Math.sin(time * 2 + egg.id * 2) * 0.09);
      }
      castle.update(dt, season === 'verao');
      igloo.update(dt, season === 'inverno');
      pile.t += dt;
      leaves.visible = pile.t < 2.6;
      if (!leaves.visible) return;
      const floor = heightAt(pile.x, pile.z);
      throws.forEach((leaf, i) => {
        // Sobem depressa e caem devagar, a baloiçar.
        const fall = Math.max(0, pile.t - 0.45);
        const y = 0.3 + leaf.up * Math.min(pile.t, 0.45) * 0.9 - fall * fall * 0.25 - fall * 0.5;
        const reach = leaf.out * Math.min(1.6, pile.t * 1.5);
        dummy.position.set(pile.x + Math.cos(leaf.a) * reach + Math.sin(time * 4 + i) * 0.12, floor + Math.max(0.05, y), pile.z + Math.sin(leaf.a) * reach);
        dummy.rotation.set(pile.t * leaf.spin, leaf.a, pile.t * leaf.spin * 0.6);
        dummy.scale.setScalar(Math.min(1, (2.6 - pile.t) * 2));
        dummy.updateMatrix();
        leaves.setMatrixAt(i, dummy.matrix);
      });
      leaves.instanceMatrix.needsUpdate = true;
    },
  };
}
