import * as THREE from 'three';
import { Builder } from './builder.js';
import { yarnBall } from './buildings.js';
import { PLACES } from './layout.js';
import { solidMaterial } from './materials.js';

// As salas ficam longe da ilha, numa fila ao longo de X. Só se desenha aquela onde se está.
const FIRST_X = 1000;
const SPACING = 60;
const HEIGHT = 3;

const WOOD = '#a9774b';
const WOOD_DARK = '#6d4730';
const CREAM = '#fff3dc';

const tint = (color, k) => `#${new THREE.Color(color).lerp(new THREE.Color('#ffffff'), k).getHexString()}`;

/** Desenho do papel de parede, por cima de uma parede com `width` de largo. */
function wallpaper(b, width, { pattern, second }) {
  if (pattern === 'lambrim') {
    b.box(width, 0.95, 0.02, second, { y: 0.55, z: 0.005 });
    b.box(width, 0.08, 0.06, WOOD_DARK, { y: 1.05, z: 0.015 });
    const n = Math.round(width / 0.45);
    for (let i = 1; i < n; i++) b.box(0.02, 0.8, 0.02, WOOD_DARK, { x: -width / 2 + (i * width) / n, y: 0.6, z: 0.012 });
    return;
  }
  const n = Math.round(width / 0.5);
  for (let i = 0; i < n; i++) {
    const x = -width / 2 + ((i + 0.5) * width) / n;
    if (pattern === 'riscas') b.box(0.2, HEIGHT - 0.28, 0.01, second, { x, y: HEIGHT / 2 + 0.06, z: 0.004 });
    if (pattern === 'rosas') for (let j = 0; j < 5; j++) {
      const [rx, ry] = [x + (j % 2 ? 0.125 : -0.125), 0.45 + j * 0.54];
      b.add(new THREE.CircleGeometry(0.095, 18), second, { x: rx, y: ry, z: 0.008 });
      b.add(new THREE.TorusGeometry(0.05, 0.01, 5, 16), tint(second, 0.55), { x: rx, y: ry, z: 0.01, s: [1, 1, 0.2] });
      b.add(new THREE.CircleGeometry(0.022, 10), tint(second, 0.55), { x: rx, y: ry, z: 0.012 });
      for (const s of [-1, 1]) b.add(new THREE.CircleGeometry(0.05, 12), '#7fa06a', { x: rx + s * 0.12, y: ry - 0.06, z: 0.007, rz: s * 0.6, s: [1, 0.45, 1] });
    }
    if (pattern === 'bolinhas') for (let j = 0; j < 6; j++) b.add(new THREE.CircleGeometry(0.075, 16), second, { x: x + (j % 2 ? 0.125 : -0.125), y: 0.42 + j * 0.45, z: 0.008 });
  }
}

/* ---------- Peças de mobília. `b` já está na origem certa; +z aponta para o meio da sala. ---------- */

function rug(b, r, colors, options = {}) {
  colors.forEach((color, i) => b.cylinder(r * (1 - i / colors.length), r * (1 - i / colors.length), 0.02, color, { y: 0.015 + i * 0.008, sides: 40, ...options }));
}

function table(b, { x = 0, z = 0, r = 0.7, h = 0.62, color = WOOD }) {
  b.cylinder(r, r * 0.97, 0.08, color, { x, y: h, z, sides: 30 });
  b.lathe([[0.3, 0], [0.12, 0.12], [0.09, h - 0.1], [0.24, h - 0.03]], WOOD_DARK, { x, z, sides: 16 });
}

function stool(b, x, z, color, h = 0.36) {
  b.cylinder(0.24, 0.22, 0.12, color, { x, y: h, z, sides: 20 });
  for (let i = 0; i < 3; i++) b.cylinder(0.03, 0.035, h, WOOD_DARK, { x: x + Math.cos(i * 2.1) * 0.14, y: h / 2, z: z + Math.sin(i * 2.1) * 0.14, sides: 8 });
}

function shelf(b, { x = 0, y = 0, w = 1.6, rows = 3, gap = 0.5, kind = 'livros', seed = 0 }) {
  const h = rows * gap + 0.08;
  for (const side of [-1, 1]) b.box(0.07, h, 0.36, WOOD, { x: x + (side * w) / 2, y: y + h / 2, z: 0.2 });
  b.box(w, h, 0.05, WOOD_DARK, { x, y: y + h / 2, z: 0.05 });
  for (let row = 0; row <= rows; row++) b.box(w, 0.06, 0.36, WOOD, { x, y: y + 0.03 + row * gap, z: 0.2 });
  const colors = ['#d9534f', '#f0a04b', '#4d9ea8', '#7d5aa6', '#6aa84f', '#e8c15a', '#c76b98'];
  for (let row = 0; row < rows; row++) {
    const floor = y + 0.06 + row * gap;
    let at = -w / 2 + 0.12;
    for (let i = 0; at < w / 2 - 0.14; i++) {
      const pick = (i * 5 + row * 3 + seed) % 7;
      if (kind === 'livros') {
        const bookHeight = 0.26 + (pick % 4) * 0.04;
        const width = 0.06 + (pick % 3) * 0.02;
        b.box(width, bookHeight, 0.22, colors[pick], { x: x + at, y: floor + bookHeight / 2, z: 0.22, rz: pick === 6 ? 0.14 : 0 });
        at += width + 0.015;
      } else if (kind === 'frascos') {
        b.cylinder(0.075, 0.085, 0.2, colors[pick], { x: x + at, y: floor + 0.1, z: 0.22, sides: 12 });
        b.cylinder(0.065, 0.065, 0.05, WOOD_DARK, { x: x + at, y: floor + 0.22, z: 0.22, sides: 12 });
        at += 0.24;
      } else if (kind === 'pao') {
        b.ball(0.13, '#b8722f', { x: x + at + 0.04, y: floor + 0.09, z: 0.22, s: [1.15, 0.72, 0.9], top: '#eab266', sides: 14 });
        at += 0.31;
      } else {
        yarnBall(b, x + at + 0.03, floor + 0.12, 0.22, 0.12, [colors[pick], colors[(pick + 1) % 7]], 6);
        at += 0.29;
      }
    }
  }
}

function roundWindow(b, { x = 0, y = 1.7, r = 0.5 }) {
  b.add(new THREE.CircleGeometry(r, 28), '#ffffff', { x, y, z: 0.05, glass: true });
  b.add(new THREE.TorusGeometry(r, 0.07, 8, 28), WOOD_DARK, { x, y, z: 0.06 });
  b.box(r * 2, 0.05, 0.05, WOOD_DARK, { x, y, z: 0.07 });
  b.box(0.05, r * 2, 0.05, WOOD_DARK, { x, y, z: 0.07 });
}

