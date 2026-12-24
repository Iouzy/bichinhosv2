import * as THREE from 'three';
import { HOME, SEA_LEVEL } from './layout.js';
import { Builder } from './builder.js';
import { cardboardBox, yarnBall } from './buildings.js';
import { solidMaterial } from './materials.js';
import { clamp01, createNoise, lerp, smoothstep } from './noise.js';
import { createRelief } from './relief.js';
import { GROUND } from './terrain.js';

const WOOD = '#8a5f42';
const WOOD_DARK = '#5e4031';
const ROPE = '#d9c08f';
const HILL = { x: -9, z: -43, r: 17, h: 5.5 };
const PIER = 10;
export const BOX = { x: HOME.x + 2, z: HOME.z + 3.4 };

/**
 * O chão da ilha pessoal: um quadrado de relva completamente plano no meio, para as paredes assentarem
 * sem frestas, um monte a norte e praia a toda a volta. As coordenadas são as do mundo.
 */
export function createHomeRelief(seed) {
  const { noise, fbm } = createNoise(seed);
  const local = (x, z) => [x - HOME.x, z - HOME.z];

  function shape(wx, wz) {
    const [x, z] = local(wx, wz);
    const angle = Math.atan2(z, x);
    // Entre o quadrado e o círculo: aproveita-se o terreno e a costa continua redonda.
    const far = Math.pow(x ** 4 + z ** 4, 0.25) * 0.6 + Math.hypot(x, z) * 0.4;
    const north = smoothstep(0.2, 0.95, -Math.sin(angle));
    const coast = (45 + north * 12) * (1 + 0.07 * noise(Math.cos(angle) * 1.8 + 5, Math.sin(angle) * 1.8) + 0.02 * noise(x * 0.12, z * 0.12));
    const south = smoothstep(0.3, 0.9, Math.sin(angle));
    const land = smoothstep(1.03, lerp(0.8, 0.68, south), far / coast);
    let h = -7 + land * (HOME.level + 7);
    const hill = clamp01(1 - Math.hypot(x - HILL.x, z - HILL.z) / HILL.r);
    h += (HILL.h * smoothstep(0, 0.8, hill) + fbm(x * 0.07, z * 0.07) * 1.2 * land) * smoothstep(HOME.build + 2, HOME.build + 11, Math.max(Math.abs(x), -z));
    return Math.max(Math.abs(x), Math.abs(z)) <= HOME.build + 1 ? HOME.level : h;
  }

  function paint(color, { x: wx, z: wz, h, slope }) {
    const [x, z] = local(wx, wz);
    const patch = noise(x * 0.16, z * 0.16);
    color.copy(GROUND.prado).lerp(GROUND.pradoSeco, smoothstep(-0.3, 0.9, fbm(x * 0.05, z * 0.05) * 2));
    color.lerp(GROUND.cerejeiras, 0.35);
    const sand = smoothstep(1.95, 1.4, h + patch * 0.25);
    color.lerp(GROUND.areia, sand);
    color.lerp(GROUND.areiaMolhada, smoothstep(0.35, 0, h) * 0.8);
    color.lerp(GROUND.fundo, smoothstep(-0.6, -3, h));
    // Um carreiro do cais até à relva; daí para a frente os caminhos são de quem cá mora.
    const path = smoothstep(1.6, 0.8, Math.abs(x - Math.sin(z * 0.35) * 0.5) + patch * 0.4) * smoothstep(HOME.build - 1, HOME.build + 2, z) * (h > 0.4 ? 1 : 0);
    color.lerp(GROUND.terra, path * 0.85);
    const rock = smoothstep(0.75, 1.15, slope + patch * 0.12) * (h > 1.2 ? 1 : 0);
    color.lerp(GROUND.rochaClara, rock);
    return (1 - smoothstep(0.1, 0.6, sand)) * (1 - path) * (1 - rock);
  }

  return createRelief({ size: HOME.size, cx: HOME.x, cz: HOME.z, shape, paint });
}

/** Junta as duas ilhas num só chão: a mesma pergunta serve em qualquer sítio. */
export function joinTerrains(common, mine) {
  const isHome = (x) => x > HOME.x - HOME.size * 2;
  const pick = (name) => (x, z) => (isHome(x) ? mine : common)[name](x, z);
  return {
    ...common,
    mine,
    isHome,
    reliefAt: (x) => (isHome(x) ? mine : common),
    groundHeightAt: pick('groundHeightAt'),
    slopeAt: pick('slopeAt'),
    surfaceAt: (x, z) => (isHome(x) ? SEA_LEVEL : common.surfaceAt(x, z)),
    waterLevelAt: (x, z) => (isHome(x) ? (mine.groundHeightAt(x, z) < SEA_LEVEL ? SEA_LEVEL : null) : common.waterLevelAt(x, z)),
    biomeAt(x, z) {
      if (!isHome(x)) return common.biomeAt(x, z);
      const h = mine.groundHeightAt(x, z);
      return h < SEA_LEVEL ? 'mar' : h < 1.5 ? 'praia' : 'prado';
    },
  };
}

