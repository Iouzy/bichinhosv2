import * as THREE from 'three';
import { Builder } from './builder.js';
import { PLACES } from './layout.js';
import { solidMaterial } from './materials.js';
import { BUSHES } from './roses.js';

const WOOD = '#8a5f42';
const DARK = '#4a3227';
const CREAM = '#fff3dc';
export const TOP_LEVEL = 3;

/** Porta redonda e pequena, à medida de um bicho. */
const door = (b, z, r = 0.3, color = DARK) => {
  b.add(new THREE.CircleGeometry(r + 0.07, 24), CREAM, { y: r + 0.06, z });
  b.add(new THREE.CircleGeometry(r, 24), color, { y: r + 0.06, z: z + 0.012 });
};
const ears = (b, y, x, color, inside, tall = 0.5) => {
  for (const s of [-1, 1]) {
    b.add(new THREE.ConeGeometry(0.24, tall, 4), color, { x: s * x, y, rz: s * -0.25, ry: 0.78 });
    b.add(new THREE.ConeGeometry(0.13, tall * 0.65, 4), inside, { x: s * x, y: y - 0.04, z: 0.11, rz: s * -0.25, ry: 0.78 });
  }
};

/** Cada casa tem a cara de quem lá mora. Medem à volta de metro e meio e estão viradas para +z. */
const HOMES = {
  gatinho(b, main) {
    b.box(1.5, 1.05, 1.3, '#d9a566', { y: 0.53, radius: 0.05, top: '#efc78c' });
    for (const s of [-1, 1]) b.box(1.62, 0.07, 0.78, main, { y: 1.27, z: s * 0.33, rx: s * 0.6 });
    ears(b, 1.72, 0.46, main, '#ffd9e2');
    door(b, 0.66);
    b.ball(0.13, main, { x: 0.52, y: 0.14, z: 0.86, sides: 12 });
  },
  coelho(b, main) {
    b.ball(1.05, '#7db551', { y: 0.12, s: [1, 0.95, 0.85], sides: 24, top: '#a9d86d' });
    for (const s of [-1, 1]) {
      b.ball(0.17, '#fbf4ea', { x: s * 0.24, y: 1.5, s: [1, 3, 0.55], sides: 14 });
      b.ball(0.1, '#ffc4d4', { x: s * 0.24, y: 1.5, z: 0.07, s: [0.9, 3.3, 0.4], sides: 12 });
    }
    door(b, 0.87, 0.32);
    for (let i = 0; i < 3; i++) b.add(new THREE.ConeGeometry(0.09, 0.4, 10).rotateX(Math.PI), '#ff8f3a', { x: 0.85 + i * 0.17, y: 0.12, z: 0.55 - i * 0.16 });
    b.ball(0.1, main, { x: -0.7, y: 0.75, z: 0.42, sides: 9 });
  },
  pato(b, main) {
    b.lathe([[0.01, 0], [0.75, 0.06], [1.0, 0.42], [0.94, 0.42], [0.7, 0.16], [0.01, 0.14]], main, { top: '#cfe4ff' });
    b.box(1.05, 0.8, 0.85, CREAM, { y: 0.62, radius: 0.05 });
    b.add(new THREE.ConeGeometry(0.88, 0.62, 4), '#ffd23f', { y: 1.33, ry: 0.785, top: '#ffe88f' });
    b.ball(0.2, '#ffd23f', { y: 1.8, sides: 14 });
    b.ball(0.1, '#ff9a4d', { y: 1.78, z: 0.21, s: [1.2, 0.5, 1.2], sides: 10 });
    door(b, 0.44, 0.27);
  },
  ourico(b, main) {
    b.ball(0.92, '#8f6844', { y: 0.35, s: [1, 0.95, 0.95], sides: 22, top: '#b58a5c' });
    for (let ring = 0; ring < 5; ring++) {
      const lift = 0.28 + ring * 0.27;
      const n = 13 - ring * 2;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + ring;
        if (ring < 2 && Math.sin(a) > 0.62) continue;
        const [r, y] = [Math.cos(lift) * 0.93, 0.35 + Math.sin(lift) * 0.88];
        b.add(new THREE.ConeGeometry(0.07, 0.36, 5).translate(0, 0.14, 0), '#5f4330', { x: Math.cos(a) * r, y, z: Math.sin(a) * r, ry: Math.PI / 2 - a, rx: Math.PI / 2 - lift, top: '#e8cfa6' });
      }
    }
    door(b, 0.85, 0.28);
    b.ball(0.15, main, { x: -0.72, y: 0.13, z: 0.78, sides: 12 });
  },
  cachorro(b, main) {
    b.box(1.35, 0.9, 1.4, '#c9804a', { y: 0.45, radius: 0.04, top: '#e09c62' });
    for (const s of [-1, 1]) b.box(1.02, 0.09, 1.62, '#5fc4c0', { x: s * 0.42, y: 1.16, rz: s * -0.7 });
    b.add(new THREE.CylinderGeometry(0.67, 0.67, 1.36, 3).rotateX(Math.PI / 2).rotateZ(Math.PI), '#c9804a', { y: 1.0, s: [1, 0.62, 1] });
    door(b, 0.715, 0.34);
    b.cylinder(0.05, 0.05, 0.34, CREAM, { y: 1.13, z: 0.74, rz: Math.PI / 2, sides: 8 });
    for (const s of [-1, 1]) for (const t of [-1, 1]) b.ball(0.065, CREAM, { x: s * 0.18, y: 1.13 + t * 0.045, z: 0.74, sides: 8 });
    b.lathe([[0.01, 0.02], [0.2, 0.02], [0.25, 0.14], [0.2, 0.14], [0.01, 0.08]], main, { x: 0 });
  },
  ovelha(b, main) {
    b.cylinder(0.72, 0.78, 0.5, '#6d5a63', { y: 0.25, sides: 18 });
    [[0, 0.95, 0, 0.72], [0.55, 0.75, 0.2, 0.46], [-0.55, 0.78, 0.15, 0.48], [0.3, 1.3, -0.1, 0.46], [-0.32, 1.28, 0, 0.44], [0, 0.85, -0.5, 0.5], [0.05, 1.45, 0.22, 0.3]].forEach(([x, y, z, r]) => b.ball(r, '#efe6f4', { x, y, z, sides: 16, top: '#ffffff' }));
    for (const s of [-1, 1]) b.ball(0.15, '#6d5a63', { x: s * 0.72, y: 1.12, z: 0.38, s: [1.5, 0.6, 0.8], sides: 10 });
    door(b, 0.79, 0.27);
    b.ball(0.12, main, { x: 0, y: 1.42, z: 0.55, sides: 10 });
  },
  lontra(b, main) {
    b.add(new THREE.CylinderGeometry(0.72, 0.72, 1.5, 22, 1, false).rotateX(Math.PI / 2), WOOD, { y: 0.62, top: '#b98a60' });
    b.add(new THREE.CircleGeometry(0.66, 24), '#e2bd8c', { y: 0.62, z: 0.755 });
    door(b, 0.77, 0.34, '#2f5f78');
    for (let i = 0; i < 6; i++) b.ball(0.16, ['#cdbfae', '#a9b4bb', '#dfd5c6'][i % 3], { x: -0.95 + i * 0.38, y: 0.05, z: 0.9 + Math.sin(i * 2) * 0.09, s: [1.2, 0.6, 1], sides: 9 });
    b.ball(0.2, main, { y: 1.42, z: 0.3, s: [1.5, 0.75, 0.7], sides: 12 });
    b.add(new THREE.ConeGeometry(0.16, 0.24, 4), main, { x: 0.36, y: 1.42, z: 0.3, rz: Math.PI / 2 });
  },
  coruja(b, main) {
    b.cylinder(0.5, 0.68, 1.9, '#7a5a44', { y: 0.95, sides: 16, top: '#a37c5c' });
    b.add(new THREE.ConeGeometry(0.86, 0.8, 18), '#6f5a9c', { y: 2.2, top: '#a390d6' });
    for (const s of [-1, 1]) {
      b.add(new THREE.CircleGeometry(0.21, 20), CREAM, { x: s * 0.22, y: 1.42, z: 0.6 });
      b.add(new THREE.CircleGeometry(0.11, 16), '#ffc94d', { x: s * 0.22, y: 1.42, z: 0.615, glow: true });
    }
    b.add(new THREE.ConeGeometry(0.08, 0.2, 4), '#ff9a4d', { y: 1.24, z: 0.62, rx: 2.6 });
    door(b, 0.68, 0.27);
    b.ball(0.13, main, { y: 2.66, sides: 10 });
  },
  raposa(b, main) {
    b.add(new THREE.ConeGeometry(1.0, 1.75, 20), '#ef7f3c', { y: 0.87, top: '#ffb36b' });
    b.add(new THREE.ConeGeometry(0.29, 0.5, 20), CREAM, { y: 1.52 });
    ears(b, 1.05, 0.62, '#ef7f3c', '#5a3528', 0.55);
    b.tube([[-0.7, 0.15, -0.5], [-1.15, 0.25, -0.2], [-1.2, 0.6, 0.1]], 0.16, '#ef7f3c', { sides: 10 });
    b.ball(0.19, CREAM, { x: -1.2, y: 0.68, z: 0.13, sides: 12 });
    door(b, 0.86, 0.29);
    b.ball(0.09, main, { x: 0.5, y: 0.1, z: 1.02, sides: 9 });
  },
  tartaruga(b, main) {
    b.ball(1.05, '#4f9a6a', { y: 0.18, s: [1, 0.92, 0.95], sides: 26, top: '#8fce7f' });
    b.cylinder(1.08, 1.12, 0.17, '#e3cf94', { y: 0.16, sides: 26 });
    [[0, 0], [1, 0.7], [1, 1.96], [1, 3.4], [1, 4.4], [1, 5.6]].forEach(([k, a]) => {
      const lift = k ? 0.72 : 1.57;
      const at = [Math.cos(a) * Math.cos(lift) * 1.05, 0.18 + Math.sin(lift) * 0.97, Math.sin(a) * Math.cos(lift) * 1.0];
      b.ball(0.24, '#3d7f58', { x: at[0], y: at[1], z: at[2], ry: Math.PI / 2 - a, rx: k ? Math.PI / 2 - lift : 0, s: [1, 0.22, 1], sides: 7 });
    });
    door(b, 0.99, 0.29);
    b.ball(0.12, main, { x: 0.68, y: 0.12, z: 1.0, sides: 10 });
  },
};

