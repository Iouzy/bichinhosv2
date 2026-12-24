import * as THREE from 'three';
import { Builder } from './builder.js';
import { PLACES } from './layout.js';
import { solidMaterial } from './materials.js';

const GORES = 14; // gomos do balão
const STRIPES = ['#ef6a7a', '#fff3dc', '#5fc4c0', '#ffd166'];
const PROFILE = [[0.01, 11.1], [1.3, 10.95], [2.6, 10.2], [3.35, 8.9], [3.45, 7.6], [3.05, 6.2], [2.2, 4.9], [1.3, 3.95], [0.85, 3.6]];
export const BENCH = 0.46; // banquinhos dos bichos, para espreitarem por cima da beira
export const FLOOR = 0.16; // altura do fundo do cesto

/** Pano às riscas, inchado entre as costuras. */
function envelope() {
  const curve = new THREE.SplineCurve(PROFILE.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(22);
  const across = 4;
  const positions = [];
  const colors = [];
  const color = new THREE.Color();
  const point = (row, g, k) => {
    const { x: r, y } = curve[row];
    const bulge = 1 + 0.07 * Math.sin((k / across) * Math.PI);
    const a = ((g + k / across) / GORES) * Math.PI * 2;
    return [Math.cos(a) * r * bulge, y, Math.sin(a) * r * bulge];
  };
  for (let g = 0; g < GORES; g++) {
    for (let row = 0; row < curve.length - 1; row++) {
      const band = curve[row].y > 7.1 && curve[row].y < 8.3;
      color.set(band ? '#6b4b8a' : STRIPES[g % STRIPES.length]);
      for (let k = 0; k < across; k++) {
        const [a, b, c, d] = [point(row, g, k), point(row, g, k + 1), point(row + 1, g, k), point(row + 1, g, k + 1)];
        for (const p of [a, b, c, b, d, c]) {
          positions.push(...p);
          colors.push(color.r, color.g, color.b);
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** Balão de ar quente com orelhas de gato, e o poste onde se amarra. Quem o faz voar é `src/core/flight.js`. */
export function createBalloon(heightAt, colliders) {
  const group = new THREE.Group();
  group.name = 'balao';
  const solid = solidMaterial({ snowy: false });
  solid.side = THREE.DoubleSide;
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  const { x, z } = PLACES.balao;

  // Poste de amarração e placa, que ficam sempre no chão.
  const stand = new Builder().at(x + 3, heightAt(x + 3, z + 1.4), z + 1.4, 0.4);
  stand.cylinder(0.07, 0.1, 2.1, '#8a5f42', { y: 1.05, sides: 9 });
  stand.box(1.25, 0.62, 0.09, '#e9c27a', { y: 1.6, z: 0.08 });
  stand.box(1.13, 0.5, 0.02, '#fff3dc', { y: 1.6, z: 0.135 });
  stand.ball(0.15, '#ef6a7a', { x: 0, y: 1.68, z: 0.15, s: [1, 1.15, 0.2], sides: 14 });
  stand.box(0.1, 0.07, 0.02, '#8a5f42', { y: 1.44, z: 0.15 });
  group.add(stand.build(solid));
  colliders.push({ x: x + 3, z: z + 1.4, r: 0.2 });

  const craft = new THREE.Group();
  const cloth = new THREE.Mesh(envelope(), solid);
  cloth.castShadow = true;
  const b = new Builder();
  for (const s of [-1, 1]) {
    // Orelhas de gato.
    b.add(new THREE.ConeGeometry(0.95, 1.7, 4), '#ef6a7a', { x: s * 1.75, y: 11.15, rz: s * -0.42, ry: 0.78, top: '#ff9dab' });
    b.add(new THREE.ConeGeometry(0.55, 1.1, 4), '#ffd9e2', { x: s * 1.72, y: 11.05, z: 0.36, rz: s * -0.42, ry: 0.78 });
  }
  b.box(1.75, 0.12, 1.75, '#9a6a3c', { y: 0.08 });
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const [px, pz] = [Math.sin(a) * 0.86, Math.cos(a) * 0.86];
    for (let row = 0; row < 4; row++) b.box(1.8, 0.2, 0.09, row % 2 ? '#c98f52' : '#b57d45', { x: px, y: 0.24 + row * 0.2, z: pz, ry: a, top: '#dcaa6a' });
    b.box(1.95, 0.12, 0.16, '#7d4f2c', { x: px, y: 1.0, z: pz, ry: a });
    const [cx, cz] = [i < 2 ? 0.86 : -0.86, i % 3 ? 0.86 : -0.86];
    b.tube([[cx, 0.95, cz], [cx * 0.82, 2.3, cz * 0.82], [cx * 0.78, 3.65, cz * 0.78]], 0.028, '#7d4f2c', { sides: 5 });
    b.ball(0.2, '#e0b780', { x: cx * 1.17, y: 0.62, z: cz * 1.17, s: [0.9, 1.35, 0.9], sides: 10, top: '#f2d3a4' });
  }
  for (const [bx, bz] of [[-0.5, 0.45], [0.5, 0.45], [-0.5, -0.5], [0.5, -0.5]]) b.box(0.46, BENCH, 0.46, '#8a5a34', { x: bx, y: FLOOR + BENCH / 2, z: bz, top: '#ef9aa6' });
  b.cylinder(0.16, 0.2, 0.3, '#5d6670', { y: 2.75, sides: 12 });
  for (const s of [-1, 1]) b.tube([[s * 0.72, 2.5, 0], [0, 2.62, 0]], 0.025, '#5d6670', { sides: 5 });
  craft.add(cloth, b.build(solid, glow));
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.9, 10), new THREE.MeshBasicMaterial({ color: '#ffb648', transparent: true, opacity: 0.9 }));
  flame.position.y = 3.35;
  craft.add(flame);
  group.add(craft);

  const balloon = {
    group,
    craft,
    position: craft.position,
    home: { x, z },
    flying: false,
    /** Deixa o balão pousado em `x`, `z`. */
    park(px, pz) {
      craft.position.set(px, heightAt(px, pz), pz);
      craft.rotation.set(0, 0, 0);
      balloon.flying = false;
    },
    update(time, night) {
      flame.visible = balloon.flying;
      flame.scale.set(1, 0.75 + Math.sin(time * 23) * 0.15 + Math.sin(time * 9) * 0.15, 1);
      // De noite o balão acende-se por dentro, como uma lanterna.
      cloth.material.emissive.set('#ff9b52').multiplyScalar(night * (balloon.flying ? 0.32 : 0.12));
      if (!balloon.flying) craft.rotation.z = Math.sin(time * 0.7) * 0.012;
    },
  };
  cloth.material = solid.clone();
  cloth.material.onBeforeCompile = solid.onBeforeCompile;
  cloth.material.customProgramCacheKey = solid.customProgramCacheKey;
  balloon.park(x, z);
  return balloon;
}