/** Um barquinho à vela com remos, onde cabem uma pessoa e os bichos. A proa aponta para +z. */
export function buildBoat(b, sail = '#fff3dc') {
  const hull = new THREE.SphereGeometry(1, 24, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  b.add(hull, '#c8553f', { y: 0.42, s: [0.85, 0.72, 2], top: '#ef8a6b' });
  b.add(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), '#a87850', { y: 0.16, s: [0.76, 1, 1.86] });
  b.add(new THREE.TorusGeometry(1, 0.06, 8, 36).rotateX(Math.PI / 2), '#fff3dc', { y: 0.43, s: [0.85, 1, 2] });
  for (const z of [-0.95, 0.55]) b.box(1.45, 0.07, 0.34, '#d9ab75', { y: 0.36, z });
  b.cylinder(0.04, 0.055, 2.9, WOOD, { y: 1.65, z: 0.55, sides: 10 });
  const canvas = new THREE.Shape().moveTo(0, 0).quadraticCurveTo(-0.95, 0.12, -1.5, 0.1).quadraticCurveTo(-0.65, 1.2, 0, 2.05);
  for (const side of [0, Math.PI]) b.add(new THREE.ShapeGeometry(canvas, 10).rotateY(-Math.PI / 2 + side).scale(1, 1, side ? -1 : 1), sail, { y: 0.92, z: 0.5, x: side ? 0.005 : -0.005 });
  for (const side of [-1, 1]) {
    b.cylinder(0.025, 0.025, 1.9, WOOD, { x: side * 0.62, y: 0.52, z: -0.35, rx: Math.PI / 2 - 0.05, sides: 6 });
    b.box(0.05, 0.16, 0.42, WOOD, { x: side * 0.62, y: 0.47, z: -1.4 });
  }
}

/** Um barco amarrado que baloiça; `mooring` é o poste a que está preso. */
export function mooredBoat(material, { x, z, yaw }) {
  const b = new Builder();
  buildBoat(b);
  const boat = b.build(material, material);
  boat.name = 'barco de viagem';
  boat.position.set(x, SEA_LEVEL - 0.05, z);
  boat.rotation.y = yaw;
  return {
    boat,
    rock(time) {
      boat.position.y = SEA_LEVEL - 0.05 + Math.sin(time * 1.1 + x) * 0.045;
      boat.rotation.z = Math.sin(time * 0.9 + x) * 0.045;
      boat.rotation.x = Math.sin(time * 0.7) * 0.02;
    },
  };
}

/** O que já existe na ilha pessoal quando se chega: o cais, o barco e uma tabuleta. */
export function createHomeland(terrain, colliders, decks) {
  const group = new THREE.Group();
  group.name = 'tua ilha';
  const material = solidMaterial();
  material.side = THREE.DoubleSide;
  const b = new Builder();
  const ground = terrain.groundHeightAt;

  let shore = HOME.z + HOME.build;
  while (ground(HOME.x, shore) > 0.95) shore += 0.5;
  const start = shore - 1;
  const level = 1.05;
  b.at(HOME.x, 0, start);
  for (let i = 0; i < PIER / 0.42; i++) b.box(2.2, 0.1, 0.4, i % 3 ? '#c39a6c' : '#ad8458', { y: level - 0.05, z: i * 0.42, radius: 0.03 });
  for (let i = 0; i <= PIER; i += 2.5) for (const side of [-1, 1]) b.cylinder(0.12, 0.14, 3.6, WOOD_DARK, { x: side * 1.1, y: level - 1.2, z: i, sides: 10 });
  decks.push({ x: HOME.x, z: start + PIER / 2, yaw: 0, hw: 1.1, hl: PIER / 2 + 0.2, height: () => level });

  const dock = { x: HOME.x, z: start + PIER - 2.5, r: 2.2, yaw: Math.PI };
  const { boat, rock } = mooredBoat(material, { x: HOME.x + 2.15, z: dock.z - 0.4, yaw: 0 });
  b.tube([[1.1, level + 0.35, PIER - 2.5], [1.5, 0.75, PIER - 2.2], [2.15, 0.5, PIER - 1.1]], 0.03, ROPE);
  group.add(boat);

  // A caixa onde aparece o gatinho. Vai-se embora quando ele já tiver casa.
  const card = new Builder().at(BOX.x, HOME.level, BOX.z);
  cardboardBox(card, 0, 0, 0, 0.85);
  yarnBall(card, 0.62, 0.17, 0.6, 0.18, ['#f06a7a', '#ff8d95'], 7);
  yarnBall(card, -0.6, 0.14, 0.66, 0.14, ['#5bb0c4', '#86d0de'], 7);
  const box = card.build(material, material);
  group.add(box);

  // Lanterna à entrada do cais.
  const lamp = [HOME.x - 1.5, ground(HOME.x - 1.5, start - 0.6) + 2.2, start - 0.15];
  b.at(HOME.x - 1.5, ground(HOME.x - 1.5, start - 0.6), start - 0.6);
  b.cylinder(0.05, 0.09, 2.4, WOOD_DARK, { y: 1.1, sides: 8 });
  b.tube([[0, 2.2, 0], [0, 2.55, 0.12], [0, 2.5, 0.45]], 0.04, WOOD_DARK, { steps: 6, sides: 5 });
  b.ball(0.19, '#ffd88a', { y: 2.22, z: 0.45, glow: true, sides: 12 });
  b.lathe([[0.24, 2.32], [0.16, 2.44], [0.01, 2.5]], '#e8506a', { z: 0.45, sides: 12, detail: 4 });
  colliders.push({ x: HOME.x - 1.5, z: start - 0.6, r: 0.16 });

  const glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  group.add(b.build(material, glow));

  return {
    group,
    dock,
    box,
    lamp,
    update(time, night) {
      rock(time);
      glow.color.setScalar(0.62 + night * 0.75);
    },
  };
}
