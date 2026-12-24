import * as THREE from 'three';
import { FRESH_LEVEL, PLACES } from './layout.js';
import { Builder } from './builder.js';
import { solidMaterial } from './materials.js';

const WINDOW = '#ffdf9a';
const DOOR_Y = 1.15;
const WOOD = '#8a5f42';
const WOOD_DARK = '#5e4031';

/** Telhado curvo de duas águas, com a palha a descer em sino. */
function sweptRoof(width, depth, height, thickness = 0.22) {
  const across = 16;
  const along = 10;
  const positions = [];
  const point = (i, j, lift) => {
    const u = (i / across) * 2 - 1;
    const v = (j / along) * 2 - 1;
    const sag = 0.28 * (1 - v * v);
    const y = height * (1 - Math.pow(Math.abs(u), 1.25)) + Math.pow(Math.abs(u), 5) * 0.32 - sag * (1 - Math.abs(u)) + lift;
    return [(u * width) / 2, y, (v * depth) / 2 * (1 + 0.06 * (1 - Math.abs(u)))];
  };
  const quad = (a, b, c, d) => positions.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i < across; i++) {
    for (let j = 0; j < along; j++) {
      quad(point(i, j, thickness), point(i, j + 1, thickness), point(i + 1, j + 1, thickness), point(i + 1, j, thickness));
      quad(point(i, j, 0), point(i + 1, j, 0), point(i + 1, j + 1, 0), point(i, j + 1, 0));
    }
    quad(point(i, along, 0), point(i + 1, along, 0), point(i + 1, along, thickness), point(i, along, thickness));
    quad(point(i, 0, 0), point(i, 0, thickness), point(i + 1, 0, thickness), point(i + 1, 0, 0));
  }
  for (let j = 0; j < along; j++) {
    quad(point(0, j, 0), point(0, j + 1, 0), point(0, j + 1, thickness), point(0, j, thickness));
    quad(point(across, j, 0), point(across, j, thickness), point(across, j + 1, thickness), point(across, j + 1, 0));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** Parede de empena: um triângulo curvo que fecha o telhado por dentro. */
function gable(width, height, depth) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  for (let i = 0; i <= 16; i++) {
    const u = (i / 16) * 2 - 1;
    shape.lineTo((u * width) / 2, height * (1 - Math.pow(Math.abs(u), 1.25)));
  }
  shape.lineTo(width / 2, 0);
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2);
}

function roundWindow(b, r, options) {
  const { x, y, z, ry = 0 } = options;
  const out = (d) => ({ x: x + Math.sin(ry) * d, y, z: z + Math.cos(ry) * d, ry });
  b.add(new THREE.CircleGeometry(r, 24), WINDOW, { ...out(0.05), glow: true });
  b.add(new THREE.TorusGeometry(r, 0.07, 8, 24), WOOD_DARK, out(0.05));
  b.box(r * 2, 0.05, 0.05, WOOD_DARK, out(0.07));
  b.box(0.05, r * 2, 0.05, WOOD_DARK, out(0.07));
}

export function roundDoor(b, { x, y, z, color, ry = 0, r = 1.05 }) {
  const out = (d, dx = 0, dy = 0) => ({
    x: x + Math.sin(ry) * d + Math.cos(ry) * dx,
    y: y + dy,
    z: z + Math.cos(ry) * d - Math.sin(ry) * dx,
    ry,
  });
  // Funda, para chegar à parede mesmo quando ela é curva.
  b.add(new THREE.CylinderGeometry(r, r, 0.7, 30).rotateX(Math.PI / 2), color, out(-0.25));
  b.add(new THREE.TorusGeometry(r, 0.12, 10, 30), WOOD_DARK, out(0.07));
  for (const dx of [-0.5, 0, 0.5]) b.box(0.035, r * 1.68, 0.02, WOOD_DARK, out(0.105, dx * r));
  b.ball(0.07, '#f2c14e', out(0.16, r * 0.62));
}

function flowerBox(b, { x, y, z, width = 1.2 }) {
  b.box(width, 0.24, 0.28, WOOD, { x, y, z });
  const colors = ['#ff6f91', '#ffc75f', '#ffffff', '#ff9671'];
  for (let i = 0; i < 7; i++) {
    const dx = (i / 6 - 0.5) * (width - 0.2);
    b.ball(0.13, '#5b9b48', { x: x + dx, y: y + 0.16, z: z + (i % 2) * 0.08 - 0.03, sides: 8 });
    b.ball(0.075, colors[i % 4], { x: x + dx + 0.02, y: y + 0.29, z: z + 0.07 - (i % 2) * 0.09, sides: 7 });
  }
}

