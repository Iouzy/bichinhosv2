// Números aleatórios com semente e ruído suave. A mesma semente dá sempre a mesma ilha.

export function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp01 = (v) => Math.min(1, Math.max(0, v));
export const lerp = (a, b, t) => a + (b - a) * t;

/** Funciona também com `from` maior do que `to` (sobe ao contrário). */
export function smoothstep(from, to, v) {
  const t = clamp01((v - from) / (to - from));
  return t * t * (3 - 2 * t);
}

export function createNoise(seed) {
  const lattice = (ix, iz) => {
    let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ Math.imul(seed, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1103515245);
    return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1;
  };

  /** Ruído de valor, entre -1 e 1. */
  const noise = (x, z) => {
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    const fx = x - ix;
    const fz = z - iz;
    const u = fx * fx * (3 - 2 * fx);
    const v = fz * fz * (3 - 2 * fz);
    return lerp(
      lerp(lattice(ix, iz), lattice(ix + 1, iz), u),
      lerp(lattice(ix, iz + 1), lattice(ix + 1, iz + 1), u),
      v,
    );
  };

  /** Várias oitavas somadas, aproximadamente entre -1 e 1. */
  const fbm = (x, z, octaves = 4) => {
    let sum = 0;
    let amplitude = 0.5;
    for (let i = 0; i < octaves; i++) {
      sum += noise(x, z) * amplitude;
      x = x * 2.03 + 17.1;
      z = z * 2.03 - 9.4;
      amplitude *= 0.5;
    }
    return sum;
  };

  return { noise, fbm };
}
