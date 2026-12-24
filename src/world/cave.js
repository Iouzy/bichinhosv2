import * as THREE from 'three';
import { Builder } from './builder.js';
import { FRESH_LEVEL, PLACES } from './layout.js';
import { rockGeometry } from './flora.js';
import { solidMaterial } from './materials.js';

/** Cristal de seis faces, com arestas vivas. */
export function crystal(r, h) {
  const geometry = new THREE.LatheGeometry([[0.001, 0], [r * 0.75, 0], [r, h * 0.68], [0.001, h]].map(([x, y]) => new THREE.Vector2(x, y)), 6).toNonIndexed();
  geometry.computeVertexNormals();
  return geometry;
}

/** Molho de cristais virados para fora. */
export function crystals(b, { x = 0, y = 0, z = 0, s = 1, colors, count = 6, glow = false }) {
  for (let i = 0; i < count; i++) {
    const a = i * 2.4;
    const far = i ? 0.55 : 0;
    const size = s * (i ? 0.45 + ((i * 7) % 5) * 0.1 : 1);
    const [color, top] = colors[i % colors.length];
    b.add(crystal(0.16, 0.95), color, { x: x + Math.cos(a) * far * 0.35 * s, y: y - 0.05, z: z + Math.sin(a) * far * 0.35 * s, s: size, rz: -Math.cos(a) * far, rx: Math.sin(a) * far, top, glow });
  }
}

export const GEMS = [['#12a3b8', '#7df5ea'], ['#d13fa6', '#ff9fe0'], ['#6b45e0', '#b79bff'], ['#f08a1f', '#ffe07a']];

/** Entrada da gruta, ao lado da cascata, e o passadiço que lá chega. */
export function createCave(terrain, rng, colliders, decks, lamps) {
  const { gruta } = PLACES;
  const ground = terrain.groundHeightAt;
  const [sin, cos] = [Math.sin(gruta.yaw), Math.cos(gruta.yaw)];
  const level = FRESH_LEVEL + 0.35;
  const from = [35.2, -23.4];
  const end = [gruta.x + sin * 1.5, gruta.z + cos * 1.5];
  const b = new Builder();

  // Passadiço por cima do poço.
  const [dx, dz] = [end[0] - from[0], end[1] - from[1]];
  const length = Math.hypot(dx, dz);
  const yaw = Math.atan2(dx, dz);
  const start = ground(...from) + 0.05;
  const height = (t) => THREE.MathUtils.lerp(start, level, Math.min(1, t * 4));
  b.at(from[0], 0, from[1], yaw);
  const planks = Math.round(length / 0.36);
  for (let i = 0; i < planks; i++) {
    const t = (i + 0.5) / planks;
    b.box(1.5 + (i % 3) * 0.08, 0.1, 0.32, i % 3 ? '#b98a5c' : '#a87a4f', { y: height(t) - 0.05, z: t * length, ry: ((i * 7) % 5 - 2) * 0.015 });
  }
  for (let i = 1; i < 7; i++) for (const side of [-1, 1]) {
    b.cylinder(0.08, 0.09, 1.6, '#6d4730', { x: side * 0.78, y: height(i / 7) - 0.35, z: (i / 7) * length, sides: 8 });
    if (i % 2) b.ball(0.1, '#8ff5e0', { x: side * 0.78, y: height(i / 7) + 0.53, z: (i / 7) * length, glow: true, sides: 10 });
  }
  decks.push({ x: (from[0] + end[0]) / 2, z: (from[1] + end[1]) / 2, yaw, hw: 0.8, hl: length / 2, height });
  // Patamar diante da entrada.
  b.at(gruta.x + sin * 1.2, level, gruta.z + cos * 1.2, gruta.yaw);
  for (let i = 0; i < 6; i++) b.box(0.36, 0.1, 1.8, i % 2 ? '#b98a5c' : '#a87a4f', { x: -0.95 + i * 0.38, y: -0.05 });
  decks.push({ x: gruta.x + sin * 1.2, z: gruta.z + cos * 1.2, yaw: gruta.yaw, hw: 1.15, hl: 0.9, height: () => level });

  // Arco de pedra com cristais, e luz lá dentro.
  b.at(gruta.x, level, gruta.z, gruta.yaw);
  b.add(new THREE.CircleGeometry(1.1, 26), '#123a4a', { y: 0.95, z: 0.12, top: '#1d6673' });
  b.add(new THREE.CircleGeometry(0.75, 26), '#2f9fb0', { y: 0.7, z: 0.14, s: [1, 0.9, 1], top: '#8ff5e0', glow: true });
  for (let i = 0; i < 11; i++) {
    const a = -0.45 + (i / 10) * (Math.PI + 0.9);
    b.add(rockGeometry(rng, '#ffffff', '#ffffff'), '#5d5a68', { x: Math.cos(a) * 1.4, y: 0.95 + Math.sin(a) * 1.35, z: 0.1 + (i % 2) * 0.12, s: 0.42 + (i % 3) * 0.09, ry: i, top: '#a29ca4' });
  }
  crystals(b, { x: 1.5, y: -0.1, z: 1.0, s: 1.15, colors: GEMS, count: 5 });
  crystals(b, { x: -1.55, y: -0.1, z: 0.95, s: 0.95, colors: [GEMS[1], GEMS[2]], count: 4 });
  crystals(b, { x: 0.1, y: 2.45, z: 0.6, s: 0.8, colors: [GEMS[0]], count: 3, glow: true });
  lamps.push([gruta.x + sin * 1.4, level + 1.7, gruta.z + cos * 1.4]);
  colliders.push({ x: gruta.x - sin * 0.9, z: gruta.z - cos * 0.9, r: 1.2 });

  const solid = solidMaterial();
  solid.side = THREE.DoubleSide;
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  const group = b.build(solid, glow);
  group.name = 'gruta';
  return { group, update: (night) => glow.color.setScalar(0.7 + night * 0.6) };
}
