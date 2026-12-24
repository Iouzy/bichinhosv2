import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DOORWAY, THICK, WALL } from './plan.js';

export const CUT = 0.26; // altura a que ficam as paredes baixadas
const HALF = THICK / 2;
const side = (1 - DOORWAY) / 2;
const DOOR_H = 2.06;

/** Os vãos: [x0, x1, y0, y1] dentro do metro de parede. */
const HOLES = {
  porta: [side, 1 - side, 0, DOOR_H],
  arco: [side, 1 - side, 0, DOOR_H],
  janela: [0.16, 0.84, 0.95, 1.95],
  janelao: [0.08, 0.92, 0.35, 2.15],
};

/** Caixa de (x0,y0,z0) a (x1,y1,z1), com a textura à escala de 1 m. */
function slab(x0, x1, y0, y1, z0, z1) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const p = g.attributes.position;
  const n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const [u, v] = Math.abs(n.getY(i)) > 0.5 ? [p.getX(i), p.getZ(i)] : Math.abs(n.getX(i)) > 0.5 ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)];
    g.attributes.uv.setXY(i, u, v);
  }
  return g;
}

const merge = (list) => mergeGeometries(list);
const once = (fn) => {
  const made = new Map();
  return (...args) => {
    const key = args.join();
    if (!made.has(key)) made.set(key, fn(...args));
    return made.get(key);
  };
};

/**
 * Uma folha de parede recortada em `shape`, de `z0` a `z1`, sem as faces que
 * encostam ao metro seguinte: duas faces no mesmo sítio desenhavam uma risca.
 */
function sheet(shape, z0, z1) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: z1 - z0, bevelEnabled: false }).translate(0, 0, z0);
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const inner = z0 ? z1 : z0; // a meio da parede, onde as duas folhas se tocam
  const keep = { position: [], normal: [], uv: [] };
  for (let i = 0; i < p.count; i += 3) {
    const all = (get, v) => [0, 1, 2].every((k) => Math.abs(get(i + k) - v) < 1e-5);
    if (all((k) => p.getX(k), 0) || all((k) => p.getX(k), 1) || all((k) => p.getZ(k), inner)) continue;
    for (let k = i; k < i + 3; k++) {
      const [x, y, z] = [p.getX(k), p.getY(k), p.getZ(k)];
      keep.position.push(x, y, z);
      keep.normal.push(n.getX(k), n.getY(k), n.getZ(k));
      keep.uv.push(...(Math.abs(n.getY(k)) > 0.5 ? [x, z] : Math.abs(n.getX(k)) > 0.5 ? [z, y] : [x, y]));
    }
  }
  const out = new THREE.BufferGeometry();
  for (const [name, list] of Object.entries(keep)) out.setAttribute(name, new THREE.Float32BufferAttribute(list, name === 'uv' ? 2 : 3));
  return out;
}

const outlineOf = (points) => new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));

/**
 * Metade da espessura de um metro de parede. As duas metades encostam uma à
 * outra, cada uma com a sua cor. `front` é a metade de +z.
 */
export const half = once((kind, cut, front) => {
  const z = front ? [0, HALF] : [-HALF, 0];
  const full = kind === 'meia' ? 1.05 : WALL;
  const top = cut ? Math.min(CUT, full) : full;
  const hole = HOLES[kind];
  const plain = outlineOf([[0, 0], [1, 0], [1, top], [0, top]]);
  if (!hole) return sheet(plain, ...z);
  const [x0, x1, y0, y1] = hole;
  if (y0) {
    if (!cut) plain.holes.push(outlineOf([[x0, y0], [x0, y1], [x1, y1], [x1, y0]]));
    return sheet(plain, ...z);
  }
  if (cut) return merge([sheet(outlineOf([[0, 0], [x0, 0], [x0, top], [0, top]]), ...z), sheet(outlineOf([[x1, 0], [1, 0], [1, top], [x1, top]]), ...z)]);
  return sheet(outlineOf([[0, 0], [x0, 0], [x0, y1], [x1, y1], [x1, 0], [1, 0], [1, top], [0, top]]), ...z);
});

/** Aros de portas e janelas: entram um bocadinho na parede, para não deixar fresta. */
export const frame = once((kind) => {
  const [x0, x1, y0, y1] = HOLES[kind];
  const w = 0.055;
  const d = HALF + 0.025;
  const parts = [slab(x0 - 0.02, x0 + w, y0, y1 + 0.02, -d, d), slab(x1 - w, x1 + 0.02, y0, y1 + 0.02, -d, d), slab(x0 - 0.02, x1 + 0.02, y1 - w, y1 + 0.02, -d, d)];
  if (y0) {
    parts.push(slab(x0 - 0.05, x1 + 0.05, y0 - 0.03, y0 + 0.035, -d - 0.05, d + 0.05));
    const mid = (x0 + x1) / 2;
    parts.push(slab(mid - 0.018, mid + 0.018, y0, y1, -0.02, 0.02), slab(x0, x1, (y0 + y1) / 2 - 0.018, (y0 + y1) / 2 + 0.018, -0.02, 0.02));
  }
  return merge(parts);
});

export const glass = once((kind) => {
  const [x0, x1, y0, y1] = HOLES[kind];
  return slab(x0, x1, y0, y1, -0.008, 0.008);
});

