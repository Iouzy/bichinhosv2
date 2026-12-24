import * as THREE from 'three';

export const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const hash = (x, y, z) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Ruído suave de 0 a 1, para manchas e bordas irregulares. */
export function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const u = smooth(0, 1, x - i), v = smooth(0, 1, y - j), w = smooth(0, 1, z - k);
  let sum = 0;
  for (let c = 0; c < 8; c++) {
    const a = c & 1, b = (c >> 1) & 1, d = c >> 2;
    sum += hash(i + a, j + b, k + d) * (a ? u : 1 - u) * (b ? v : 1 - v) * (d ? w : 1 - w);
  }
  return sum;
}

const parsed = new Map();
export function tint(hex) {
  if (!parsed.has(hex)) parsed.set(hex, new THREE.Color(hex));
  return parsed.get(hex);
}

/** Começa com uma cor e vai juntando camadas com máscaras de 0 a 1. */
export function layer(ctx, hex, amount) {
  if (amount > 0) ctx.color.lerp(tint(hex), Math.min(1, amount));
}

/** Mancha redonda à volta de um ponto, com borda macia. */
export function spot(ctx, x, y, z, r, soft = 0.35) {
  const d = Math.hypot(ctx.x - x, ctx.y - y, ctx.z - z) / r;
  return 1 - smooth(1 - soft, 1 + soft, d);
}
