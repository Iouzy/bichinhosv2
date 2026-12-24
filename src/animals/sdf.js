// Corpos orgânicos feitos em código: cada bicho é uma soma suave de formas simples
// (campo de distância) que depois vira uma malha única, sem costuras.
import * as THREE from 'three';

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

function smoothMin(a, b, k) {
  if (k <= 0) return Math.min(a, b);
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

function mirrorName(name) {
  if (name.endsWith('L')) return `${name.slice(0, -1)}R`;
  return name.replace(/^([FB])L(\d)$/, '$1R$2');
}

/**
 * Forma em bruto:
 *  - bola: { bone, c, r: [x, y, z], rot? }
 *  - osso: { bone, a, b, ra, rb, flat?: [x, y, z], rot? } (cápsula que afina)
 * Comuns: k (suavidade da união), soft (quão longe puxa a pele), mirror, cut, tag.
 */
function prepare(shape) {
  const origin = shape.c ?? shape.a;
  const quat = new THREE.Quaternion();
  if (shape.rot) quat.setFromEuler(new THREE.Euler(...shape.rot));
  const m = new THREE.Matrix4().makeRotationFromQuaternion(quat.invert()).elements;
  const out = {
    bone: shape.bone,
    tag: shape.tag ?? null,
    cut: !!shape.cut,
    k: shape.k ?? 0.03,
    soft: shape.soft ?? 0.012,
    ox: origin[0], oy: origin[1], oz: origin[2],
    rotated: !!shape.rot,
    m,
  };
  if (shape.c) {
    out.ball = true;
    [out.rx, out.ry, out.rz] = shape.r;
    out.reach = Math.max(...shape.r);
  } else {
    const flat = shape.flat ?? [1, 1, 1];
    const d = new THREE.Vector3(...shape.b).sub(new THREE.Vector3(...shape.a)).applyQuaternion(quat);
    out.fx = 1 / flat[0]; out.fy = 1 / flat[1]; out.fz = 1 / flat[2];
    out.fmin = Math.min(...flat);
    out.dx = d.x * out.fx; out.dy = d.y * out.fy; out.dz = d.z * out.fz;
    out.dd = out.dx ** 2 + out.dy ** 2 + out.dz ** 2 || 1e-9;
    out.ra = shape.ra; out.rb = shape.rb ?? shape.ra;
    out.reach = d.length() + Math.max(out.ra, out.rb);
  }
  return out;
}

function distanceTo(s, x, y, z) {
  let px = x - s.ox, py = y - s.oy, pz = z - s.oz;
  if (s.rotated) {
    const m = s.m, qx = px, qy = py, qz = pz;
    px = m[0] * qx + m[4] * qy + m[8] * qz;
    py = m[1] * qx + m[5] * qy + m[9] * qz;
    pz = m[2] * qx + m[6] * qy + m[10] * qz;
  }
  if (s.ball) {
    const ax = px / s.rx, ay = py / s.ry, az = pz / s.rz;
    const k0 = Math.sqrt(ax * ax + ay * ay + az * az);
    if (k0 < 1e-6) return -Math.min(s.rx, s.ry, s.rz);
    const bx = ax / s.rx, by = ay / s.ry, bz = az / s.rz;
    return (k0 * (k0 - 1)) / Math.sqrt(bx * bx + by * by + bz * bz);
  }
  px *= s.fx; py *= s.fy; pz *= s.fz;
  const h = clamp01((px * s.dx + py * s.dy + pz * s.dz) / s.dd);
  const ex = px - s.dx * h, ey = py - s.dy * h, ez = pz - s.dz * h;
  return (Math.sqrt(ex * ex + ey * ey + ez * ez) - (s.ra + (s.rb - s.ra) * h)) * s.fmin;
}

export class Body {
  constructor(shapes) {
    const all = [];
    for (const shape of shapes) {
      all.push(prepare(shape));
      if (!shape.mirror) continue;
      const flip = (v) => v && [-v[0], v[1], v[2]];
      all.push(prepare({
        ...shape,
        bone: mirrorName(shape.bone),
        c: flip(shape.c), a: flip(shape.a), b: flip(shape.b),
        rot: shape.rot && [shape.rot[0], -shape.rot[1], -shape.rot[2]],
      }));
    }
    this.shapes = all;
    this.solids = all.filter((s) => !s.cut);
    this.cuts = all.filter((s) => s.cut);
  }

  distance(x, y, z) {
    let d = 1e3;
    for (const s of this.solids) d = smoothMin(d, distanceTo(s, x, y, z), s.k);
    for (const s of this.cuts) d = -smoothMin(-d, distanceTo(s, x, y, z), s.k);
    return d;
  }

  /** Distância à cavidade mais próxima com esta etiqueta (para pintar o interior da orelha). */
  cutDistance(tag, x, y, z) {
    let d = 1e3;
    for (const s of this.cuts) if (s.tag === tag) d = Math.min(d, distanceTo(s, x, y, z));
    return d;
  }

  normal(x, y, z, out = new THREE.Vector3()) {
    const e = 0.0015;
    return out.set(
      this.distance(x + e, y, z) - this.distance(x - e, y, z),
      this.distance(x, y + e, z) - this.distance(x, y - e, z),
      this.distance(x, y, z + e) - this.distance(x, y, z - e),
    ).normalize();
  }

  /** Ponto da pele onde um raio vindo de fora acerta primeiro. */
  hit(origin, dir, max = 2) {
    let t = 0;
    for (let i = 0; i < 120 && t < max; i++) {
      const d = this.distance(origin.x + dir.x * t, origin.y + dir.y * t, origin.z + dir.z * t);
      if (d < 0.0002) break;
      t += d * 0.7;
    }
    return origin.clone().addScaledVector(dir, t);
  }

  bounds() {
    const min = [1e3, 1e3, 1e3], max = [-1e3, -1e3, -1e3];
    for (const s of this.solids) {
      [s.ox, s.oy, s.oz].forEach((v, i) => {
        min[i] = Math.min(min[i], v - s.reach);
        max[i] = Math.max(max[i], v + s.reach);
      });
    }
    return { min, max };
  }

  /** Malha por "surface nets": um vértice por célula atravessada pela pele. */
  mesh(cell) {
    const { min, max } = this.bounds();
    const pad = cell * 3;
    const n = min.map((v, i) => Math.ceil((max[i] - v + pad * 2) / cell) + 1);
    const [nx, ny, nz] = n;
    const [x0, y0, z0] = min.map((v) => v - pad);
    const field = new Float32Array(nx * ny * nz).fill(1);
    const at = (i, j, k) => i + nx * (j + ny * k);

    // Por blocos: longe da pele não vale a pena calcular ponto a ponto.
    const B = 6;
    const skip = B * cell * 0.87 * 1.7;
    for (let bk = 0; bk < nz; bk += B) for (let bj = 0; bj < ny; bj += B) for (let bi = 0; bi < nx; bi += B) {
      const mid = this.distance(x0 + (bi + B / 2) * cell, y0 + (bj + B / 2) * cell, z0 + (bk + B / 2) * cell);
      const far = Math.abs(mid) > skip;
      for (let k = bk; k < Math.min(bk + B, nz); k++) for (let j = bj; j < Math.min(bj + B, ny); j++) for (let i = bi; i < Math.min(bi + B, nx); i++) {
        field[at(i, j, k)] = far ? mid : this.distance(x0 + i * cell, y0 + j * cell, z0 + k * cell);
      }
    }

    const positions = [];
    const index = [];
    const ids = new Int32Array(nx * ny * nz).fill(-1);
    const corner = new Float32Array(8);
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let mask = 0;
      for (let c = 0; c < 8; c++) {
        corner[c] = field[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))];
        if (corner[c] < 0) mask |= 1 << c;
      }
      if (mask === 0 || mask === 255) continue;
      let sx = 0, sy = 0, sz = 0, count = 0;
      for (let a = 0; a < 8; a++) for (let axis = 0; axis < 3; axis++) {
        const b = a | (1 << axis);
        if (b === a || corner[a] < 0 === corner[b] < 0) continue;
        const t = corner[a] / (corner[a] - corner[b]);
        sx += (a & 1) + (axis === 0 ? t : 0);
        sy += ((a >> 1) & 1) + (axis === 1 ? t : 0);
        sz += (a >> 2) + (axis === 2 ? t : 0);
        count++;
      }
      ids[at(i, j, k)] = positions.length / 3;
      positions.push(x0 + (i + sx / count) * cell, y0 + (j + sy / count) * cell, z0 + (k + sz / count) * cell);
    }

    const quad = (a, b, c, d, flip) => {
      if (a < 0 || b < 0 || c < 0 || d < 0) return;
      if (flip) index.push(a, c, b, a, d, c);
      else index.push(a, b, c, a, c, d);
    };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const here = field[at(i, j, k)] < 0;
      if (here !== field[at(i + 1, j, k)] < 0) {
        quad(ids[at(i, j - 1, k - 1)], ids[at(i, j, k - 1)], ids[at(i, j, k)], ids[at(i, j - 1, k)], !here);
      }
      if (here !== field[at(i, j + 1, k)] < 0) {
        quad(ids[at(i - 1, j, k - 1)], ids[at(i - 1, j, k)], ids[at(i, j, k)], ids[at(i, j, k - 1)], !here);
      }
      if (here !== field[at(i, j, k + 1)] < 0) {
        quad(ids[at(i - 1, j - 1, k)], ids[at(i, j - 1, k)], ids[at(i, j, k)], ids[at(i - 1, j, k)], !here);
      }
    }

    // Encosta cada vértice à pele verdadeira e tira a normal do próprio campo.
    const normals = new Float32Array(positions.length);
    const nrm = new THREE.Vector3();
    for (let v = 0; v < positions.length; v += 3) {
      const d = this.distance(positions[v], positions[v + 1], positions[v + 2]);
      this.normal(positions[v], positions[v + 1], positions[v + 2], nrm);
      const push = Math.max(-cell, Math.min(cell, d)) * 0.8;
      positions[v] -= nrm.x * push;
      positions[v + 1] -= nrm.y * push;
      positions[v + 2] -= nrm.z * push;
      normals.set([nrm.x, nrm.y, nrm.z], v);
    }
    return { positions: new Float32Array(positions), normals, index };
  }

  /** Quanto cada osso puxa cada vértice, alisado ao longo da malha para dobrar bem. */
  weights(positions, index, boneIndex, boneCount, passes = 5) {
    const count = positions.length / 3;
    let w = new Float32Array(count * boneCount);
    const near = new Float32Array(this.solids.length);
    for (let v = 0; v < count; v++) {
      let best = 1e3;
      this.solids.forEach((s, i) => {
        near[i] = distanceTo(s, positions[v * 3], positions[v * 3 + 1], positions[v * 3 + 2]);
        best = Math.min(best, near[i]);
      });
      let sum = 0;
      this.solids.forEach((s, i) => {
        const pull = Math.exp(-(near[i] - best) / s.soft);
        w[v * boneCount + boneIndex.get(s.bone)] += pull;
        sum += pull;
      });
      for (let b = 0; b < boneCount; b++) w[v * boneCount + b] /= sum;
    }
    for (let pass = 0; pass < passes; pass++) {
      const next = Float32Array.from(w);
      const total = new Float32Array(count).fill(1);
      for (let t = 0; t < index.length; t += 3) for (let e = 0; e < 3; e++) {
        const a = index[t + e], b = index[t + ((e + 1) % 3)];
        for (let bone = 0; bone < boneCount; bone++) next[a * boneCount + bone] += w[b * boneCount + bone];
        total[a]++;
      }
      for (let v = 0; v < count; v++) for (let b = 0; b < boneCount; b++) next[v * boneCount + b] /= total[v];
      w = next;
    }
    return w;
  }
}

/** Fica com os quatro ossos mais fortes de cada vértice, como a placa gráfica pede. */
export function packWeights(w, boneCount) {
  const count = w.length / boneCount;
  const skinIndex = new Uint16Array(count * 4);
  const skinWeight = new Float32Array(count * 4);
  for (let v = 0; v < count; v++) {
    let sum = 0;
    for (let slot = 0; slot < 4; slot++) {
      let best = -1, value = 0;
      for (let b = 0; b < boneCount; b++) {
        const x = w[v * boneCount + b];
        if (x <= value) continue;
        let used = false;
        for (let s = 0; s < slot; s++) if (skinIndex[v * 4 + s] === b && skinWeight[v * 4 + s] > 0) used = true;
        if (!used) { best = b; value = x; }
      }
      if (best < 0) break;
      skinIndex[v * 4 + slot] = best;
      skinWeight[v * 4 + slot] = value;
      sum += value;
    }
    for (let slot = 0; slot < 4; slot++) skinWeight[v * 4 + slot] /= sum;
  }
  return { skinIndex, skinWeight };
}