/** Folha da porta, com a dobradiça na origem. */
export const leaf = once(() => {
  const w = DOORWAY - 0.095;
  const h = DOOR_H - 0.055;
  const parts = [slab(0, w, -0.02, h, -0.025, 0.025)];
  for (const [y0, y1] of [[0.2, 0.95], [1.1, h - 0.15]]) parts.push(slab(0.1, w - 0.1, y0, y1, -0.037, 0.037));
  for (const z of [-0.055, 0.055]) parts.push(new THREE.SphereGeometry(0.035, 12, 8).translate(w - 0.08, 1.02, z));
  return merge(parts.map((g) => (g.deleteAttribute('uv'), g)));
});
export const HINGE = side + 0.05;

/** Tapa a junção nos cantos, nas pontas e nos encontros de paredes. */
export const post = once(() => slab(-HALF - 0.018, HALF + 0.018, 0, 1, -HALF - 0.018, HALF + 0.018));

/** Peças de rua: vedação, muro, sebe e a folha do portão. */
export const outdoor = once((kind) => {
  if (kind === 'muro') {
    const parts = [];
    for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) {
      const w = 1 / 3;
      const push = ((r * 5 + i * 3) % 4) * 0.012;
      parts.push(slab(i * w, (i + 1) * w, r * 0.25 - (r ? 0 : 0.5), (r + 1) * 0.25, -0.13 - push, 0.13 + push));
    }
    parts.push(slab(0, 1, 0.75, 0.84, -0.18, 0.18));
    return merge(parts);
  }
  if (kind === 'sebe') {
    const parts = [slab(0, 1, -0.4, 0.86, -0.2, 0.2)];
    for (let i = 0; i < 14; i++) parts.push(new THREE.IcosahedronGeometry(0.17 + (i % 3) * 0.025, 1).toNonIndexed().translate(0.09 + ((i * 0.137) % 0.84), 0.12 + ((i * 0.29) % 0.78), i % 2 ? 0.13 : -0.13));
    return merge(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
  }
  const parts = [];
  const gate = kind === 'portao';
  const [a, b] = gate ? [0.02, DOORWAY - 0.04] : [0, 1];
  for (const y of [0.3, 0.68]) parts.push(slab(a, b, y, y + 0.09, -0.025, 0.025));
  const n = gate ? 4 : 5;
  for (let i = 0; i < n; i++) {
    const x = a + ((i + 0.5) / n) * (b - a);
    parts.push(slab(x - 0.055, x + 0.055, gate ? 0.1 : -0.3, 0.86, 0.025, 0.06));
    parts.push(new THREE.CylinderGeometry(0, 0.078, 0.09, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 0.32).translate(x, 0.9, 0.0425));
  }
  return merge(parts);
});
export const gatePost = once(() => merge([slab(0, side + 0.02, -0.3, 1.05, -0.07, 0.07), slab(1 - side - 0.02, 1, -0.3, 1.05, -0.07, 0.07)]));

/** Remate dos muros, vedações e sebes em cada ponta. */
export const pillar = once((kind) => {
  if (kind === 'muro') return merge([slab(-0.2, 0.2, -0.5, 0.92, -0.2, 0.2), slab(-0.24, 0.24, 0.92, 1, -0.24, 0.24)]);
  if (kind === 'sebe') return merge([slab(-0.23, 0.23, -0.4, 0.9, -0.23, 0.23), new THREE.IcosahedronGeometry(0.27, 1).translate(0, 0.86, 0)].map((g) => (g.index ? g.toNonIndexed() : g)));
  return merge([slab(-0.06, 0.06, -0.4, 1, -0.06, 0.06), new THREE.SphereGeometry(0.075, 12, 8).translate(0, 1.04, 0)]);
});

/** Só a face de cima do chão: o alicerce por baixo faz de lado, e entre quadrados não há riscas. */
export const tile = once(() => {
  const g = new THREE.PlaneGeometry(1.002, 1.002).rotateX(-Math.PI / 2).translate(0.5, 0, 0.5);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, p.getX(i), p.getZ(i));
  return g;
});
/** Um metro de alicerce, que se estica para baixo até ao terreno. */
export const base = once(() => slab(0, 1, -1, 0, 0, 1));
/** Teto: por cima já entra na espessura do telhado. */
export const ceiling = once(() => slab(-0.001, 1.001, -0.05, 0.05, -0.001, 1.001));

/** Lareira encostada ao lado de trás (-z) do seu quadrado, centrada na origem. */
export const hearth = once(() => merge([
  slab(-0.48, 0.48, 0, 0.1, -0.43, 0.3),
  slab(-0.48, -0.28, 0.1, 0.86, -0.43, 0.12),
  slab(0.28, 0.48, 0.1, 0.86, -0.43, 0.12),
  slab(-0.28, 0.28, 0.1, 0.86, -0.43, -0.32),
  slab(-0.48, 0.48, 0.86, 1.06, -0.43, 0.12),
  slab(-0.55, 0.55, 1.06, 1.14, -0.43, 0.2),
]));
export const flue = once(() => slab(-0.3, 0.3, 0, 1, -0.43, 0.02));
export const potTop = once(() => merge([slab(-0.36, 0.36, 0, 0.1, -0.49, 0.08), slab(-0.13, 0.13, 0.1, 0.36, -0.33, -0.08)]));
export const flame = once(() => merge([[0, 0.3, 0.12], [-0.13, 0.2, 0.09], [0.13, 0.22, 0.09]].map(([x, h, r]) => new THREE.ConeGeometry(r, h, 7).translate(x, 0.1 + h / 2, -0.1))));
