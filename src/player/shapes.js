import * as THREE from 'three';

let detail = 1;
/** Quantos lados têm as formas feitas a seguir: 1 nos gráficos bonitos, menos nos rápidos. */
export const setDetail = (k) => (detail = k);
const sides = (n, least = 6) => Math.max(Math.min(n, least), Math.round(n * detail));

export const ball = (r, w = 20, h = 14) => new THREE.SphereGeometry(r, sides(w, 8), sides(h));
export const ring = (r, tube, seg = 32) => new THREE.TorusGeometry(r, tube, sides(10, 5), sides(seg, 14)).rotateX(Math.PI / 2);

export function put(parent, geo, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  parent.add(m);
  return m;
}

/**
 * Sólido de revolução suave por pares [raio, altura]. `gap` abre-o à frente
 * (radianos) e `flat` achata-o de frente para trás.
 */
export function lathe(points, { gap = 0, flat = 1, seg = 36, smooth = true } = {}) {
  // De baixo para cima, para as faces ficarem viradas para fora.
  const upward = points[0][1] <= points.at(-1)[1] ? points : [...points].reverse();
  const v = upward.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0001), y));
  const profile = smooth && v.length > 2 ? new THREE.SplineCurve(v).getPoints(Math.round(v.length * 5 * detail)) : v;
  for (const p of profile) p.x = Math.max(p.x, 0.0001);
  return new THREE.LatheGeometry(profile, sides(seg, 12), gap / 2, Math.PI * 2 - gap).scale(1, 1, flat);
}

/** Pano com pregas: como `lathe`, mas a bainha ondula. */
export function pleats(points, { folds = 9, depth = 0.05, ...options } = {}) {
  const geo = lathe(points, { seg: Math.max(72, folds * 6), ...options });
  const pos = geo.attributes.position;
  const ys = points.map((p) => p[1]);
  const top = Math.max(...ys);
  const drop = top - Math.min(...ys);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const k = 1 + Math.sin(Math.atan2(x, z) * folds) * depth * ((top - pos.getY(i)) / drop);
    pos.setX(i, x * k);
    pos.setZ(i, z * k);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Tronco de cone com pontas redondas, a descer da origem: pernas, braços, mangas. */
export function sleeve(r0, r1, length) {
  return lathe([[0.0001, r0 * 0.9], [r0 * 0.8, r0 * 0.6], [r0, 0], [(r0 + r1) / 2, -length / 2], [r1, -length], [r1 * 0.8, -length - r1 * 0.6], [0.0001, -length - r1 * 0.9]], { seg: 18 });
}

/** Tubo aberto em baixo, para mangas e pernas que acabam a meio. */
export function cuff(r0, r1, length) {
  return lathe([[0.0001, r0 * 0.95], [r0 * 0.85, r0 * 0.6], [r0, 0], [r1, -length], [r1 * 0.86, -length - 0.004]], { seg: 18, smooth: false });
}