function frame(b, { x, y, w = 0.5, h = 0.6, color, mark }) {
  b.box(w, h, 0.05, WOOD_DARK, { x, y, z: 0.05 });
  b.box(w - 0.1, h - 0.1, 0.05, color, { x, y, z: 0.065 });
  mark?.(x, y, 0.1);
}

/** Quadro com a cara de um gato. */
const catFace = (b, color) => (x, y, z) => {
  b.add(new THREE.CircleGeometry(0.13, 22), color, { x, y: y - 0.03, z });
  for (const side of [-1, 1]) b.add(new THREE.CircleGeometry(0.075, 3), color, { x: x + side * 0.085, y: y + 0.09, z, rz: Math.PI / 2 });
  for (const side of [-1, 1]) b.add(new THREE.CircleGeometry(0.018, 10), '#33272a', { x: x + side * 0.05, y: y - 0.01, z: z + 0.005 });
};

function bed(b, { x = 0, z = 1.05, blanket, stripe }) {
  b.box(1.25, 0.32, 2.05, WOOD, { x, y: 0.24, z });
  b.box(1.35, 0.95, 0.12, WOOD_DARK, { x, y: 0.5, z: z - 1.05 });
  b.box(1.16, 0.2, 1.95, CREAM, { x, y: 0.47, z, radius: 0.09 });
  b.box(1.24, 0.17, 1.3, blanket, { x, y: 0.53, z: z + 0.34, radius: 0.08 });
  for (let i = 0; i < 3; i++) b.box(1.25, 0.03, 0.14, stripe, { x, y: 0.615, z: z - 0.08 + i * 0.4 });
  b.box(0.75, 0.17, 0.42, '#ffffff', { x, y: 0.62, z: z - 0.7, radius: 0.08 });
}

function armchair(b, { x, z, ry = 0, color, top }) {
  const place = (dx, dz) => ({ x: x + Math.cos(ry) * dx + Math.sin(ry) * dz, z: z - Math.sin(ry) * dx + Math.cos(ry) * dz, ry });
  b.box(0.95, 0.4, 0.85, color, { ...place(0, 0), y: 0.26, radius: 0.12 });
  b.box(0.95, 0.75, 0.25, color, { ...place(0, -0.36), y: 0.62, radius: 0.12, top });
  for (const side of [-1, 1]) b.box(0.2, 0.32, 0.8, color, { ...place(side * 0.45, 0.02), y: 0.52, radius: 0.09, top });
  b.box(0.62, 0.14, 0.6, top, { ...place(0, 0.08), y: 0.5, radius: 0.07 });
}

function plantPot(b, x, z, s = 1) {
  b.cylinder(0.2 * s, 0.15 * s, 0.32 * s, '#d9825b', { x, y: 0.16 * s, z, sides: 18 });
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    const lean = 0.25 + (i % 3) * 0.25;
    b.add(new THREE.SphereGeometry(0.1 * s, 10, 6).scale(0.7, 3, 0.3).translate(0, 0.3 * s, 0), '#3f8a48', { x, y: 0.3 * s, z, rx: lean, ry: a, top: '#93cc62' });
  }
}

function hearth(b, { x = 0, stone = '#a79c98', top = '#cfc5bd', w = 1.7 }) {
  b.box(w, 1.25, 0.6, stone, { x, y: 0.62, z: 0.3, top, radius: 0.1 });
  b.box(w + 0.25, 0.14, 0.75, WOOD_DARK, { x, y: 1.3, z: 0.34 });
  b.box(w * 0.55, 1.75, 0.42, stone, { x, y: 2.2, z: 0.22, top, radius: 0.08 });
  b.add(new THREE.CircleGeometry(0.45, 26, 0, Math.PI), '#2a1c1c', { x, y: 0.12, z: 0.612, s: [1, 1.7, 1] });
  for (const [dx, h, color] of [[-0.14, 0.4, '#ff8a2b'], [0.13, 0.34, '#ff9d35'], [0, 0.52, '#ffb53d'], [0.02, 0.28, '#fff0a0']]) {
    b.add(new THREE.ConeGeometry(h * 0.28, h, 12), color, { x: x + dx, y: 0.2 + h / 2, z: 0.64, s: [1, 1, 0.3], glow: true });
  }
  for (const s of [-1, 1]) b.cylinder(0.055, 0.06, 0.6, WOOD_DARK, { x, y: 0.17, z: 0.68, rz: Math.PI / 2 + s * 0.16, sides: 10 });
}

function barrel(b, x, z, s = 1) {
  b.lathe([[0.24, 0], [0.31, 0.35], [0.24, 0.7]], WOOD, { x, z, s, sides: 18, top: '#c08d5c' });
  b.cylinder(0.23, 0.23, 0.03, WOOD_DARK, { x, y: 0.69 * s, z, s, sides: 18 });
  for (const h of [0.15, 0.55]) b.add(new THREE.TorusGeometry(0.285 * s, 0.02, 6, 24).rotateX(Math.PI / 2), '#6d7887', { x, y: h * s, z });
}

function sack(b, x, z, s = 1, color = '#e6d3ad') {
  b.lathe([[0.27, 0], [0.33, 0.22], [0.22, 0.5], [0.09, 0.58], [0.15, 0.68]], color, { x, z, s, sides: 16 });
  b.add(new THREE.TorusGeometry(0.1 * s, 0.025, 6, 16).rotateX(Math.PI / 2), '#c2574a', { x, y: 0.58 * s, z });
}

/** Móvel tapado com um lençol. */
function sheet(b, { x = 0, z = 0, w, h, d }) {
  b.box(w, h, d, '#cfc8c4', { x, y: h / 2, z, radius: 0.18, top: '#f1ece6' });
  b.box(w + 0.16, 0.08, d + 0.16, '#c2bab6', { x, y: 0.05, z, radius: 0.03 });
}

function cobweb(b, x, y) {
  for (let i = 0; i < 6; i++) b.box(0.7, 0.008, 0.008, '#e9e6ea', { x, y, z: 0.05, rz: (i / 6) * Math.PI });
  for (const r of [0.12, 0.22, 0.32]) b.add(new THREE.TorusGeometry(r, 0.005, 4, 12), '#e9e6ea', { x, y, z: 0.05 });
}

function gear(r, color) {
  const g = new Builder();
  g.add(new THREE.CylinderGeometry(r, r, 0.09, 26).rotateX(Math.PI / 2), color, {});
  for (let i = 0; i < 10; i++) g.box(0.13 * r * 2, 0.24 * r, 0.1, color, { x: Math.sin((i / 10) * 6.283) * r * 1.06, y: Math.cos((i / 10) * 6.283) * r * 1.06, rz: -(i / 10) * 6.283 });
  g.add(new THREE.CylinderGeometry(r * 0.3, r * 0.3, 0.13, 16).rotateX(Math.PI / 2), WOOD_DARK, {});
  return g;
}

