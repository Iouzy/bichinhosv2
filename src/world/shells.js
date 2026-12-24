import * as THREE from 'three';
import { Builder } from './builder.js';
import { HALF_DOOR, siteOf } from './sites.js';
import { solidMaterial } from './materials.js';
import { crescent, heart } from './vintage.js';

const WOOD = '#8a5f42';
const WOOD_DARK = '#5e4031';
const CREAM = '#fff3dc';
const BRASS = '#e0b04e';
const CHROME = '#dfe6ea';
const WINDOW = '#ffdf9a';
const DOOR_TOP = 2.4;
const OPEN = 1.95;
const NEAR = 2.4; // metros a que a porta se abre

const mix = (a, b, k) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;

/**
 * Parede redonda com o vão da porta a +z. `points` são [raio, altura] de baixo para cima;
 * a parte com porta e a de cima são cortadas do mesmo perfil, por isso encostam sem frestas.
 */
function roundWall(b, points, color, top = color) {
  const profile = new THREE.SplineCurve(points.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(24);
  const at = profile.findIndex((p) => p.y >= DOOR_TOP);
  const [p0, p1] = [profile[at - 1], profile[at]];
  const cut = p0.clone().lerp(p1, (DOOR_TOP - p0.y) / (p1.y - p0.y));
  const [low, high] = [profile[0].y, profile.at(-1).y];
  const middle = mix(color, top, (DOOR_TOP - low) / (high - low));
  const gap = Math.asin((HALF_DOOR + 0.06) / Math.min(...profile.slice(0, at).map((p) => p.x)));
  b.add(new THREE.LatheGeometry([...profile.slice(0, at), cut], 56, gap, Math.PI * 2 - gap * 2), color, { top: middle });
  b.add(new THREE.LatheGeometry([cut, ...profile.slice(at)], 56), middle, { top });
}

/** Paredes de um edifício retangular, com o vão da porta a meio da frente. `[y0, y1, cor]` por faixa. */
function boxWalls(b, hw, hd, bands, t = 0.2) {
  for (const [y0, y1, color] of bands) {
    const slab = (x0, x1, z0, z1, from = y0, to = y1) => b.add(new THREE.BoxGeometry(x1 - x0, to - from, z1 - z0), color, { x: (x0 + x1) / 2, y: (from + to) / 2, z: (z0 + z1) / 2 });
    slab(-hw, hw, -hd, -hd + t);
    for (const s of [-1, 1]) slab(s < 0 ? -hw : hw - t, s < 0 ? -hw + t : hw, -hd + t, hd - t);
    const cut = Math.min(y1, DOOR_TOP);
    if (y0 < DOOR_TOP) for (const s of [-1, 1]) slab(s < 0 ? -hw : HALF_DOOR, s < 0 ? -HALF_DOOR : hw, hd - t, hd, y0, cut);
    if (y1 > DOOR_TOP) slab(-hw, hw, hd - t, hd, Math.max(y0, DOOR_TOP), y1);
  }
}

/** Aro da porta, que atravessa a parede de um lado ao outro, com bandeira por cima e degrau. */
function doorway(b, inner, outer, { fan = true } = {}) {
  const depth = outer - inner;
  const z = (inner + outer) / 2;
  for (const s of [-1, 1]) b.box(0.2, DOOR_TOP, depth, WOOD_DARK, { x: s * (HALF_DOOR + 0.1), y: DOOR_TOP / 2, z, radius: 0.03 });
  b.box(HALF_DOOR * 2 + 0.44, 0.2, depth + 0.04, WOOD_DARK, { y: DOOR_TOP + 0.08, z, radius: 0.03 });
  b.box(HALF_DOOR * 2 + 0.3, 0.3, depth + 0.1, '#cfc4bb', { y: -0.147, z, radius: 0.03 });
  b.box(HALF_DOOR * 2 + 0.5, 0.5, 0.6, '#b9aea6', { y: -0.35, z: outer + 0.3, radius: 0.05 });
  if (!fan) return;
  b.add(new THREE.CircleGeometry(0.72, 26, 0, Math.PI), WINDOW, { y: DOOR_TOP + 0.16, z: outer - 0.03, glow: true });
  b.add(new THREE.TorusGeometry(0.76, 0.09, 8, 26, Math.PI), WOOD_DARK, { y: DOOR_TOP + 0.16, z: outer - 0.02 });
  b.box(0.05, 0.72, 0.05, WOOD_DARK, { y: DOOR_TOP + 0.52, z: outer - 0.01 });
}

/** Janela redonda na parede de fora, à distância `r` do centro. */
function porthole(b, r, a, y, size) {
  const out = (d) => ({ x: Math.sin(a) * (r + d), y, z: Math.cos(a) * (r + d), ry: a });
  b.add(new THREE.CylinderGeometry(size, size, 0.3, 26).rotateX(Math.PI / 2), WINDOW, { ...out(-0.1), glow: true });
  b.add(new THREE.TorusGeometry(size, 0.08, 8, 26), WOOD_DARK, out(0.05));
  b.box(size * 2, 0.05, 0.05, WOOD_DARK, out(0.07));
  b.box(0.05, size * 2, 0.05, WOOD_DARK, out(0.07));
}

/** O exterior de cada casa, à medida da sala que tem dentro. A origem é o centro, ao nível do soalho; a porta fica a +z. */
const SHELLS = {
  // Casa-cogumelo.
  vizinho1(b) {
    roundWall(b, [[4.75, -1], [4.6, 0.6], [4.48, 2.2], [4.6, 3.8]], '#efe2cc', '#fffaf0');
    doorway(b, 4.12, 4.75);
    b.lathe([[4.4, 3.75], [6.0, 3.6], [6.35, 4.1], [5.4, 5.8], [3.0, 7.2], [0.01, 7.6]], '#cf3f45', { top: '#f0655c', sides: 44 });
    for (let i = 0; i < 17; i++) {
      const a = i * 2.4;
      const k = Math.sqrt((i + 0.5) / 17);
      const r = 5.7 * k;
      b.ball(0.45 + (i % 3) * 0.16, '#fff6e8', { x: Math.cos(a) * r, y: 7.55 - 2.35 * k ** 3 - (k > 0.9 ? 0.5 : 0), z: Math.sin(a) * r, s: [1, 0.5, 1] });
    }
    for (const a of [Math.PI / 4, -Math.PI / 4, 2.19]) porthole(b, 4.5, a, 1.8, 0.5);
  },

  // Casa-bule: um bule de chá, com fumo a sair do bico.
  vizinho2(b) {
    roundWall(b, [[4.8, -1], [4.95, 0.5], [5.2, 2], [4.8, 3.5], [3.4, 4.7], [2.4, 5.1]], '#4f9fb5', '#a5dbe0');
    doorway(b, 4.3, 5.35);
    b.lathe([[2.65, 4.95], [2.3, 5.5], [1.0, 6.05], [0.01, 6.15]], '#f4f0e2');
    b.ball(0.48, '#f2b84b', { y: 6.45 });
    for (const [r, y] of [[4.86, 3.42], [2.62, 5.02]]) b.add(new THREE.TorusGeometry(r, 0.12, 8, 52).rotateX(Math.PI / 2), '#f4f0e2', { y });
    b.tube([[4.7, 2.2, 0], [6.1, 2.7, 0], [6.8, 4.2, 0], [7.6, 5.2, 0]], 0.55, '#5fadbf', { sides: 16, steps: 28 });
    b.add(new THREE.TorusGeometry(1.6, 0.26, 10, 28, Math.PI * 1.2).rotateZ(Math.PI * 0.4), '#f4f0e2', { x: -5, y: 2.7 });
    for (const a of [Math.PI / 4, -Math.PI / 4, 1.39]) porthole(b, 5.17, a, 2, 0.52);
  },

  // Casa-toco, com telhado de folhas.
  toco(b) {
    roundWall(b, [[5.5, -1], [4.75, 0.4], [4.46, 1.8], [4.6, 3.9]], '#7a543b', '#a97c56');
    doorway(b, 3.9, 4.95);
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2 + 0.3;
      if (Math.sin(a) > 0.86) continue;
      const root = (r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
      b.tube([root(6.3, -0.5), root(5.1, 0.35), root(4.5, 1.8), root(4.6, 3.8)], 0.32, '#6b4833', { top: '#93694a' });
    }
    b.add(new THREE.ConeGeometry(6.2, 3.4, 36, 5), '#3f7a43', { y: 5.45, top: '#8cc152' });
    b.add(new THREE.ConeGeometry(4.3, 2.8, 36, 4), '#579a49', { y: 7.1, rz: 0.05, top: '#b1d765' });
    b.tube([[0, 8.1, 0], [0.12, 8.9, 0], [0.6, 9.4, 0.1]], 0.12, '#6b4833');
    b.ball(0.45, '#a7d35a', { x: 0.95, y: 9.45, z: 0.1, s: [1.3, 0.35, 0.8] });
    for (const a of [Math.PI / 4, -Math.PI / 4, -1.54]) porthole(b, 4.5, a, 2, 0.5);
  },

  // Farol.
  farol(b) {
    const tower = [[4.95, -1.2], [4.5, 0.6], [4.32, 3.2], [3.3, 8], [2.7, 13]];
    roundWall(b, tower, '#fff6ea');
    doorway(b, 3.8, 4.75);
    const side = new THREE.SplineCurve(tower.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(80);
    for (const y of [4.1, 7.2, 10.3]) b.add(new THREE.LatheGeometry(side.filter((p) => p.y > y && p.y < y + 1.5).map((p) => new THREE.Vector2(p.x + 0.03, p.y)), 48), '#e4604e');
    b.cylinder(3.3, 2.8, 0.4, WOOD_DARK, { y: 13.05, sides: 40 });
    b.add(new THREE.TorusGeometry(3.15, 0.06, 6, 40).rotateX(Math.PI / 2), WOOD_DARK, { y: 14.25 });
    for (let i = 0; i < 18; i++) b.cylinder(0.045, 0.045, 1, WOOD_DARK, { x: Math.cos(i * 0.349) * 3.15, y: 13.75, z: Math.sin(i * 0.349) * 3.15, sides: 6 });
    b.cylinder(1.4, 1.4, 2.4, '#fff0b8', { y: 14.4, glow: true, sides: 24 });
    b.lathe([[2.0, 15.55], [1.5, 16.7], [0.01, 17.7]], '#e4604e');
    b.ball(0.24, '#f2c14e', { y: 17.8 });
    for (const a of [Math.PI / 4, -Math.PI / 4, 2.34]) porthole(b, 4.38, a, 1.9, 0.45);
    for (const [a, y, r] of [[0, 6.1, 3.68], [2.1, 9.3, 3.1]]) porthole(b, r, a, y, 0.4);
  },

  // Moinho: as velas são à parte, porque rodam.
  moinho(b) {
    roundWall(b, [[4.85, -1.2], [4.6, 0.8], [4.4, 3.2], [3.3, 6.6], [2.9, 8.2]], '#f3e3c6', '#fff8e8');
    doorway(b, 3.9, 4.8);
    b.lathe([[3.6, 8.0], [3.0, 9.4], [1.3, 10.9], [0.01, 11.3]], '#6d5aa8', { top: '#9d86d9', sides: 40 });
    b.cylinder(0.24, 0.24, 2.4, WOOD_DARK, { y: 8.6, z: 3.1, rx: Math.PI / 2 });
    for (const a of [Math.PI / 4, -Math.PI / 4, 2.24]) porthole(b, 4.45, a, 1.9, 0.45);
    porthole(b, 3.62, 0, 5.4, 0.45);
  },

  // Baú da Lua: uma mala de viagem gigante, com autocolantes de outras paragens.
  loja(b, hw, hd) {
    const h = 4.8;
    boxWalls(b, hw, hd, [[-1, h, '#c9775c']]);
    b.box(hw * 2 + 0.16, 0.36, hd * 2 + 0.16, '#d98b69', { y: h + 0.05, radius: 0.16 });
    doorway(b, hd - 0.5, hd + 0.1, { fan: false });
    for (const px of [-3.55, 3.55]) {
      for (const s of [-1, 1]) b.box(0.46, h + 0.4, 0.12, '#6d3d33', { x: px, y: h / 2, z: s * (hd + 0.03), radius: 0.04 });
      b.box(0.46, 0.12, hd * 2 + 0.3, '#6d3d33', { x: px, y: h + 0.26, radius: 0.04 });
      b.box(0.85, 0.56, 0.14, BRASS, { x: px, y: 3.75, z: hd + 0.12 });
      b.box(0.46, 0.24, 0.16, '#6d3d33', { x: px, y: 3.75, z: hd + 0.14 });
    }
    b.box(hw * 2 + 0.1, 0.12, hd * 2 + 0.1, '#7f4638', { y: 4.28 });
    for (const px of [-1, 1]) for (const py of [0.35, h - 0.2]) for (const pz of [-1, 1]) b.ball(0.5, BRASS, { x: px * (hw - 0.05), y: py, z: pz * (hd - 0.05), sides: 16 });
    b.tube([[-1.3, h, 0], [-1.15, h + 0.95, 0], [0, h + 1.2, 0], [1.15, h + 0.95, 0], [1.3, h, 0]], 0.22, '#6d3d33', { sides: 12, steps: 28 });
    for (const px of [-1.3, 1.3]) b.cylinder(0.36, 0.36, 0.16, BRASS, { x: px, y: h + 0.28 });
    b.box(1, 0.62, 0.06, CREAM, { x: 1.85, y: h + 0.6, z: 0.5, rz: -0.35 });
    b.add(heart(0.18), '#d9485f', { x: 1.85, y: h + 0.6, z: 0.54, rz: -0.35 });
    // Letreiro de néon por cima da porta: lua e corações.
    const front = hd + 0.16;
    b.box(3, 1.1, 0.1, '#5b3040', { y: 3.42, z: hd + 0.05, radius: 0.05 });
    crescent(b, 0, 3.42, front, 0.4, '#ff9ec4');
    for (const side of [-1, 1]) b.add(heart(0.2), '#ff7fa8', { x: side * 0.95, y: 3.4, z: front, glow: true });
    // Montras de cada lado, com um vestido em cada uma.
    for (const [px, dress, top] of [[-2.1, '#d9485f', '#ff9aa8'], [2.1, '#4d8f9c', '#a5dbe0']]) {
      b.box(1.5, 2.1, 0.12, WOOD_DARK, { x: px, y: 1.55, z: hd + 0.03 });
      b.box(1.32, 1.92, 0.06, '#ffe6b8', { x: px, y: 1.55, z: hd + 0.08, glow: true });
      b.lathe([[0.36, 0.72], [0.27, 1.02], [0.11, 1.46], [0.17, 1.76], [0.13, 1.97]], dress, { x: px, z: hd + 0.2, s: [1, 1, 0.5], sides: 18, top });
      b.add(new THREE.TorusGeometry(0.12, 0.028, 6, 18).rotateX(Math.PI / 2), CREAM, { x: px, y: 1.46, z: hd + 0.2, s: [1, 1, 0.55] });
    }
    const sticker = (px, py, r, color) => b.add(new THREE.CylinderGeometry(r, r, 0.04, 26).rotateX(Math.PI / 2), color, { x: px, y: py, z: hd + 0.02 });
    sticker(-4.4, 2.2, 0.42, '#ffd27d');
    b.add(new THREE.CircleGeometry(0.27, 20, 0, Math.PI), '#f2705f', { x: -4.4, y: 2.15, z: hd + 0.05 });
    b.box(0.68, 0.05, 0.02, '#3f8f8a', { x: -4.4, y: 2.1, z: hd + 0.05 });
    sticker(4.4, 2.7, 0.4, '#bfe3df');
    for (let i = 0; i < 6; i++) b.add(new THREE.CircleGeometry(0.11, 12), i ? '#d9485f' : '#a52f48', { x: 4.4 + (i ? Math.cos(i * 1.256) * 0.13 : 0), y: 2.72 + (i ? Math.sin(i * 1.256) * 0.13 : 0), z: hd + 0.055 + (i ? 0 : 0.004) });
  },

  // Café da Maré: um café de estrada em duas cores, com toldos e uma chávena de néon.
  cafe(b, hw, hd) {
    const h = 3.7;
    boxWalls(b, hw, hd, [[-1, 1.5, '#fff6e6'], [1.5, h, '#8fd8ce']]);
    b.box(hw * 2 + 0.7, 0.5, hd * 2 + 0.7, '#a9e6dd', { y: h + 0.2, radius: 0.24 });
    b.box(hw * 2 + 0.76, 0.1, hd * 2 + 0.76, CHROME, { y: h + 0.12, radius: 0.03 });
    doorway(b, hd - 0.5, hd + 0.1, { fan: false });
    // Frisos cromados, interrompidos na porta.
    for (const y of [1.52, 0.62]) for (const s of [-1, 1]) {
      b.box(hw - 0.98, 0.09, 0.06, CHROME, { x: s * ((hw + 0.98) / 2), y, z: hd + 0.02 });
      b.box(0.06, 0.09, hd * 2, CHROME, { x: s * (hw + 0.02), y });
      b.box(hw, 0.09, 0.06, CHROME, { x: (s * hw) / 2, y, z: -hd - 0.02 });
    }
    // Janelas largas com balcão e toldo às riscas.
    for (const side of [-1, 1]) {
      const px = side * 3.1;
      b.box(2.7, 1.15, 0.08, CHROME, { x: px, y: 2.15, z: hd + 0.02 });
      b.box(2.5, 0.96, 0.06, '#ffe6b0', { x: px, y: 2.15, z: hd + 0.05, glow: true });
      b.box(2.9, 0.09, 0.45, '#f2705f', { x: px, y: 1.55, z: hd + 0.24 });
      for (let i = 0; i < 9; i++) b.box(0.33, 0.05, 1.05, i % 2 ? CREAM : '#f2705f', { x: px - 1.32 + i * 0.33, y: 2.9, z: hd + 0.45, rx: 0.42 });
      for (let i = 0; i < 2; i++) {
        const sx = px - 0.6 + i * 1.2;
        b.cylinder(0.09, 0.06, 0.26, ['#ffb3c7', '#c9a27a', '#a9e6dd', '#ffe08a'][i + (side > 0 ? 2 : 0)], { x: sx, y: 1.72, z: hd + 0.3, sides: 14 });
        b.ball(0.09, '#ffffff', { x: sx, y: 1.87, z: hd + 0.3, s: [1, 0.7, 1], sides: 10 });
        b.ball(0.035, '#d9304f', { x: sx, y: 1.95, z: hd + 0.3, sides: 8 });
      }
      for (const [z, r] of side < 0 ? [[-0.9, 0.55], [1.9, 0.45]] : [[1.3, 0.55]]) {
        b.add(new THREE.CylinderGeometry(r, r, 0.06, 26).rotateZ(Math.PI / 2), '#ffe6b0', { x: side * (hw + 0.02), y: 2.05, z, glow: true });
        b.add(new THREE.TorusGeometry(r, 0.07, 8, 26).rotateY(Math.PI / 2), CHROME, { x: side * (hw + 0.04), y: 2.05, z });
      }
    }
    // Letreiro no telhado: chávena com um coração a sair.
    for (const px of [-0.8, 0.8]) b.cylinder(0.06, 0.06, 0.9, CHROME, { x: px, y: h + 0.8, z: hd - 0.6, sides: 8 });
    b.box(2.6, 1.9, 0.18, '#3d3350', { y: h + 2, z: hd - 0.6, radius: 0.08 });
    const sign = (x, y) => [x * 1.5, h + 2 + (y - 4.05) * 1.5, hd - 0.46];
    b.tube([sign(-0.5, 4.05), sign(-0.42, 3.72), sign(0, 3.62), sign(0.3, 3.72), sign(0.38, 4.05), sign(-0.5, 4.05)], 0.05, '#ffd27d', { glow: true, steps: 30, sides: 6 });
    b.add(new THREE.TorusGeometry(0.21, 0.05, 6, 16, Math.PI * 1.2).rotateZ(-Math.PI * 0.6), '#ffd27d', { x: 0.63, y: h + 1.77, z: hd - 0.46, glow: true });
    b.add(heart(0.25), '#ff7fa8', { x: -0.09, y: h + 2.46, z: hd - 0.46, glow: true });
  },
};

/** Folha da porta, com a dobradiça na origem e janelinha redonda. */
function leaf(color) {
  const b = new Builder();
  const w = HALF_DOOR * 2 - 0.04;
  b.box(w, DOOR_TOP - 0.05, 0.07, color, { x: w / 2, y: DOOR_TOP / 2, radius: 0.02 });
  for (const s of [-1, 1]) {
    b.add(new THREE.CircleGeometry(0.24, 24), WINDOW, { x: w / 2, y: 1.72, z: s * 0.04, ry: s < 0 ? Math.PI : 0, glow: true });
    b.add(new THREE.TorusGeometry(0.24, 0.04, 8, 24), WOOD_DARK, { x: w / 2, y: 1.72, z: s * 0.04 });
    b.ball(0.055, BRASS, { x: w - 0.14, y: 1.05, z: s * 0.08, sides: 10 });
  }
  return b;
}

/** As casas vistas de fora. Escondem-se quando se está dentro delas, e as portas abrem-se a quem chega. */
export function createShells(rooms, colliders, lamps) {
  const group = new THREE.Group();
  group.name = 'casas';
  const solid = solidMaterial();
  solid.side = THREE.DoubleSide;
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const shells = {};
  for (const [id, make] of Object.entries(SHELLS)) {
    const room = rooms[id];
    const site = siteOf(id);
    const outer = new THREE.Group();
    outer.position.set(site.x, room.y, site.z);
    outer.rotation.y = site.yaw;
    const { shape } = room;
    const [hw, hd] = [(shape.hw ?? 0) + 0.36, (shape.hd ?? 0) + 0.36];
    const b = new Builder();
    make(b, hw, hd);
    const body = b.build(solid, glow);
    const pivot = new THREE.Group();
    pivot.position.set(-HALF_DOOR + 0.02, 0.02, room.south + 0.3);
    pivot.add(leaf(room.door).build(solid, glow));
    outer.add(body, pivot);
    group.add(outer);
    // Só para a câmara: quem anda bate nas paredes da sala.
    const size = shape.r ? { r: shape.r + 0.5 } : { hw, hd, yaw: site.yaw };
    colliders.push({ x: site.x, z: site.z, ...size, h: { farol: 17, moinho: 11, toco: 8.5, vizinho1: 7.4 }[id] ?? 5.2, off: true, room: id });
    lamps.push([room.outside.x + Math.cos(site.yaw) * 1.1, room.y + 2.6, room.outside.z - Math.sin(site.yaw) * 1.1]);
    shells[id] = { outer, pivot, room, open: 0 };
  }

  // Para a câmara não ficar dentro do monte quando se sai da gruta.
  const { gruta } = rooms;
  colliders.push({ x: gruta.x, z: gruta.z, hw: 6, hd: gruta.south + 0.5, yaw: gruta.yaw, h: 25, off: true });

  return {
    group,
    /** O bico do bule, para o fumo. */
    spout: [rooms.vizinho2.toWorld(7.7, 0)].map(({ x, z }) => [x, rooms.vizinho2.y + 5.5, z])[0],
    update(dt, inside, position, night) {
      glow.color.setScalar(0.62 + night * 0.75);
      for (const [id, s] of Object.entries(shells)) {
        s.outer.visible = id !== inside;
        const near = Math.hypot(s.room.doorway.x - position.x, s.room.doorway.z - position.z) < NEAR;
        s.open += ((near ? 1 : 0) - s.open) * (1 - Math.exp(-dt * 6));
        s.pivot.rotation.y = -OPEN * s.open;
      }
    },
  };
}
