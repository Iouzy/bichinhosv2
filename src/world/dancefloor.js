import * as THREE from 'three';
import { Builder } from './builder.js';
import { PLACES } from './layout.js';
import { solidMaterial } from './materials.js';

export const SIDE = 3; // mosaicos por lado
const TILE = 1.5;
const RISE = 0.12;
const DOTS = 26;
const COLORS = ['#ff5f8f', '#ffb13d', '#ffe45c', '#5fe0a0', '#ffffff', '#55c8ff', '#8f7bff', '#ff7fe0', '#ff8a5c'];
const PLUM = '#4a3558';
const CHROME = '#dfe6ea';

/** Pista de dança ao ar livre: nove mosaicos que acendem, duas colunas de som e uma bola de espelhos. */
export function createDancefloor(terrain, colliders, decks) {
  const { x, z, yaw } = PLACES.pista;
  const y = terrain.groundHeightAt(x, z);
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const toWorld = (px, pz) => ({ x: x + cos * px + sin * pz, z: z - sin * px + cos * pz });
  const half = (SIDE * TILE) / 2;

  const group = new THREE.Group();
  group.name = 'pista';
  group.position.set(x, y, z);
  group.rotation.y = yaw;
  const solid = solidMaterial({ snowy: false });
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true });

  const b = new Builder();
  b.box(half * 2 + 0.5, 0.3, half * 2 + 0.5, PLUM, { y: RISE - 0.17, radius: 0.08, top: '#6a4d7c' });
  for (const s of [-1, 1]) {
    // Colunas de som, viradas para a pista.
    const px = s * (half + 1.1);
    b.box(0.95, 1.7, 0.8, '#e85d8a', { x: px, y: 0.85, z: -half + 0.1, ry: s * -0.5, radius: 0.1, top: '#ff93b4' });
    for (const [cy, r] of [[0.55, 0.32], [1.22, 0.21]]) {
      const [fx, fz] = [px + Math.sin(s * -0.5) * 0.41, -half + 0.1 + Math.cos(0.5) * 0.41];
      b.add(new THREE.CylinderGeometry(r, r, 0.05, 24).rotateX(Math.PI / 2), '#2f2638', { x: fx, y: cy, z: fz, ry: s * -0.5 });
      b.add(new THREE.TorusGeometry(r, 0.03, 8, 26), '#8ff5e0', { x: fx, y: cy, z: fz, ry: s * -0.5, glow: true });
      b.ball(r * 0.35, CHROME, { x: fx, y: cy, z: fz, sides: 10 });
    }
    const c = toWorld(px, -half + 0.1);
    colliders.push({ x: c.x, z: c.z, r: 0.6 });
    // Postes do arco que segura a bola.
    b.cylinder(0.07, 0.1, 3.7, PLUM, { x: s * (half + 0.35), y: 1.85, sides: 10, top: '#8a6a9c' });
    const p = toWorld(s * (half + 0.35), 0);
    colliders.push({ x: p.x, z: p.z, r: 0.16 });
  }
  const arch = Array.from({ length: 13 }, (_, i) => {
    const a = (i / 12) * Math.PI;
    return [-Math.cos(a) * (half + 0.35), 3.7 + Math.sin(a) * 1.0, 0];
  });
  b.tube(arch, 0.065, PLUM, { top: '#8a6a9c' });
  arch.forEach(([ax, ay], i) => b.ball(0.085, COLORS[i % COLORS.length], { x: ax, y: ay - 0.12, glow: true, sides: 9 }));
  b.cylinder(0.012, 0.012, 0.75, CHROME, { y: 4.35, sides: 5 });
  group.add(b.build(solid, glow));

  const shape = new THREE.BoxGeometry(TILE - 0.09, 0.08, TILE - 0.09);
  const tiles = COLORS.map((color, i) => {
    const mesh = new THREE.Mesh(shape, new THREE.MeshBasicMaterial());
    mesh.position.set(((i % SIDE) - 1) * TILE, RISE, (Math.floor(i / SIDE) - 1) * TILE);
    group.add(mesh);
    return { mesh, hue: new THREE.Color(color), lit: 0 };
  });

  // Bola de espelhos: facetas viradas cada uma para seu lado.
  const facets = new THREE.IcosahedronGeometry(0.46, 4);
  const shine = [];
  for (let i = 0; i < facets.attributes.position.count / 3; i++) {
    const k = (i * 0.618034) % 1;
    const tone = new THREE.Color(k > 0.86 ? '#ffffff' : k > 0.72 ? COLORS[i % COLORS.length] : '#8d9cc0').multiplyScalar(k > 0.72 ? 1 : 0.45 + k * 0.8);
    for (let v = 0; v < 3; v++) shine.push(tone.r, tone.g, tone.b);
  }
  facets.setAttribute('color', new THREE.Float32BufferAttribute(shine, 3));
  const ball = new THREE.Mesh(facets, new THREE.MeshBasicMaterial({ vertexColors: true }));
  ball.position.y = 3.65;
  ball.castShadow = true;
  group.add(ball);

  // Pintas de luz que a bola espalha pelo chão, à noite.
  const dotMaterial = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const dots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.12, 12).rotateX(-Math.PI / 2), dotMaterial, DOTS);
  dots.frustumCulled = false;
  for (let i = 0; i < DOTS; i++) dots.setColorAt(i, new THREE.Color(COLORS[i % COLORS.length]));
  group.add(dots);

  decks.push({ x, z, yaw, hw: half + 0.25, hl: half + 0.25, height: () => y + RISE + 0.04 });

  const dummy = new THREE.Object3D();
  let time = 0;
  const floor = {
    group,
    dancing: false,
    /** Mosaico debaixo de `pos`, de 0 a 8, ou -1. A borda entre dois não conta para nenhum. */
    tileAt(pos) {
      const [dx, dz] = [pos.x - x, pos.z - z];
      const [px, pz] = [(cos * dx - sin * dz) / TILE + SIDE / 2, (sin * dx + cos * dz) / TILE + SIDE / 2];
      const [col, row] = [Math.floor(px), Math.floor(pz)];
      if (col < 0 || row < 0 || col >= SIDE || row >= SIDE) return -1;
      if (Math.abs(px - col - 0.5) > 0.4 || Math.abs(pz - row - 0.5) > 0.4) return -1;
      return row * SIDE + col;
    },
    /** Centro de um mosaico, no mundo. */
    center: (i) => toWorld(((i % SIDE) - 1) * TILE, (Math.floor(i / SIDE) - 1) * TILE),
    flash: (i) => (tiles[i].lit = 1),
    /** Com `dancing` apaga-se o vaivém das cores, para só se ver a sequência. */
    update(dt, night, position) {
      const { dancing } = floor;
      const far = Math.hypot(position.x - x, position.z - z);
      group.visible = far < 110;
      if (!group.visible) return;
      time += dt;
      ball.rotation.y = time * 0.5;
      tiles.forEach((tile, i) => {
        tile.lit = Math.max(0, tile.lit - dt * 1.9);
        const wave = dancing ? 0 : (0.5 + 0.5 * Math.sin(time * 1.8 - (i % SIDE) - Math.floor(i / SIDE) * 1.3)) ** 2;
        const base = dancing ? 0.2 : 0.42 + wave * 0.4;
        tile.mesh.material.color.copy(tile.hue).multiplyScalar(base + (1.05 - base) * Math.min(1, tile.lit * 1.6));
        tile.mesh.position.y = RISE - tile.lit * 0.02;
      });
      dotMaterial.opacity = night * 0.42;
      dots.visible = night > 0.05 && far < 45;
      if (!dots.visible) return;
      for (let i = 0; i < DOTS; i++) {
        const a = i * 1.71 + (i % 4) * 0.9 + time * 0.22;
        const r = 0.6 + ((i * 0.3819) % 1) * 4.6;
        const on = r < half * 0.98 || Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) * r < half + 0.25;
        dummy.position.set(Math.cos(a) * r, on ? RISE + 0.06 : 0.09, Math.sin(a) * r);
        dummy.scale.set(1 + r * 0.12, 1, 1);
        dummy.rotation.y = -a;
        dummy.updateMatrix();
        dots.setMatrixAt(i, dummy.matrix);
      }
      dots.instanceMatrix.needsUpdate = true;
    },
  };
  return floor;
}