/** O que a amizade acrescenta: canteiro e lanterna, e depois grinalda de luzes com uma estrela. */
function extras(color) {
  const extra = new Builder();
  for (const s of [-1, 1]) {
    extra.box(0.5, 0.17, 0.2, WOOD, { x: s * 0.72, y: 0.1, z: 1.24 });
    for (let k = 0; k < 4; k++) extra.ball(0.075, k % 2 ? color : CREAM, { x: s * 0.72 - 0.18 + k * 0.12, y: 0.25 + (k % 2) * 0.05, z: 1.24, sides: 7 });
  }
  extra.cylinder(0.025, 0.035, 1.05, DARK, { x: 1.15, y: 0.52, z: 0.95, sides: 7 });
  extra.ball(0.12, '#ffdf9a', { x: 1.15, y: 1.1, z: 0.95, glow: true, sides: 12 });
  const gold = new Builder();
  for (const s of [-1, 1]) gold.cylinder(0.025, 0.03, 2.35, '#f4d58a', { x: s * 1.2, y: 1.17, z: 0.2, sides: 7 });
  for (let k = 0; k < 11; k++) {
    const t = k / 5 - 1;
    gold.ball(0.065, ['#ff7f9c', '#ffd84a', '#7fd8ff', '#a5ec9a'][k % 4], { x: t * 1.2, y: 2.35 - 0.3 * (1 - t * t), z: 0.2, glow: true, sides: 8 });
  }
  const star = new THREE.Shape();
  for (let k = 0; k < 10; k++) star[k ? 'lineTo' : 'moveTo'](Math.sin((k * Math.PI) / 5) * (k % 2 ? 0.12 : 0.27), Math.cos((k * Math.PI) / 5) * (k % 2 ? 0.12 : 0.27));
  gold.add(new THREE.ExtrudeGeometry(star, { depth: 0.07, bevelEnabled: false }), '#ffcf3f', { x: 1.2, y: 2.6, z: 0.16, glow: true });
  return [extra, gold];
}