/* ---------- As seis casas. `yaw` numa parede: 0 é a do fundo; a porta está sempre a sul. ---------- */

const NORTH = 0;
const WEST = Math.PI / 2;
const EAST = -Math.PI / 2;

const ROOMS = {
  casa: {
    name: 'Casa', shape: { hw: 5, hd: 4.3 }, wall: ['#f3d9b0', '#fdeccb'], floor: '#c08d5c', door: '#3f8f8a', lamp: '#ffd49a',
    owner: null,
    spots: {
      espelho: { x: -3.9, z: 1.5, yaw: EAST },
      cama: { x: -2.5, z: -1.9, yaw: EAST },
      estante: { x: -3.1, z: -3.3, yaw: Math.PI },
      bichos: { x: 3.1, z: 2.4, yaw: 0.8 },
    },
    against: [[NORTH, 0, 0.35, 0.95, 0.4], [NORTH, -3.1, 0.2, 0.9, 0.22], [WEST, 1.9, 1.05, 0.68, 1.1], [EAST, -1.2, 0.38, 1.7, 0.42], [WEST, -1.5, 0.2, 0.5, 0.25]],
    furnish({ wall, inside, block }) {
      wall(NORTH, (b) => {
        hearth(b, { x: 0 });
        shelf(b, { x: -3.1, w: 1.7, rows: 4 });
        roundWindow(b, { x: 2.6 });
        frame(b, { x: -1.55, y: 2.1, color: '#8fc7c4', mark: catFace(b, '#f4a259') });
        yarnBall(b, 0.6, 1.5, 0.4, 0.13, ['#e8506a', '#ff97a2'], 7);
        b.lathe([[0.09, 1.37], [0.12, 1.5], [0.05, 1.66]], '#4d9ea8', { x: -0.55, z: 0.4 });
      });
      wall(WEST, (b) => {
        bed(b, { x: 1.9, blanket: this.style?.bed ?? '#e8685f', stripe: '#ffd9a0' });
        roundWindow(b, { x: 0.2 });
        // Espelho de corpo inteiro.
        b.add(new THREE.CircleGeometry(0.5, 32), '#dff3f5', { x: -1.5, y: 1.15, z: 0.24, s: [0.85, 1.9, 1] });
        b.add(new THREE.CircleGeometry(0.5, 32), '#ffffff', { x: -1.6, y: 1.35, z: 0.245, rz: 0.5, s: [0.12, 1.2, 1] });
        b.add(new THREE.TorusGeometry(0.5, 0.07, 10, 36), '#d9a441', { x: -1.5, y: 1.15, z: 0.22, s: [0.85, 1.9, 1] });
        for (const side of [-1, 1]) b.add(new THREE.ConeGeometry(0.13, 0.24, 4), '#d9a441', { x: -1.5 + side * 0.22, y: 2.17, z: 0.22, s: [1, 1, 0.4] });
        b.box(0.8, 0.1, 0.45, WOOD_DARK, { x: -1.5, y: 0.08, z: 0.24 });
        plantPot(b, -3.2, 0.6, 1.4);
      });
      wall(EAST, (b) => {
        b.box(3.3, 0.8, 0.7, '#6fa8a0', { x: -1.2, y: 0.4, z: 0.36 });
        b.box(3.4, 0.08, 0.8, '#f1dfc0', { x: -1.2, y: 0.84, z: 0.38 });
        for (let i = 0; i < 4; i++) {
          b.box(0.72, 0.58, 0.04, '#82bdb4', { x: -2.42 + i * 0.81, y: 0.42, z: 0.72 });
          b.ball(0.035, '#f2c14e', { x: -2.15 + i * 0.81, y: 0.6, z: 0.76, sides: 10 });
        }
        b.lathe([[0.2, 0.88], [0.24, 1.0], [0.21, 1.14], [0.02, 1.2]], '#e4604e', { x: -2.1, z: 0.4 });
        b.cylinder(0.2, 0.13, 0.13, CREAM, { x: -0.5, y: 0.95, z: 0.4 });
        for (let i = 0; i < 4; i++) b.ball(0.075, ['#e2503f', '#f4b53d', '#7db54a', '#e2503f'][i], { x: -0.58 + (i % 2) * 0.14, y: 1.04, z: 0.34 + (i >> 1) * 0.12, sides: 12 });
        shelf(b, { x: -1.2, y: 1.45, w: 1.7, rows: 1, kind: 'frascos' });
        roundWindow(b, { x: 1.6 });
      });
      inside((b) => {
        const main = this.style?.rug ?? '#c9405a';
        rug(b, 1.75, [main, '#f7dcc2', tint(main, 0.25), '#f7dcc2', tint(main, 0.5)]);
        armchair(b, { x: 1.9, z: -3.2, ry: -0.5, color: '#4d8f9c', top: '#8cc7cc' });
        // Torre do gato: um pilar de corda com poleiros.
        b.box(0.95, 0.1, 0.95, WOOD, { x: 4.1, y: 0.05, z: 3.2 });
        b.cylinder(0.12, 0.12, 1.5, '#e2c491', { x: 4.1, y: 0.8, z: 3.2 });
        for (let i = 0; i < 9; i++) b.add(new THREE.TorusGeometry(0.125, 0.02, 5, 18).rotateX(Math.PI / 2), '#c7a266', { x: 4.1, y: 0.2 + i * 0.15, z: 3.2 });
        b.cylinder(0.42, 0.42, 0.12, '#e8685f', { x: 4.1, y: 1.58, z: 3.2, sides: 26 });
        b.cylinder(0.3, 0.3, 0.1, '#ffd9a0', { x: 3.75, y: 0.85, z: 3.1, sides: 22 });
        b.tube([[4.35, 1.55, 3.0], [4.4, 1.25, 2.95], [4.38, 1.05, 2.95]], 0.015, '#f7dcc2');
        yarnBall(b, 4.38, 0.98, 2.95, 0.09, ['#4d9ea8', '#8cc7cc'], 6);
        // Camas e taças para quem for chegando.
        for (const [x, z, color] of [[4.25, 1.9, '#6fa8c9'], [2.7, 3.6, '#f0a04b'], [4.3, 0.95, '#8b6bd1']]) {
          b.add(new THREE.TorusGeometry(0.36, 0.13, 10, 26).rotateX(Math.PI / 2), color, { x, y: 0.13, z });
          b.cylinder(0.36, 0.36, 0.1, CREAM, { x, y: 0.09, z });
        }
        for (const [x, color] of [[1.75, '#e8685f'], [1.3, '#4d9ea8']]) b.cylinder(0.19, 0.15, 0.12, color, { x, y: 0.06, z: 3.85 });
      });
      block(1.9, -3.2, 0.6);
      block(4.1, 3.2, 0.5);
    },
  },

  vizinho1: {
    name: 'Casa da Benedita', shape: { r: 4.1 }, wall: ['#e9b99c', '#fbe0c8'], floor: '#cfa27a', door: '#d98a3d', lamp: '#ffc98a',
    owner: { x: 0.9, z: -1.7, yaw: 0 },
    spots: { forno: { x: 0, z: -2.1, yaw: Math.PI } },
    against: [[NORTH, 0, 0.55, 1.4, 0.7], [0.95, 0, 0.2, 0.8, 0.25], [-0.95, 0, 0.4, 0.8, 0.35], [-1.75, 0, 1.05, 0.68, 1.1], [1.75, 0, 0.3, 0.3, 0.3]],
    furnish({ wall, inside, block }) {
      wall(NORTH, (b) => {
        // Forno de pão, que nunca se apaga.
        b.ball(1.25, '#c96f52', { y: 0.75, z: 0.35, s: [1.15, 1, 0.75], top: '#eda27f', sides: 28 });
        b.box(2.7, 0.75, 1.1, '#b65f47', { y: 0.36, z: 0.45, top: '#d18467' });
        b.add(new THREE.CircleGeometry(0.5, 26, 0, Math.PI), '#ff9b3d', { y: 0.85, z: 1.29, glow: true });
        b.add(new THREE.CircleGeometry(0.33, 26, 0, Math.PI), '#ffe08a', { y: 0.85, z: 1.3, glow: true });
        b.add(new THREE.TorusGeometry(0.54, 0.09, 8, 26, Math.PI), '#8c4636', { y: 0.85, z: 1.27 });
        b.cylinder(0.24, 0.3, 1.6, '#b65f47', { y: 2.4, z: 0.3 });
      });
      wall(0.95, (b) => shelf(b, { w: 1.5, rows: 4, kind: 'pao' }));
      wall(-0.95, (b) => { roundWindow(b, { y: 1.75, r: 0.45 }); sack(b, -0.4, 0.45); sack(b, 0.35, 0.4, 0.85); });
      wall(1.75, (b) => { frame(b, { x: 0, y: 1.9, color: '#f7dcc2', mark: catFace(b, '#8a8f9c') }); plantPot(b, 0, 0.4, 1.2); });
      wall(-1.75, (b) => bed(b, { blanket: '#f0a04b', stripe: '#fff3dc' }));
      inside((b) => {
        rug(b, 1.5, ['#d9534f', '#fff3dc', '#d9534f', '#fff3dc'], { z: 1 });
        table(b, { x: 0, z: 0.9, r: 0.85 });
        b.box(0.8, 0.04, 0.5, WOOD_DARK, { x: 0, y: 0.69, z: 0.9 });
        for (let i = 0; i < 3; i++) b.ball(0.13, '#b8722f', { x: -0.25 + i * 0.25, y: 0.78, z: 0.9, s: [0.8, 0.7, 1.5], top: '#eab266' });
        for (const [x, z] of [[-1.25, 0.9], [1.25, 0.9], [0, 2.1]]) {
          b.lathe([[0.12, 0], [0.1, 0.25], [0.12, 0.3]], '#efe2cc', { x, z, sides: 14 });
          b.lathe([[0.1, 0.27], [0.3, 0.27], [0.24, 0.4], [0.01, 0.45]], '#cf3f45', { x, z, sides: 20 });
        }
      });
      block(0, 0.9, 0.85);
      block(-1.25, 0.9, 0.22);
      block(1.25, 0.9, 0.22);
    },
  },

  vizinho2: {
    name: 'Oficina do Xavier', shape: { r: 4.4 }, wall: ['#8fc3c9', '#d3ecea'], floor: '#b98f66', door: '#e5735c', lamp: '#ffe0a8',
    owner: { x: -1.4, z: -1.4, yaw: 0.4 },
    spots: { bancada: { x: 2.3, z: -1.9, yaw: 2.3 } },
    against: [[NORTH, 0, 0.5, 1.2, 0.55], [0.9, 0, 0.2, 0.85, 0.25], [-0.9, 0, 0.45, 0.85, 0.4], [1.75, 0, 1.05, 0.68, 1.1]],
    furnish({ wall, inside, block, spin }) {
      wall(NORTH, (b, at) => {
        // Máquina de desenrolar novelos. Falta-lhe só que funcione.
        b.box(2.3, 1.5, 0.8, '#5f8f9c', { y: 0.75, z: 0.45, top: '#8fbcc4', radius: 0.12 });
        b.box(2.4, 0.12, 0.95, '#d9a441', { y: 1.52, z: 0.45 });
        yarnBall(b, 0.65, 1.95, 0.45, 0.4, ['#e8506a', '#f5788a', '#ff97a2'], 16);
        b.lathe([[0.42, 1.56], [0.2, 1.75], [0.12, 1.6]], '#d9a441', { x: 0.65, z: 0.45 });
        b.tube([[0.3, 1.9, 0.6], [-0.2, 2.1, 0.7], [-0.7, 1.6, 0.9], [-0.75, 0.9, 0.95]], 0.025, '#e8506a');
        b.add(new THREE.CircleGeometry(0.17, 24), '#fff3c4', { x: 0.75, y: 1.15, z: 0.86, glow: true });
        b.add(new THREE.TorusGeometry(0.17, 0.035, 8, 24), '#d9a441', { x: 0.75, y: 1.15, z: 0.86 });
        for (let i = 0; i < 3; i++) b.ball(0.05, ['#d9534f', '#6aa84f', '#e8c15a'][i], { x: 0.55 + i * 0.2, y: 0.8, z: 0.86, sides: 12 });
        spin(at, gear(0.34, '#d9a441'), [-0.55, 1.0, 0.92], 0.8);
        spin(at, gear(0.2, '#e8685f'), [-0.02, 1.08, 0.92], -1.36);
      });
      wall(0.9, (b) => shelf(b, { w: 1.6, rows: 4, kind: 'frascos', seed: 2 }));
      wall(-0.9, (b) => {
        for (const [x, y, c] of [[-0.45, 1.8, '#3f6f9a'], [0.35, 1.95, '#4a7fae']]) {
          frame(b, { x, y, w: 0.65, h: 0.8, color: c, mark: (px, py, z) => {
            b.add(new THREE.RingGeometry(0.12, 0.14, 24), '#dff1ff', { x: px, y: py + 0.08, z });
            b.box(0.36, 0.015, 0.005, '#dff1ff', { x: px, y: py - 0.18, z });
            b.box(0.28, 0.015, 0.005, '#dff1ff', { x: px, y: py - 0.24, z });
          } });
        }
        b.box(1.7, 0.09, 0.75, WOOD, { y: 0.85, z: 0.45 });
        for (const [x, z] of [[-0.75, 0.15], [0.75, 0.15], [-0.75, 0.75], [0.75, 0.75]]) b.box(0.09, 0.82, 0.09, WOOD_DARK, { x, y: 0.41, z });
        b.box(0.35, 0.05, 0.08, '#6d7887', { x: -0.3, y: 0.92, z: 0.5, ry: 0.5 });
        b.cylinder(0.1, 0.1, 0.2, '#e8685f', { x: 0.45, y: 1.0, z: 0.4 });
      });
      wall(1.75, (b) => bed(b, { blanket: '#4b8f6b', stripe: '#e0a526' }));
      wall(-1.75, (b) => {
        roundWindow(b, { r: 0.5 });
        b.tube([[-0.8, 0, 0.25], [-0.8, 1.2, 0.25], [-0.8, 2.7, 0.2], [-0.72, 2.95, 0.02]], 0.09, '#d9a441', { sides: 10 });
      });
      inside((b) => {
        rug(b, 1.45, ['#3f6f9a', '#e0a526', '#8fc3c9', '#fff3dc'], { z: 0.8 });
        table(b, { x: 0.2, z: 0.8, r: 0.6, h: 0.5 });
        b.lathe([[0.1, 0.55], [0.16, 0.64], [0.13, 0.76], [0.02, 0.8]], '#4f9fb5', { x: 0.2, z: 0.75 });
        for (const dx of [-0.32, 0.3]) b.cylinder(0.06, 0.045, 0.08, CREAM, { x: 0.2 + dx, y: 0.59, z: 0.95 });
        stool(b, -0.8, 1, '#e8685f');
        stool(b, 1.15, 1.1, '#e0a526');
        barrel(b, 2.7, 1.9);
      });
      block(0.2, 0.8, 0.6);
      block(-0.8, 1, 0.24);
      block(1.15, 1.1, 0.24);
      block(2.7, 1.9, 0.32);
    },
  },

  farol: {
    name: 'Farol do Tomé', shape: { r: 3.9 }, wall: ['#6d9cc0', '#f4f8fb'], floor: '#b99a78', door: '#3f6f9a', lamp: '#ffe6b0',
    owner: { x: 0.8, z: -1.5, yaw: 0 },
    spots: { telescopio: { x: 1.45, z: -0.25, yaw: 2.2 }, aquario: { x: -2.6, z: 0.95, yaw: -1.95 } },
    against: [[NORTH, 0, 0.35, 0.9, 0.35], [-0.8, 0, 0.4, 0.75, 0.35], [-1.6, 0, 1.05, 0.68, 1.1], [1.95, 0, 0.35, 0.75, 0.35]],
    furnish({ wall, inside, block }) {
      wall(NORTH, (b) => {
        // Roda de leme.
        b.add(new THREE.TorusGeometry(0.5, 0.06, 10, 36), WOOD, { y: 1.85, z: 0.12 });
        b.add(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 18).rotateX(Math.PI / 2), '#d9a441', { y: 1.85, z: 0.14 });
        for (let i = 0; i < 4; i++) b.box(1.4, 0.06, 0.05, WOOD_DARK, { y: 1.85, z: 0.13, rz: (i / 4) * Math.PI });
        b.box(1.7, 0.6, 0.55, WOOD, { y: 0.3, z: 0.35 });
        b.box(1.8, 0.16, 0.65, WOOD_DARK, { y: 0.65, z: 0.36, radius: 0.07 });
        b.box(0.2, 0.22, 0.05, '#d9a441', { y: 0.5, z: 0.65 });
      });
      wall(-1.6, (b) => bed(b, { blanket: '#27476e', stripe: '#ffffff' }));
      wall(-0.8, (b) => {
        roundWindow(b, { r: 0.42 });
        barrel(b, -0.35, 0.45);
        barrel(b, 0.4, 0.4, 0.85);
      });
      wall(-2.4, (b) => {
        b.box(1.6, 0.06, 0.06, WOOD_DARK, { y: 2.2, z: 0.15 });
        for (let i = 0; i < 4; i++) {
          b.cylinder(0.008, 0.008, 0.3, '#e6d3ad', { x: -0.55 + i * 0.37, y: 2.05, z: 0.15, sides: 5 });
          b.ball(0.12, ['#7cb6cf', '#f0a04b', '#8ea9b8', '#e8685f'][i], { x: -0.55 + i * 0.37, y: 1.75, z: 0.15, s: [0.5, 1.5, 0.35], sides: 14 });
          b.add(new THREE.ConeGeometry(0.08, 0.14, 4), '#5f7f93', { x: -0.55 + i * 0.37, y: 1.53, z: 0.15, s: [1, 1, 0.3] });
        }
      });
      wall(1.95, (b) => {
        // Aquário.
        b.box(1.5, 0.62, 0.62, WOOD, { y: 0.31, z: 0.36 });
        b.box(1.36, 0.78, 0.5, '#58c3d6', { y: 1.02, z: 0.36, top: '#a8ecf0', glow: true, radius: 0.04 });
        b.box(1.44, 0.07, 0.58, WOOD_DARK, { y: 1.44, z: 0.36 });
        b.box(1.36, 0.1, 0.52, '#f0d9a0', { y: 0.68, z: 0.365 });
        for (let i = 0; i < 5; i++) {
          const x = -0.5 + i * 0.25;
          b.ball(0.075, ['#ff8a4c', '#ffd23e', '#ff6f91', '#7d5aa6', '#ff8a4c'][i], { x, y: 0.88 + ((i * 3) % 4) * 0.12, z: 0.62, s: [1.5, 1, 0.35], sides: 12 });
          b.add(new THREE.CircleGeometry(0.06, 3), '#fff3dc', { x: x - 0.13, y: 0.88 + ((i * 3) % 4) * 0.12, z: 0.625 });
          b.add(new THREE.ConeGeometry(0.03, 0.3, 5), '#3f9a5a', { x: x + 0.1, y: 0.85, z: 0.615 });
        }
      });
      inside((b) => {
        rug(b, 1.3, ['#27476e', '#ffffff', '#c8553d', '#ffffff'], { z: 0.9 });
        // Escada em caracol à volta do pilar que sobe até à luz.
        b.cylinder(0.16, 0.16, HEIGHT, CREAM, { x: -1.9, y: HEIGHT / 2, z: -1.6 });
        for (let i = 0; i < 13; i++) {
          const a = 2.2 - i * 0.42;
          b.box(0.85, 0.07, 0.32, WOOD, { x: -1.9 + Math.cos(a) * 0.5, y: 0.14 + i * 0.22, z: -1.6 - Math.sin(a) * 0.5, ry: a });
        }
        table(b, { x: 0.1, z: 0.9, r: 0.65, h: 0.55 });
        b.box(0.75, 0.02, 0.5, '#f3e2b3', { x: 0.1, y: 0.6, z: 0.9, ry: 0.3 });
        b.add(new THREE.CircleGeometry(0.13, 18).rotateX(-Math.PI / 2), '#7db54a', { x: 0.05, y: 0.615, z: 0.9 });
        stool(b, 1.1, 1.2, '#c8553d');
        // Telescópio.
        for (let i = 0; i < 3; i++) b.cylinder(0.025, 0.025, 1.05, WOOD_DARK, { x: 1.9 + Math.cos(i * 2.1) * 0.2, y: 0.5, z: -0.6 + Math.sin(i * 2.1) * 0.2, rx: Math.sin(i * 2.1) * -0.35, rz: Math.cos(i * 2.1) * 0.35 });
        b.cylinder(0.09, 0.065, 0.9, '#d9a441', { x: 1.9, y: 1.1, z: -0.6, rz: -1.0 });
      });
      block(-1.9, -1.6, 1);
      block(0.1, 0.9, 0.65);
      block(1.1, 1.2, 0.24);
      block(1.9, -0.6, 0.25);
    },
  },

  toco: {
    name: 'Casa-toco', shape: { r: 4 }, wall: ['#8a6246', '#c49a72'], floor: '#8f6a4a', door: '#7d5aa6', lamp: '#ffe9b8',
    owner: { x: -1.2, z: -0.9, yaw: 0.6 },
    spots: { tapete: { x: 0, z: 0.9, yaw: Math.PI } },
    against: [[NORTH, 0, 0.2, 0.95, 0.25], [0.75, 0, 0.2, 0.85, 0.25], [-0.75, 0, 0.2, 0.85, 0.25], [-1.6, 0, 1.05, 0.68, 1.1]],
    furnish({ wall, inside, block }) {
      wall(NORTH, (b) => shelf(b, { w: 1.9, rows: 5 }));
      wall(0.75, (b) => shelf(b, { w: 1.7, rows: 4, seed: 3 }));
      wall(-0.75, (b) => shelf(b, { w: 1.7, rows: 4, seed: 5, kind: 'novelos' }));
      wall(1.6, (b) => roundWindow(b, { r: 0.42 }));
      wall(1.6, (b) => plantPot(b, -0.7, 0.4, 1.3), 'pronta');
      wall(-1.6, (b) => bed(b, { blanket: '#6aa84f', stripe: '#d9ecb4' }), 'pronta');
      // Ao princípio está abandonada: lençóis por cima dos móveis, caixotes e teias.
      wall(-1.6, (b) => sheet(b, { z: 1.05, w: 1.35, h: 0.75, d: 2.1 }), 'poeira');
      wall(1.6, (b) => cobweb(b, 0.9, 2.6), 'poeira');
      wall(0.35, (b) => cobweb(b, -0.2, 2.7), 'poeira');
      inside((b) => {
        sheet(b, { x: 1.3, z: -0.2, w: 1.05, h: 1.0, d: 0.95 });
        sheet(b, { x: 0.1, z: 0.6, w: 0.8, h: 0.5, d: 0.8 });
        for (const [x, z, w, ry] of [[2.4, 1.5, 0.7, 0.3], [2.35, 1.5, 0.48, 0.8]]) b.box(w, w, w, '#a58a6c', { x, y: w === 0.7 ? 0.35 : 0.94, z, ry, top: '#bfa582' });
      }, 'poeira');
      inside((b) => {
        // Tapete de folha.
        b.add(new THREE.CircleGeometry(1.7, 40).scale(0.72, 1, 1).rotateX(-Math.PI / 2), '#6fae4c', { y: 0.02, z: 0.7, ry: 0.5 });
        b.box(0.05, 0.02, 3.1, '#a7d35a', { y: 0.03, z: 0.7, ry: 0.5 });
        for (let i = -3; i <= 3; i++) for (const side of [-1, 1]) {
          const along = i * 0.4;
          b.box(0.03, 0.02, 0.62, '#a7d35a', { x: Math.sin(0.5) * along + side * Math.cos(0.5) * 0.24, y: 0.03, z: 0.7 + Math.cos(0.5) * along - side * Math.sin(0.5) * 0.24, ry: 0.5 + side * 0.95 });
        }
      });
      inside((b) => {
        armchair(b, { x: 1.3, z: -0.2, ry: -0.6, color: '#7d5aa6', top: '#b697dc' });
        table(b, { x: 0.1, z: 0.6, r: 0.42, h: 0.45 });
        b.box(0.34, 0.05, 0.25, '#d9534f', { x: 0.1, y: 0.52, z: 0.6, ry: 0.4 });
        b.box(0.32, 0.05, 0.24, '#4d9ea8', { x: 0.1, y: 0.57, z: 0.6, ry: 0.1 });
        for (const [x, z, s] of [[2.5, 1.5, 1], [2.15, 1.85, 0.65]]) {
          b.lathe([[0.12, 0], [0.07, 0.5], [0.09, 0.8]], '#efe7da', { x, z, s, sides: 14 });
          b.lathe([[0.06, 0.74], [0.42, 0.72], [0.32, 0.95], [0.01, 1.08]], '#a8f0d8', { x, z, s, sides: 22, glow: true });
        }
        for (const [x, z, color] of [[-1.3, 1.9, '#f0a04b'], [-2.3, 0.8, '#8b6bd1'], [1.2, 2.3, '#6fa8c9']]) {
          b.add(new THREE.TorusGeometry(0.36, 0.13, 10, 26).rotateX(Math.PI / 2), color, { x, y: 0.13, z });
          b.cylinder(0.36, 0.36, 0.1, CREAM, { x, y: 0.09, z });
        }
      }, 'pronta');
      block(1.3, -0.2, 0.58);
      block(0.1, 0.6, 0.42);
      block(2.5, 1.5, 0.35);
    },
  },

  moinho: {
    name: 'Moinho da Alfazema', shape: { r: 4 }, wall: ['#cdb9e6', '#f5ecfb'], floor: '#c4a07a', door: '#6d5aa8', lamp: '#ffe2c0',
    owner: { x: 1.6, z: -1.3, yaw: 0 },
    spots: { tear: { x: 2.5, z: 0.35, yaw: 1.7 } },
    against: [[NORTH, 0, 0.45, 1, 0.4], [0.9, 0, 0.2, 0.8, 0.25], [-0.9, 0, 0.35, 0.3, 0.3], [-1.7, 0, 0.4, 0.75, 0.25], [1.7, -0.4, 0.4, 0.3, 0.3]],
    furnish({ wall, inside, block, spin }) {
      wall(NORTH, (b) => {
        // Alfazema a secar.
        b.box(2.0, 0.07, 0.07, WOOD_DARK, { y: 2.45, z: 0.25 });
        for (let i = 0; i < 6; i++) {
          const x = -0.8 + i * 0.32;
          b.add(new THREE.ConeGeometry(0.1, 0.4, 8, 1, true), '#8fae78', { x, y: 2.2, z: 0.25 });
          for (let k = 0; k < 5; k++) b.ball(0.055, k % 2 ? '#8b6bd1' : '#b698f0', { x: x + Math.cos(k * 1.26) * 0.06, y: 1.95, z: 0.25 + Math.sin(k * 1.26) * 0.06, s: [1, 2.2, 1], sides: 8 });
        }
        sack(b, -0.6, 0.5, 1.1, '#efe3f7');
        sack(b, 0.15, 0.45, 1.2);
        sack(b, 0.75, 0.55, 0.9, '#d8c5ee');
      });
      wall(0.9, (b) => shelf(b, { w: 1.6, rows: 4, kind: 'novelos', seed: 1 }));
      wall(-0.9, (b) => { roundWindow(b, { r: 0.45 }); plantPot(b, 0, 0.4, 1.1); });
      wall(1.7, (b) => { frame(b, { x: 0, y: 1.9, color: '#fff3dc', mark: catFace(b, '#6d5aa8') }); barrel(b, -0.4, 0.4); });
      wall(-1.7, (b) => {
        // Tear com uma manta a meio.
        for (const x of [-0.6, 0.6]) b.box(0.1, 1.7, 0.1, WOOD, { x, y: 0.85, z: 0.4 });
        for (const y of [0.45, 1.6]) b.box(1.35, 0.1, 0.1, WOOD_DARK, { y, z: 0.4 });
        for (let i = 0; i < 6; i++) b.box(1.0, 0.1, 0.03, ['#e8685f', '#fff3dc', '#f0a04b', '#4d9ea8', '#fff3dc', '#8b6bd1'][i], { y: 0.56 + i * 0.1, z: 0.4 });
        for (let i = 0; i < 11; i++) b.box(0.012, 0.5, 0.012, CREAM, { x: -0.48 + i * 0.096, y: 1.32, z: 0.4 });
      });
      inside((b, at) => {
        // Mó, com o eixo que vem das velas.
        b.cylinder(1.05, 1.15, 0.5, WOOD, { y: 0.25, z: -0.1, sides: 28 });
        b.cylinder(0.95, 0.95, 0.12, '#f7efe0', { y: 0.52, z: -0.1, sides: 28 });
        const stone = new Builder();
        stone.cylinder(0.75, 0.75, 0.28, '#a59d98', { sides: 28, top: '#cfc7bf' });
        for (let i = 0; i < 6; i++) stone.box(0.6, 0.02, 0.05, '#7f7873', { x: Math.cos(i * 1.047) * 0.4, y: 0.145, z: Math.sin(i * 1.047) * 0.4, ry: -i * 1.047 });
        stone.cylinder(0.1, 0.1, 2.2, WOOD_DARK, { y: 1.2, sides: 12 });
        spin(at, stone, [0, 0.74, -0.1], 0.45, 'y');
        sack(b, 1.7, 1.2);
        stool(b, -1.7, 1.2, '#b698f0');
      });
      block(0, -0.1, 1.15);
      block(1.7, 1.2, 0.33);
      block(-1.7, 1.2, 0.24);
    },
  },
};