/** Caixa de cartão aberta, com as abas para fora. */
function cardboardBox(b, x, y, z, w) {
  const h = w * 0.62;
  const card = '#c99a63';
  b.box(w, 0.04, w, '#a97c4c', { x, y: y + 0.02, z, radius: 0.01 });
  for (const [side, ry] of [[1, 0], [1, Math.PI / 2], [1, Math.PI], [1, -Math.PI / 2]]) {
    const out = (d) => ({ x: x + Math.sin(ry) * d * side, z: z + Math.cos(ry) * d * side, ry });
    b.box(w, h, 0.035, card, { ...out(w / 2), y: y + h / 2, top: '#d9ae78', radius: 0.01 });
    b.box(w * 0.94, 0.03, w * 0.42, '#dcb480', { ...out(w * 0.69), y: y + h - 0.07, rx: 0.42, radius: 0.01 });
  }
  b.add(new THREE.TorusGeometry(w * 0.3, 0.09, 8, 20).rotateX(Math.PI / 2), '#f3e2c4', { x, y: y + 0.1, z });
}

export function yarnBall(b, x, y, z, r, colors, strands) {
  b.ball(r * 0.96, colors[0], { x, y, z, sides: 24 });
  for (let i = 0; i < strands; i++) {
    const tilt = i * 2.4;
    b.add(new THREE.TorusGeometry(r * (0.97 + (i % 3) * 0.015), r * 0.045, 4, 30), colors[i % colors.length], {
      x: x + Math.sin(i * 5.1) * r * 0.04,
      y: y + Math.cos(i * 3.7) * r * 0.04,
      z,
      rx: Math.sin(tilt) * 1.5,
      ry: i * 1.13,
    });
  }
}