let looks = null;
const materials = () => {
  if (looks) return looks;
  const solid = solidMaterial();
  solid.side = THREE.DoubleSide;
  return (looks = [solid, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })]);
};

/** A casinha de um bicho, para pôr no jardim, com a porta para +z. `userData.level(0..3)` acrescenta-lhe o que a amizade dá. */
export function createPetHome(species) {
  const [, color] = BUSHES.find(([id]) => id === species);
  const home = new Builder();
  HOMES[species](home, color);
  const parts = [home, ...extras(color)].map((it) => it.build(...materials()));
  const group = new THREE.Group();
  group.add(...parts);
  group.userData.level = (level) => parts.forEach((part, i) => (part.visible = i === 0 || level > i));
  group.userData.level(0);
  return group;
}

/** Roda dos bichos: uma tabuleta por espécie, que fica em flor quando esse bicho vem viver contigo. */
export function createVillage(terrain, colliders, lamps) {
  const { x: cx, z: cz } = PLACES.aldeia;
  const ground = terrain.groundHeightAt;
  const group = new THREE.Group();
  group.name = 'aldeia';
  const [solid, glow] = materials();

  // Ao meio, uma taça de água com um peixe, para todos.
  const b = new Builder().at(cx, ground(cx, cz), cz);
  b.cylinder(1.15, 1.3, 0.24, '#b9aea6', { y: 0.1, sides: 26, top: '#d9cdbb' });
  b.lathe([[0.01, 0.2], [0.55, 0.22], [0.85, 0.62], [0.76, 0.62], [0.5, 0.34], [0.01, 0.32]], '#5fa8d3', { top: '#a9d8ef' });
  b.add(new THREE.CircleGeometry(0.72, 24).rotateX(-Math.PI / 2), '#8fe3e0', { y: 0.55 });
  b.ball(0.13, '#ff9a4d', { x: 0.12, y: 0.6, s: [1.7, 0.8, 0.7], sides: 12 });
  b.add(new THREE.ConeGeometry(0.1, 0.17, 4), '#ff9a4d', { x: -0.15, y: 0.62, rz: -Math.PI / 2 });
  colliders.push({ x: cx, z: cz, r: 1.25 });
  const lots = BUSHES.map(([species, color], i) => {
    const a = 0.72 + (i / (BUSHES.length - 1)) * (Math.PI * 2 - 1.44);
    const [x, z] = [cx + Math.cos(a) * 6.9, cz + Math.sin(a) * 6.9];
    const yaw = Math.atan2(cx - x, cz - z);
    const y = ground(x, z);
    // O lote está sempre lá, com pedrinhas da cor de quem há de vir.
    b.at(x, y, z, yaw);
    for (let k = 0; k < 15; k++) {
      const t = (k / 15) * Math.PI * 2;
      if (Math.sin(t) > 0.9) continue;
      b.ball(0.1, k % 3 ? '#cfc6bb' : color, { x: Math.cos(t) * 1.36, y: 0.03, z: Math.sin(t) * 1.36, s: [1.2, 0.8, 1], sides: 7 });
    }
    const sign = new Builder();
    sign.cylinder(0.035, 0.045, 0.75, WOOD, { y: 0.37, sides: 7 });
    sign.box(0.62, 0.42, 0.06, '#e9c27a', { y: 0.78 });
    sign.ball(0.075, color, { y: 0.72, z: 0.04, s: [1.15, 0.95, 0.4], sides: 10 });
    for (const [px, py] of [[-0.1, 0.83], [-0.035, 0.88], [0.035, 0.88], [0.1, 0.83]]) sign.ball(0.034, color, { x: px, y: py, z: 0.04, s: [1, 1.2, 0.5], sides: 8 });
    // A tabuleta está sempre lá; as flores e a grinalda vêm com a amizade.
    const parts = [sign, ...extras(color)].map((it) => it.build(solid, glow));
    for (const object of parts) {
      object.position.set(x, y, z);
      object.rotation.y = yaw;
      group.add(object);
    }
    colliders.push({ x, z, r: 0.12 });
    const lamp = [x + Math.cos(yaw) * 1.15 + Math.sin(yaw) * 0.95, y + 1.1, z - Math.sin(yaw) * 1.15 + Math.cos(yaw) * 0.95];
    return { species, x, y, z, yaw, level: 0, shown: 0, parts, lamp, door: { x: x + Math.sin(yaw) * 1.7, z: z + Math.cos(yaw) * 1.7 } };
  });
  group.add(b.build(solid, glow));
  lamps.push([cx, ground(cx, cz) + 2.4, cz]);

  function pose(lot) {
    lot.parts.forEach((part, i) => {
      if (i === 0) return;
      const k = Math.max(0, Math.min(1, lot.shown - [0, 0, 2][i]));
      part.visible = k > 0.01;
      // Salta um bocadinho acima do tamanho certo antes de assentar.
      part.scale.setScalar(k < 1 ? k * (1 + 0.35 * Math.sin(k * Math.PI)) : 1);
    });
  }
  lots.forEach(pose);

  let reach = 90;
  return {
    group,
    lots,
    raise(species, level, now = false) {
      const lot = lots.find((l) => l.species === species);
      if (!lot) return;
      lot.level = Math.max(0, Math.min(TOP_LEVEL, level));
      if (now) lot.shown = lot.level;
      pose(lot);
    },
    setReach: (metres) => (reach = metres),
    update(dt, position) {
      group.visible = Math.hypot(position.x - cx, position.z - cz) < reach;
      for (const lot of lots) {
        if (lot.shown === lot.level) continue;
        const gap = lot.level - lot.shown;
        lot.shown += Math.sign(gap) * Math.min(Math.abs(gap), dt * 0.9);
        pose(lot);
      }
    },
  };
}