/** Casa, orientação da porta e distância do centro a que se fica diante dela. */
const OUTSIDE = {
  casa: [PLACES.casa, 0, 4],
  vizinho1: [PLACES.vizinho1, 1.9, 3],
  vizinho2: [PLACES.vizinho2, -2.6, 3.7],
  farol: [PLACES.farol, -2.2, 3.1],
  toco: [PLACES.toco, 0.5, 3.5],
  moinho: [PLACES.moinho, 0.35, 3.3],
};

export function createInteriors() {
  const group = new THREE.Group();
  group.name = 'interiores';
  group.visible = false;
  const solid = solidMaterial();
  solid.side = THREE.DoubleSide;
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  const glass = new THREE.MeshBasicMaterial({ vertexColors: true });
  const lamp = new THREE.PointLight('#ffffff', 0, 14, 1.3);
  group.add(lamp);
  const rooms = {};
  const doors = [];

  Object.entries(ROOMS).forEach(([id, def], index) => {
    const centerX = FIRST_X + index * SPACING;
    const { shape } = def;
    const round = shape.r !== undefined;
    const room = { id, name: def.name, x: centerX, z: 0, shape, colliders: [], walls: [], spinning: [], lamp: def.lamp, built: false };
    room.spots = Object.fromEntries(Object.entries(def.spots).map(([name, spot]) => [name, { ...spot, x: centerX + spot.x }]));
    room.ready = id !== 'toco';
    room.owner = def.owner && { x: centerX + def.owner.x, z: def.owner.z, yaw: def.owner.yaw };
    const south = round ? shape.r : shape.hd;
    const reach = (yaw) => (round ? shape.r : Math.abs(Math.sin(yaw)) > 0.7 ? shape.hw : shape.hd);

    const block = (x, z, r) => room.colliders.push({ x: centerX + x, z, r });
    // O que está encostado às paredes: [parede, ao longo, para dentro, meia largura, meia profundidade].
    for (const [yaw, along, out, hw, hd] of def.against) {
      const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
      const depth = out - reach(yaw);
      room.colliders.push({ x: centerX + along * cos + depth * sin, z: -along * sin + depth * cos, hw, hd, yaw });
    }
    const root = new THREE.Group();
    root.position.x = centerX;
    root.visible = false;
    room.root = root;
    group.add(root);

    // O mobiliário só se constrói quando alguém entra. Os obstáculos ficam logo a saber-se.
    const noop = () => {};
    def.furnish({ wall: noop, inside: noop, spin: noop, block });

    room.build = () => {
      room.built = true;
      const finish = (b, parent) => parent.add(b.build(solid, glow, glass));
      const spin = (parent, builder, position, speed, axis = 'z') => {
        const part = builder.build(solid, glow, glass);
        part.position.set(...position);
        parent.add(part);
        room.spinning.push({ part, speed, axis });
      };
      /** Uma parede e o que lhe está encostado: some-se tudo junto quando a câmara fica por trás. */
      const wall = (yaw, fill, when = null) => {
        const holder = new THREE.Group();
        const distance = reach(yaw);
        // Virada para dentro: a parede do fundo (yaw 0) está em -z e olha para +z.
        holder.rotation.y = yaw;
        holder.position.set(-Math.sin(yaw) * distance, 0, -Math.cos(yaw) * distance);
        root.add(holder);
        room.walls.push({ holder, when, dx: -Math.sin(yaw), dz: -Math.cos(yaw), distance });
        const b = new Builder();
        fill(b, holder);
        finish(b, holder);
      };
      const panel = (width) => (b) => {
        b.box(width, HEIGHT, 0.12, def.wall[0], { y: HEIGHT / 2, z: -0.06, top: def.wall[1] });
        if (def.style) wallpaper(b, width, def.style);
        b.box(width, 0.2, 0.18, WOOD_DARK, { y: 0.1, z: -0.03 });
        b.box(width, 0.14, 0.24, WOOD, { y: HEIGHT, z: -0.06 });
      };
      if (round) {
        const sides = 16;
        const width = 2 * shape.r * Math.tan(Math.PI / sides) + 0.05;
        for (let i = 0; i < sides; i++) wall((i / sides) * Math.PI * 2, panel(width));
      } else {
        wall(NORTH, panel(shape.hw * 2 + 0.24));
        wall(Math.PI, panel(shape.hw * 2 + 0.24));
        wall(WEST, panel(shape.hd * 2));
        wall(EAST, panel(shape.hd * 2));
      }
      wall(Math.PI, (b) => {
        b.add(new THREE.CylinderGeometry(1.08, 1.08, 0.08, 30).rotateX(Math.PI / 2), def.door, { y: 1.15, z: 0.05 });
        b.add(new THREE.TorusGeometry(1.08, 0.12, 10, 30), WOOD_DARK, { y: 1.15, z: 0.07 });
        b.ball(0.07, '#f2c14e', { x: -0.7, y: 1.15, z: 0.15 });
      });

      const floor = new Builder();
      const planks = Math.ceil(((round ? shape.r : shape.hw) * 2) / 0.5);
      for (let i = 0; i < planks; i++) {
        const width = round ? shape.r : shape.hw;
        const x = -width + (i + 0.5) * ((width * 2) / planks);
        const half = round ? Math.sqrt(Math.max(0.3, (shape.r + 0.1) ** 2 - x * x)) : shape.hd;
        const shade = new THREE.Color(def.floor).multiplyScalar(0.92 + ((i * 7) % 5) * 0.035);
        floor.box((width * 2) / planks - 0.02, 0.1, half * 2, shade, { x, y: -0.05 });
      }
      if (round) floor.cylinder(shape.r + 0.15, shape.r + 0.15, 0.1, WOOD_DARK, { y: -0.13, sides: 16, ry: Math.PI / 16 });
      else floor.box(shape.hw * 2 + 0.24, 0.1, shape.hd * 2 + 0.24, WOOD_DARK, { y: -0.13 });
      floor.box(1.5, 0.04, 0.8, '#e4a853', { y: 0.02, z: south - 0.6 });
      finish(floor, root);

      def.furnish({
        wall,
        spin,
        block: noop,
        inside(fill, when = null) {
          const holder = new THREE.Group();
          root.add(holder);
          room.walls.push({ holder, when, dx: 0, dz: 0, distance: 1 });
          const b = new Builder();
          fill(b, holder);
          finish(b, holder);
        },
      });
    };

    /** Muda as cores. A sala volta a montar-se da próxima vez que for desenhada. */
    room.restyle = (style) => {
      def.style = style;
      def.wall = [style.wall, tint(style.wall, 0.3)];
      def.floor = style.floor;
      root.traverse((o) => o.geometry?.dispose());
      root.clear();
      room.walls = [];
      room.spinning = [];
      room.built = false;
    };

    const [place, yaw, distance] = OUTSIDE[id];
    const out = { x: place.x + Math.sin(yaw) * distance, z: place.z + Math.cos(yaw) * distance };
    const inner = { x: centerX, z: south - 0.7 };
    room.outside = { ...out, yaw };
    doors.push(
      { id: `${id}-entrar`, room: id, name: def.name, inside: false, ...out, r: 1.2, to: { x: inner.x, z: inner.z - 0.7, yaw: Math.PI } },
      { id: `${id}-sair`, room: id, name: def.name, inside: true, ...inner, r: 1, to: { x: out.x + Math.sin(yaw) * 0.6, z: out.z + Math.cos(yaw) * 0.6, yaw } },
    );
    rooms[id] = room;
  });

  const list = Object.values(rooms);
  const roomAt = (x) => (x < FIRST_X - SPACING / 2 ? null : (list[Math.round((x - FIRST_X) / SPACING)]?.id ?? null));

  /** Mantém `pos` dentro da sala e fora da mobília. */
  function resolve(pos, radius, pushOut) {
    const room = rooms[roomAt(pos.x)];
    for (let pass = 0; pass < 2; pass++) for (const c of room.colliders) pushOut(pos, radius, c);
    const { shape } = room;
    if (shape.r !== undefined) {
      const dx = pos.x - room.x;
      const d = Math.hypot(dx, pos.z);
      const limit = shape.r - radius - 0.15;
      if (d > limit) {
        pos.x = room.x + (dx / d) * limit;
        pos.z *= limit / d;
      }
    } else {
      pos.x = room.x + THREE.MathUtils.clamp(pos.x - room.x, -shape.hw + radius, shape.hw - radius);
      pos.z = THREE.MathUtils.clamp(pos.z, -shape.hd + radius, shape.hd - radius);
    }
    return pos;
  }

  const day = new THREE.Color();
  function update(time, id, camera, light) {
    group.visible = id !== null;
    if (!id) return;
    const room = rooms[id];
    if (!room.built) room.build();
    for (const other of list) other.root.visible = other === room;
    const state = room.ready ? 'pronta' : 'poeira';
    for (const { holder, when, dx, dz, distance } of room.walls) {
      holder.visible = (!when || when === state) && (!camera || (camera.position.x - room.x) * dx + camera.position.z * dz < distance - 0.2);
    }
    for (const { part, speed, axis } of room.spinning) part.rotation[axis] = time * speed;
    glass.color.copy(day.copy(light.horizon).lerp(light.top, 0.25)).multiplyScalar(1.05);
    glow.color.setScalar(1.05 + Math.sin(time * 7) * 0.03 + Math.sin(time * 11.3) * 0.03);
    lamp.color.set(room.lamp);
    lamp.position.set(room.x, HEIGHT - 0.5, 0.2);
    lamp.intensity = 5 + light.night * 9;
  }

  return { group, rooms, doors, roomAt, resolve, update };
}