export function createBuildings(terrain, rng, colliders, decks) {
  const b = new Builder();
  const ground = terrain.groundHeightAt;
  const group = new THREE.Group();
  group.name = 'construcoes';
  const solid = solidMaterial();
  solid.side = THREE.DoubleSide;
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  const lamps = [];
  const board = { x: PLACES.praca.x - 4.6, z: PLACES.praca.z + 3.2, yaw: 2.1 };
  const novelo = new THREE.Group();
  const strands = new THREE.Group();
  const glowing = { uGlow: { value: 0 }, uFaded: { value: 0 } };
  const wool = new THREE.MeshLambertMaterial({ vertexColors: true });
  wool.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, glowing);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uGlow, uFaded;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.4))) + vec3(0.2, 0.15, 0.14), uFaded * 0.7);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.75, 0.55) * uGlow;');
  };
  // `h` só nos grandes: é a altura que a câmara tem de respeitar.
  const block = (x, z, r, h) => colliders.push({ x, z, r, h });
  const blockBox = (x, z, hw, hd, yaw = 0, h) => colliders.push({ x, z, hw, hd, yaw, h });

  // A casa: o telhado tem duas orelhas de gato.
  {
    const { x, z } = PLACES.casa;
    const y = ground(x, z);
    b.at(x, y, z);
    b.box(7.3, 0.7, 6.3, '#a59d98', { y: 0.05, radius: 0.15 });
    b.box(6.8, 2.9, 5.8, '#f6e6c8', { y: 1.7, top: '#fff5e0', radius: 0.12 });
    for (const [px, pz] of [[-3.4, 2.9], [3.4, 2.9], [-3.4, -2.9], [3.4, -2.9]]) b.box(0.26, 3, 0.26, WOOD, { x: px, y: 1.75, z: pz });
    for (const pz of [2.92, -2.92]) b.box(6.9, 0.22, 0.2, WOOD, { y: 3.12, z: pz });
    for (const pz of [2.75, -2.75]) b.add(gable(6.7, 3.1, 0.2), '#f6e6c8', { y: 3.1, z: pz, top: '#fff5e0' });
    b.add(sweptRoof(8.9, 7.3, 3.7), '#c4553d', { y: 2.75, top: '#ee8a55' });
    for (const side of [-1, 1]) {
      b.add(new THREE.ConeGeometry(0.85, 1.5, 24), '#e27a4c', { x: side * 1.6, y: 6.3, z: 2.2, rz: -side * 0.32, s: [1, 1, 0.55], top: '#f39a63' });
      b.add(new THREE.ConeGeometry(0.5, 0.95, 20), '#ffb7ad', { x: side * 1.58, y: 6.22, z: 2.5, rz: -side * 0.32, s: [1, 1, 0.45] });
    }
    roundDoor(b, { x: 0, y: 1.5, z: 2.9, color: '#3f8f8a' });
    roundWindow(b, 0.58, { x: -2.15, y: 1.95, z: 2.9 });
    roundWindow(b, 0.58, { x: 2.15, y: 1.95, z: 2.9 });
    roundWindow(b, 0.5, { x: 0, y: 4.35, z: 2.86 });
    roundWindow(b, 0.6, { x: 3.4, y: 1.9, z: 0, ry: Math.PI / 2 });
    roundWindow(b, 0.6, { x: -3.4, y: 1.9, z: 0, ry: -Math.PI / 2 });
    flowerBox(b, { x: -2.15, y: 1.15, z: 3.08 });
    flowerBox(b, { x: 2.15, y: 1.15, z: 3.08 });
    b.box(0.85, 2.9, 0.85, '#a3857a', { x: 2.5, y: 5.2, z: -1.4, top: '#c7a597' });
    b.box(1.05, 0.22, 1.05, '#7d655e', { x: 2.5, y: 6.65, z: -1.4 });
    // Alpendre.
    b.box(7.2, 0.3, 2.5, '#b98a5c', { y: 0.16, z: 4.2, radius: 0.05 });
    for (let i = 0; i < 9; i++) b.box(0.03, 0.02, 2.46, WOOD_DARK, { x: -3.2 + i * 0.8, y: 0.31, z: 4.2 });
    b.box(1.8, 0.16, 0.6, '#a59d98', { y: 0.06, z: 5.7 });
    b.box(1.9, 0.07, 0.75, '#e4a853', { y: 0.33, z: 3.7, radius: 0.03 });
    // Cama do gatinho, taça e a caixa onde ele aparece.
    b.add(new THREE.TorusGeometry(0.42, 0.15, 10, 28).rotateX(Math.PI / 2), '#6fa8c9', { x: -2.7, y: 0.45, z: 4.4 });
    b.cylinder(0.42, 0.42, 0.12, '#fff3dc', { x: -2.7, y: 0.4, z: 4.4 });
    b.cylinder(0.24, 0.19, 0.14, '#e8685f', { x: -1.5, y: 0.38, z: 4.8 });
    b.cylinder(0.19, 0.19, 0.02, '#7c4a33', { x: -1.5, y: 0.45, z: 4.8 });
    cardboardBox(b, 2.4, 0.31, 4.4, 0.85);
    colliders.push({ x: x + 2.4, z: z + 4.4, r: 0.62 });
    b.tube([[1.75, 0.34, 5.1], [2.0, 0.35, 5.25], [2.3, 0.36, 5.1], [2.42, 0.6, 4.95], [2.44, 0.9, 4.82], [2.5, 0.6, 4.6]], 0.025, '#5bb0c4');
    yarnBall(b, 2.95, 0.5, 5.05, 0.19, ['#f06a7a', '#ff8d95'], 7);
    yarnBall(b, 1.75, 0.46, 5.1, 0.15, ['#5bb0c4', '#86d0de'], 7);
    decks.push({ x, z: z + 4.2, yaw: 0, hw: 3.6, hl: 1.25, height: () => y + 0.335 });
    blockBox(x, z, 3.65, 3.15, 0, 7.2);
    lamps.push([x - 1.35, y + 2.45, z + 3.2], [x + 1.35, y + 2.45, z + 3.2]);
  }

  // Vizinho 1: uma casa-cogumelo.
  {
    const { x, z } = PLACES.vizinho1;
    b.at(x, ground(x, z), z, 1.9);
    b.lathe([[2.1, -0.2], [2.0, 0.6], [1.7, 1.8], [1.75, 3]], '#efe2cc', { top: '#fffaf0' });
    b.lathe([[1.6, 2.7], [3.5, 2.55], [3.75, 3.0], [3.1, 4.4], [1.6, 5.5], [0.01, 5.8]], '#cf3f45', { top: '#f0655c' });
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4;
      const t = 0.15 + (i / 11) * 0.8;
      const r = 3.45 * Math.sqrt(t);
      const y = 3.15 + 2.6 * Math.sqrt(1 - Math.min(0.99, (r / 3.8) ** 2));
      b.ball(0.36 + (i % 3) * 0.1, '#fff6e8', { x: Math.cos(a) * r, y: y - 0.1, z: Math.sin(a) * r, s: [1, 0.6, 1] });
    }
    roundDoor(b, { x: 0, y: DOOR_Y, z: 2.16, color: '#d98a3d' });
    roundWindow(b, 0.38, { x: 1.62, y: 1.9, z: 0.62, ry: 1.2 });
    roundWindow(b, 0.38, { x: -1.62, y: 1.9, z: 0.62, ry: -1.2 });
    block(x, z, 2.25, 6);
  }

  // Vizinho 2: um bule de chá gigante, com fumo a sair do bico.
  {
    const { x, z } = PLACES.vizinho2;
    b.at(x, ground(x, z), z, -2.6);
    b.lathe([[1.7, -0.1], [2.6, 0.7], [2.95, 2], [2.4, 3.3], [1.4, 3.8]], '#4f9fb5', { top: '#a5dbe0' });
    b.lathe([[1.6, 3.7], [1.4, 4.1], [0.6, 4.5], [0.01, 4.6]], '#f4f0e2');
    b.ball(0.32, '#f2b84b', { y: 4.8 });
    b.add(new THREE.TorusGeometry(2.72, 0.09, 8, 40).rotateX(Math.PI / 2), '#f4f0e2', { y: 2.75 });
    b.add(new THREE.TorusGeometry(2.92, 0.09, 8, 40).rotateX(Math.PI / 2), '#f4f0e2', { y: 1.5 });
    b.tube([[2.6, 1.5, 0], [3.6, 1.9, 0], [4.0, 3.0, 0], [4.6, 3.7, 0]], 0.38, '#5fadbf', { sides: 14, steps: 24 });
    b.add(new THREE.TorusGeometry(1.05, 0.2, 10, 24, Math.PI * 1.2).rotateZ(Math.PI * 0.4), '#f4f0e2', { x: -2.8, y: 2.2 });
    roundDoor(b, { x: 0, y: DOOR_Y, z: 2.98, color: '#e5735c' });
    roundWindow(b, 0.45, { x: 1.75, y: 2.2, z: 2.28, ry: 0.65 });
    roundWindow(b, 0.45, { x: -1.75, y: 2.2, z: 2.28, ry: -0.65 });
    block(x, z, 2.95, 5.2);
  }

  // Um toco de árvore com telhado de folhas.
  {
    const { x, z } = PLACES.toco;
    b.at(x, ground(x, z), z, 0.5);
    b.lathe([[3.1, -0.3], [2.3, 0.5], [2.05, 1.8], [2.2, 3.4]], '#7a543b', { top: '#a97c56' });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3;
      if (Math.sin(a) > 0.75) continue;
      b.tube([[Math.cos(a) * 3.7, -0.25, Math.sin(a) * 3.7], [Math.cos(a) * 2.6, 0.35, Math.sin(a) * 2.6], [Math.cos(a) * 2.05, 1.8, Math.sin(a) * 2.05], [Math.cos(a) * 2.15, 3.3, Math.sin(a) * 2.15]], 0.24, '#6b4833', { top: '#93694a' });
    }
    b.add(new THREE.ConeGeometry(3.3, 2.2, 28, 5), '#3f7a43', { y: 4.4, top: '#8cc152' });
    b.add(new THREE.ConeGeometry(2.3, 1.7, 28, 4), '#579a49', { y: 5.4, rz: 0.06, top: '#b1d765' });
    b.tube([[0, 6, 0], [0.1, 6.6, 0], [0.5, 7, 0.1]], 0.09, '#6b4833');
    b.ball(0.35, '#a7d35a', { x: 0.8, y: 7.05, z: 0.1, s: [1.3, 0.35, 0.8] });
    roundDoor(b, { x: 0, y: DOOR_Y, z: 2.32, color: '#7d5aa6' });
    roundWindow(b, 0.42, { x: 1.5, y: 2.3, z: 1.5, ry: 0.78 });
    roundWindow(b, 0.42, { x: -1.5, y: 2.3, z: 1.5, ry: -0.78 });
    block(x, z, 2.9, 6.5);
  }

  // Praça: o novelo gigante que dá nome à ilha, e a banca.
  {
    const { x, z } = PLACES.praca;
    const y = ground(x, z);
    b.at(x, y, z);
    for (let ring = 0; ring < 4; ring++) {
      const count = 9 + ring * 7;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + ring * 0.4;
        const r = 2.2 + ring * 1.05;
        b.cylinder(0.43, 0.46, 0.14, ['#cdbfae', '#bfb0a2', '#d9cdbb'][(i + ring) % 3], { x: Math.cos(a) * r, y: 0.01, z: Math.sin(a) * r, sides: 9, s: [1.05, 1, 0.9], ry: i });
      }
    }
    b.cylinder(1.5, 1.7, 0.45, '#a59d98', { y: 0.2, sides: 28, top: '#c9c1b9' });
    novelo.position.set(x, y + 0.4, z);
    const n = new Builder();
    yarnBall(n, 0, 1.4, 0, 1.45, ['#e8506a', '#f5788a', '#d93f5d', '#ff97a2'], 58);
    // Os fios não fazem sombra: basta uma bola lisa lá dentro.
    const threads = n.build(wool);
    for (const mesh of threads.children) mesh.castShadow = false;
    const core = new Builder().ball(1.42, '#d93f5d', { y: 1.4, sides: 20 }).build(wool);
    novelo.add(threads, core);
    // Voltas de fio caídas à volta, que só se veem enquanto ele está desfeito.
    const loose = new Builder();
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4;
      loose.add(new THREE.TorusGeometry(0.4 + (i % 4) * 0.13, 0.055, 5, 26).rotateX(Math.PI / 2), i % 2 ? '#e8506a' : '#f5788a', {
        x: Math.cos(a) * (1.1 + (i % 3) * 0.45), y: 0.06 + (i % 3) * 0.05, z: Math.sin(a) * (1.1 + (i % 3) * 0.45), rx: Math.sin(i * 3) * 0.12, s: [1.2, 1, 0.8], ry: i,
      });
    }
    strands.position.set(x, y + 0.42, z);
    strands.add(loose.build(wool));
    group.add(novelo, strands);
    lamps.push([x, y + 4, z]);
    block(x, z, 1.8, 3.4);

    // O fio solto vai do novelo até ao cesto no alpendre.
    const thread = [[0.9, 0.5, -1.1], [1.6, 0, -2.6], [0.4, 0, -4.6], [-1.6, 0, -6.4], [-0.6, 0, -8.6], [-2.4, 0, -10.8], [-3.6, 0, -12.4]];
    b.at(0, 0, 0).tube(thread.map(([dx, dy, dz], i) => [x + dx, (i ? ground(x + dx, z + dz) + 0.1 : y + dy), z + dz]), 0.05, '#e8506a', { steps: 70 });

    b.at(x + 4.6, ground(x + 4.6, z + 2.6), z + 2.6, -1.9);
    b.box(2.8, 0.95, 1, '#a8744a', { y: 0.48 });
    b.box(3, 0.1, 1.2, '#d9a56c', { y: 1 });
    for (const [px, pz] of [[-1.35, -0.5], [1.35, -0.5], [-1.35, 0.5], [1.35, 0.5]]) b.cylinder(0.06, 0.06, 2.6, WOOD, { x: px, y: 1.3, z: pz });
    for (let i = 0; i < 8; i++) b.add(new THREE.CylinderGeometry(1.05, 1.05, 0.4, 12, 1, false, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), i % 2 ? '#fff4e0' : '#f0944d', { x: -1.4 + i * 0.4, y: 2.45, s: [1, 0.55, 0.95] });
    for (let i = 0; i < 9; i++) b.ball(0.13, ['#e2503f', '#f4b53d', '#7db54a'][Math.floor(i / 3)], { x: -1.1 + (i % 3) * 0.24 + Math.floor(i / 3) * 0.85, y: 1.16, z: 0.12 + (i % 2) * 0.16, sides: 10 });
    blockBox(x + 4.6, z + 2.6, 1.5, 0.65, -1.9);

    // Quadro da ilha: cortiça com papéis, debaixo de um telhadinho.
    b.at(board.x, ground(board.x, board.z), board.z, board.yaw);
    for (const side of [-1, 1]) b.cylinder(0.07, 0.09, 2.35, WOOD, { x: side * 0.98, y: 1.17, sides: 9 });
    b.box(1.9, 1.15, 0.1, '#8a5a38', { y: 1.42 });
    b.box(1.74, 0.99, 0.04, '#d3a066', { y: 1.42, z: 0.055 });
    for (const side of [-1, 1]) b.box(2.5, 0.08, 0.5, '#d1495b', { y: 2.38, z: side * 0.2, rx: side * 0.6, top: '#ef7b86' });
    [['#fff7e6', -0.58, 1.6, 0.06], ['#ffd9e2', -0.12, 1.66, -0.08], ['#d8f0ee', 0.38, 1.58, 0.05], ['#fff0b8', -0.42, 1.2, -0.05], ['#fff7e6', 0.1, 1.2, 0.07], ['#e6dcff', 0.58, 1.22, -0.06]].forEach(([paper, px, py, tilt], i) => {
      b.box(0.34, 0.36, 0.012, paper, { x: px, y: py, z: 0.085, rz: tilt });
      b.ball(0.03, ['#e2503f', '#3d8bd4', '#f4b53d'][i % 3], { x: px, y: py + 0.14, z: 0.1, sides: 8 });
      for (let k = 0; k < 3; k++) b.box(0.2 - k * 0.04, 0.018, 0.012, '#8c7a6c', { x: px, y: py + 0.05 - k * 0.07, z: 0.09, rz: tilt });
    });
    blockBox(board.x, board.z, 1.1, 0.2, board.yaw);
  }

  // Horta: cerca e espantalho. Os canteiros são do jogo (src/items/garden.js).
  {
    const { x, z } = PLACES.horta;
    b.at(x, ground(x, z), z);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      if (Math.abs(a - Math.PI * 0.6) < 0.3) continue;
      const px = Math.cos(a) * 4.7;
      const pz = Math.sin(a) * 4;
      b.box(0.16, 0.95, 0.1, '#f3e6cf', { x: px, y: 0.42, z: pz, ry: -a + Math.PI / 2, radius: 0.04 });
      block(x + px, z + pz, 0.35);
    }
    b.at(x - 1.2, ground(x - 1.2, z - 3), z - 3, 0.3);
    b.cylinder(0.05, 0.05, 2, WOOD, { x: 0, y: 1, z: 0 });
    b.cylinder(0.04, 0.04, 1.5, WOOD, { x: 0, y: 1.35, z: 0, rz: Math.PI / 2 });
    b.lathe([[0.42, 0.7], [0.3, 1.2], [0.14, 1.6]], '#4e86b8', { s: [1, 1, 0.7] });
    b.ball(0.26, '#f3d9a0', { y: 1.85 });
    b.cylinder(0.5, 0.5, 0.04, '#d9a441', { y: 2.02 });
    b.lathe([[0.29, 2.02], [0.26, 2.25], [0.01, 2.36]], '#d9a441');
  }

  // Pontes: onde um caminho passa por cima do rio.
  const bridge = (from, to, width) => {
    const dx = to[0] - from[0];
    const dz = to[1] - from[1];
    const length = Math.hypot(dx, dz);
    const yaw = Math.atan2(dx, dz);
    const [h0, h1] = [ground(...from) + 0.06, ground(...to) + 0.06];
    const height = (t) => h0 + (h1 - h0) * t + Math.sin(Math.PI * t) * 0.75;
    b.at(from[0], 0, from[1], yaw);
    const planks = Math.round(length / 0.36);
    for (let i = 0; i < planks; i++) {
      const t = (i + 0.5) / planks;
      const pitch = -Math.atan2(height(t + 0.01) - height(t - 0.01), length * 0.02);
      b.box(width, 0.12, 0.33, i % 3 ? '#b98a5c' : '#a87a4f', { y: height(t) - 0.06, z: t * length, rx: pitch, radius: 0.03 });
    }
    for (const side of [-1, 1]) {
      const rail = Array.from({ length: 9 }, (_, i) => [side * (width / 2 - 0.08), height(i / 8) + 0.9, (i / 8) * length]);
      b.tube(rail, 0.06, WOOD_DARK, { steps: 24 });
      for (const [px, py, pz] of rail) b.cylinder(0.06, 0.07, 1.1, WOOD, { x: px, y: py - 0.45, z: pz, sides: 8 });
      for (let i = 0; i <= 8; i++) {
        const [px, , pz] = rail[i];
        const sin = Math.sin(yaw);
        const cos = Math.cos(yaw);
        block(from[0] + px * cos + pz * sin, from[1] - px * sin + pz * cos, 0.14);
      }
    }
    decks.push({ x: (from[0] + to[0]) / 2, z: (from[1] + to[1]) / 2, yaw, hw: width / 2, hl: length / 2, height });
  };
  for (const path of terrain.paths.slice(0, 2)) {
    let crossing = 0;
    path.forEach(([px, pz], i) => {
      const [qx, qz] = path[crossing];
      if (terrain.riverDistance(px, pz) < terrain.riverDistance(qx, qz)) crossing = i;
    });
    let start = crossing;
    let end = crossing;
    while (ground(...path[start]) < FRESH_LEVEL + 0.9 && start > 0) start--;
    while (ground(...path[end]) < FRESH_LEVEL + 0.9 && end < path.length - 1) end++;
    bridge(path[start], path[end], 2.4);
  }

  // Cais de pesca na praia e um mais pequeno na lagoa.
  const pier = (x, z, yaw, length, level, width) => {
    b.at(x, 0, z, yaw);
    for (let i = 0; i < length / 0.42; i++) b.box(width, 0.1, 0.38, i % 3 ? '#c39a6c' : '#ad8458', { y: level - 0.05, z: i * 0.42, radius: 0.03, ry: Math.sin(i * 7) * 0.02 });
    for (let i = 0; i <= length; i += 3) for (const side of [-1, 1]) b.cylinder(0.12, 0.14, 4.4, WOOD_DARK, { x: side * (width / 2), y: level - 1.6, z: i, sides: 10 });
    decks.push({ x: x + Math.sin(yaw) * length / 2, z: z + Math.cos(yaw) * length / 2, yaw, hw: width / 2, hl: length / 2 + 0.2, height: () => level });
  };
  let shore = 70;
  while (ground(10, shore) > 0.95 && shore < 100) shore += 0.5;
  pier(10, shore - 1, 0, 17, 1.05, 2.6);
  const cais = { x: 10, z: shore + 14 };
  pier(PLACES.lagoa.x - 1.5, PLACES.lagoa.z - 15.5, 0, 7.5, 1.75, 1.8);

  // Farol, onde vive o vizinho 3.
  const beacon = new THREE.Group();
  {
    const { x, z } = PLACES.farol;
    const y = ground(x, z);
    b.at(x, y, z, -2.2);
    b.lathe([[2.4, -0.4], [2.0, 1.2], [1.6, 5], [1.35, 9]], '#fff6ea');
    for (const [h, r] of [[2.2, 1.93], [5.0, 1.64], [7.6, 1.45]]) b.cylinder(r - 0.06, r, 1.1, '#e4604e', { y: h, sides: 28 });
    b.cylinder(1.9, 1.6, 0.3, WOOD_DARK, { y: 9.1, sides: 28 });
    b.add(new THREE.TorusGeometry(1.8, 0.05, 6, 28).rotateX(Math.PI / 2), WOOD_DARK, { y: 9.95 });
    for (let i = 0; i < 12; i++) b.cylinder(0.035, 0.035, 0.8, WOOD_DARK, { x: Math.cos(i * 0.5236) * 1.8, y: 9.6, z: Math.sin(i * 0.5236) * 1.8, sides: 6 });
    b.cylinder(0.85, 0.85, 1.5, '#fff0b8', { y: 10, glow: true });
    b.lathe([[1.2, 10.7], [0.9, 11.4], [0.01, 12]], '#e4604e');
    b.ball(0.16, '#f2c14e', { y: 12.1 });
    roundDoor(b, { x: 0, y: DOOR_Y, z: 2.08, color: '#3f6f9a' });
    block(x, z, 2.35, 12.3);

    const beam = new THREE.Mesh(
      new THREE.ConeGeometry(4.5, 60, 24, 1, true).rotateX(-Math.PI / 2).translate(0, 0, 30),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { uPower: { value: 0 } },
        vertexShader: 'varying float vAlong; void main() { vAlong = position.z / 60.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'varying float vAlong; uniform float uPower; void main() { gl_FragColor = vec4(vec3(1.0, 0.9, 0.6) * pow(1.0 - vAlong, 2.0) * 0.22 * uPower, 1.0); }',
      }),
    );
    beacon.add(beam);
    beacon.position.set(x, y + 10, z);
    beacon.userData.beam = beam;
    group.add(beacon);
  }

  // Moinho: as velas rodam, por isso ficam numa malha à parte.
  const sails = new THREE.Group();
  {
    const { x, z } = PLACES.moinho;
    const y = ground(x, z);
    const yaw = 0.35;
    b.at(x, y, z, yaw);
    b.lathe([[2.6, -0.4], [2.35, 0.8], [1.9, 3.6], [1.7, 5.2]], '#f3e3c6', { top: '#fff8e8' });
    b.lathe([[2.15, 5.1], [1.8, 6], [0.8, 7], [0.01, 7.3]], '#6d5aa8', { top: '#9d86d9' });
    roundDoor(b, { x: 0, y: DOOR_Y, z: 2.3, color: '#6d5aa8' });
    roundWindow(b, 0.38, { x: 0, y: 3.3, z: 1.95 });
    b.cylinder(0.16, 0.16, 1.3, WOOD_DARK, { y: 5.5, z: 2.1, rx: Math.PI / 2 });
    block(x, z, 2.55, 7.5);

    const s = new Builder();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const out = (r, side = 0) => ({ x: Math.cos(a) * r - Math.sin(a) * side, y: Math.sin(a) * r + Math.cos(a) * side, rz: a });
      s.box(4.4, 0.13, 0.1, WOOD, out(2.2));
      s.box(3.1, 1.05, 0.04, ['#ffd9a0', '#ffc2cf', '#c9e6f2', '#d9ecb4'][i], out(2.8, 0.55));
    }
    s.ball(0.28, WOOD_DARK, {});
    sails.add(s.build(solid, glow));
    sails.position.set(x + Math.sin(yaw) * 2.75, y + 5.5, z + Math.cos(yaw) * 2.75);
    sails.rotation.y = yaw;
    group.add(sails);
  }

  // Clareira do pinhal: roda de cogumelos gigantes que brilham de noite.
  {
    const { x, z } = PLACES.clareira;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const r = 5.4 + Math.sin(i * 5) * 0.6;
      const [px, pz] = [x + Math.cos(a) * r, z + Math.sin(a) * r];
      if (terrain.pathDistance(px, pz) < 1.6) continue;
      const size = 0.7 + ((i * 7) % 5) * 0.22;
      b.at(px, ground(px, pz), pz, i);
      b.lathe([[0.2, -0.1], [0.14, 0.7], [0.17, 1.3]], '#efe7da', { s: size });
      b.lathe([[0.1, 1.15], [0.8, 1.1], [0.72, 1.45], [0.35, 1.75], [0.01, 1.82]], '#3f7f9a', { top: '#7fd0d8', s: size });
      b.add(new THREE.CircleGeometry(0.7, 22).rotateX(Math.PI / 2), '#a8fff0', { y: 1.09 * size, s: size, glow: true });
      // Pintas no chapéu, que são o que se vê de longe à noite.
      for (let n = 0; n < 9; n++) {
        const around = n * 2.4;
        const down = 0.25 + (n / 9) * 0.95;
        const r = Math.sin(down) * 0.79;
        b.ball(0.05 + (n % 3) * 0.022, '#a8fff0', { x: Math.cos(around) * r * size, y: (1.13 + Math.cos(down) * 0.68) * size, z: Math.sin(around) * r * size, s: size, sides: 8, glow: true });
      }
      block(px, pz, 0.3 * size);
    }
    b.at(x, ground(x, z), z);
    b.cylinder(0.9, 1.05, 0.5, '#7a543b', { y: 0.2, sides: 20 });
    b.cylinder(0.84, 0.84, 0.02, '#d9ab75', { y: 0.46, sides: 20 });
    block(x, z, 1.05);
  }

  // Candeeiros ao longo dos caminhos.
  for (const path of terrain.paths) {
    for (let i = 5; i < path.length - 3; i += 10) {
      const side = (i / 5) % 4 < 2 ? 1 : -1;
      const [ax, az] = path[i];
      const [bx, bz] = path[i + 1];
      const length = Math.hypot(bx - ax, bz - az);
      const x = ax - ((bz - az) / length) * 1.9 * side;
      const z = az + ((bx - ax) / length) * 1.9 * side;
      const y = ground(x, z);
      if (terrain.riverDistance(x, z) < 1.5 || y < 1.1 || terrain.pathDistance(x, z) < 1.4) continue;
      if (Math.hypot(x - PLACES.praca.x, z - PLACES.praca.z) < 5.5) continue;
      b.at(x, y, z, Math.atan2(ax - x, az - z));
      b.cylinder(0.05, 0.09, 2.3, WOOD_DARK, { y: 1.1, sides: 8 });
      b.tube([[0, 2.2, 0], [0, 2.55, 0.12], [0, 2.5, 0.45]], 0.04, WOOD_DARK, { steps: 6, sides: 5 });
      b.ball(0.19, '#ffd88a', { y: 2.22, z: 0.45, glow: true, sides: 12 });
      b.lathe([[0.24, 2.32], [0.16, 2.44], [0.01, 2.5]], '#e8506a', { z: 0.45, sides: 12, detail: 4 });
      block(x, z, 0.16);
      lamps.push([x + ((ax - x) / 1.9) * 0.45, y + 2.2, z + ((az - z) / 1.9) * 0.45]);
    }
  }

  group.add(b.build(solid, glow));

  // Só há quatro luzes a sério: mudam-se para os candeeiros mais próximos de quem joga.
  const lights = Array.from({ length: 4 }, () => {
    const light = new THREE.PointLight('#ffc070', 0, 11, 1.6);
    group.add(light);
    return light;
  });

  function update(dt, time, night, position, warmth) {
    novelo.scale.setScalar(0.5 + warmth * 0.5);
    strands.visible = warmth < 0.95;
    strands.scale.set(1, 1 - warmth, 1);
    glowing.uFaded.value = 1 - warmth;
    glowing.uGlow.value = warmth * night * (0.55 + Math.sin(time * 1.4) * 0.08);
    sails.rotation.z = time * 0.45;
    beacon.rotation.y = time * 0.5;
    beacon.visible = night > 0.05;
    beacon.userData.beam.material.uniforms.uPower.value = night;
    glow.color.setScalar(0.62 + night * 0.75);
    const nearest = lamps
      .map((lamp) => ({ lamp, d: (lamp[0] - position.x) ** 2 + (lamp[2] - position.z) ** 2 }))
      .sort((a, c) => a.d - c.d);
    lights.forEach((light, i) => {
      const { lamp, d } = nearest[i];
      light.position.set(...lamp);
      // Apaga-se ao longe, para não se notar quando muda de candeeiro.
      light.intensity = night * 9 * THREE.MathUtils.smoothstep(34 - Math.sqrt(d), 0, 10);
    });
  }

  const smoke = [
    [PLACES.casa.x + 2.5, ground(PLACES.casa.x, PLACES.casa.z) + 6.8, PLACES.casa.z - 1.4],
    [PLACES.vizinho2.x + Math.cos(-2.6) * 4.6, ground(PLACES.vizinho2.x, PLACES.vizinho2.z) + 3.8, PLACES.vizinho2.z - Math.sin(-2.6) * 4.6],
  ];
  return { group, update, cais, board, smoke, lamps };
}
