// Roupa e adereços feitos à medida: ajustam-se à pele de cada espécie e dobram com ela.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { packWeights } from './sdf.js';

const { sin, cos, PI, min, max, abs, sqrt } = Math;
const smooth = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const WHITE = '#fff7ea', GOLD = '#f2b632';

/** Tudo o que os bichos podem vestir. `color` é a cor de origem; os `tintable` aceitam outra. */
export const WARDROBE = [
  { slot: 'cabeca', name: 'Cabeça', options: [
    { id: 'gorro', name: 'Gorro com pompom', icon: '🧶', tintable: true, color: '#e4572e' },
    { id: 'palha', name: 'Chapéu de palha', icon: '👒', tintable: true, color: '#d9483b' },
    { id: 'cartola', name: 'Cartola', icon: '🎩', tintable: true, color: '#3b3558' },
    { id: 'boina', name: 'Boina', icon: '🎨', tintable: true, color: '#b23a48' },
    { id: 'festa', name: 'Chapéu de festa', icon: '🎉', tintable: true, color: '#3aa6a0' },
    { id: 'flores', name: 'Coroa de flores', icon: '🌸', tintable: true, color: '#f07ba0' },
    { id: 'coroa', name: 'Coroa', icon: '👑', tintable: true, color: '#d9384f' },
    { id: 'laco', name: 'Laço na cabeça', icon: '🎀', tintable: true, color: '#ef5d88' },
  ] },
  { slot: 'pescoco', name: 'Pescoço', options: [
    { id: 'fio', name: 'Fio de lã', icon: '🧵', tintable: true, color: '#e4572e' },
    { id: 'laco', name: 'Laço', icon: '🎀', tintable: true, color: '#e23d4e' },
    { id: 'coleira', name: 'Coleira com guizo', icon: '🔔', tintable: true, color: '#3d7fd4' },
    { id: 'cachecol', name: 'Cachecol', icon: '🧣', tintable: true, color: '#d9483b' },
    { id: 'medalha', name: 'Medalha do coração', icon: '🏅', tintable: true, color: '#e23d4e', bond: 95 },
    { id: 'lenco', name: 'Lenço', icon: '🟥', tintable: true, color: '#d9384f' },
  ] },
  { slot: 'corpo', name: 'Corpo', options: [
    { id: 'camisola', name: 'Camisola às riscas', icon: '👕', tintable: true, color: '#3d7fd4' },
    { id: 'capa', name: 'Capa', icon: '🦸', tintable: true, color: '#c8324a' },
    { id: 'vestido', name: 'Vestido com saia', icon: '👗', tintable: true, color: '#f07ba0' },
    { id: 'colete', name: 'Colete', icon: '🦺', tintable: true, color: '#5b8f5a' },
  ] },
  { slot: 'cara', name: 'Óculos', options: [
    { id: 'redondos', name: 'Óculos redondos', icon: '👓', tintable: true, color: '#7a4a2c' },
    { id: 'sol', name: 'Óculos de sol', icon: '🕶️', tintable: true, color: '#2f2b3a' },
    { id: 'coracoes', name: 'Óculos de corações', icon: '💗', tintable: true, color: '#ef4f7c' },
  ] },
  { slot: 'patas', name: 'Patas', options: [
    { id: 'botinhas', name: 'Botinhas', icon: '🥾', tintable: true, color: '#e0a526' },
    { id: 'meias', name: 'Meias às riscas', icon: '🧦', tintable: true, color: '#d9483b' },
    { id: 'sapatinhos', name: 'Sapatinhos com laço', icon: '👞', tintable: true, color: '#c8324a' },
  ] },
];

/** Cor do pedacinho de lã que cada espécie trazia quando se perdeu. */
const WOOL = { gatinho: '#e2342f', coelho: '#ffd02e', pato: '#3a86e0', ourico: '#f58220', cachorro: '#3fae52', ovelha: '#a259d9', lontra: '#25b8b0', coruja: '#f06aa8', raposa: '#fff1d6', tartaruga: '#9a5b32' };
export const wool = (species) => WOOL[species] ?? '#e2342f';

export const findOption = (slot, id) => WARDROBE.find((s) => s.slot === slot)?.options.find((o) => o.id === id) ?? null;

// ---- ferramentas -------------------------------------------------------------

function paintAll(g, color) {
  const n = g.attributes.position.count, out = new Float32Array(n * 3);
  const c = new THREE.Color();
  const p = g.attributes.position;
  for (let i = 0; i < n; i++) {
    c.set(typeof color === 'function' ? color(p.getX(i), p.getY(i), p.getZ(i)) : color).toArray(out, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(out, 3));
  for (const name of ['uv', 'uv1']) g.deleteAttribute(name);
  return g.index ? g.toNonIndexed() : g;
}

const ball = (r, x = 0, y = 0, z = 0, s = [1, 1, 1], detail = 18) => new THREE.SphereGeometry(r, detail, Math.ceil(detail * 0.65)).scale(...s).translate(x, y, z);
const lathe = (points, n = 40) => new THREE.LatheGeometry((points[0][1] > points.at(-1)[1] ? points.toReversed() : points).map(([x, y]) => new THREE.Vector2(x, y)), n);
const ring = (r, tube, y = 0, n = 40) => new THREE.TorusGeometry(r, tube, 10, n).rotateX(PI / 2).translate(0, y, 0);

function bow(size, color, dark) {
  const parts = [];
  for (const s of [1, -1]) {
    const loop = new THREE.SphereGeometry(1, 20, 14);
    const p = loop.attributes.position;
    // Gota: estreita junto ao nó e larga na ponta, com uma prega ao meio.
    for (let i = 0; i < p.count; i++) {
      const t = (p.getX(i) + 1) / 2;
      const w = 0.28 + 0.72 * smooth(0, 0.75, t);
      p.setXYZ(i, p.getX(i), p.getY(i) * w, p.getZ(i) * (0.35 + 0.3 * w) - 0.14 * (1 - abs(p.getY(i))) * w);
    }
    loop.scale(size * 0.56, size * 0.56, size * 0.5).rotateZ(0.16).translate(size * 0.55, 0.03 * size, 0);
    if (s < 0) { loop.scale(-1, 1, 1); flip(loop); }
    loop.computeVertexNormals();
    parts.push(paintAll(loop, color));
    const tail = new THREE.CapsuleGeometry(size * 0.15, size * 0.5, 4, 10).scale(1, 1, 0.3).rotateZ(s * 0.5).translate(s * size * 0.27, -size * 0.45, -size * 0.04);
    parts.push(paintAll(tail, dark));
  }
  parts.push(paintAll(ball(size * 0.2, 0, 0, size * 0.06, [1, 1.05, 0.9]), dark));
  return mergeGeometries(parts);
}

function flip(g) {
  const i = g.index.array;
  for (let t = 0; t < i.length; t += 3) [i[t], i[t + 1]] = [i[t + 1], i[t]];
}

const shade = (hex, k) => new THREE.Color(hex).multiplyScalar(k);
const pale = (hex, k = 0.7) => new THREE.Color(hex).lerp(new THREE.Color(WHITE), k);

/** Recorta um pedaço da pele e afasta-o um pouco: serve de tecido. `field` > 0 fica. */
function shell(shape, { field, push, pattern = () => -1, tones }) {
  const P = shape.position.array, N = shape.normal.array;
  const count = P.length / 3, bones = shape.bones.length;
  const f = new Float32Array(count);
  const headBones = shape.bones.flatMap((b, i) => (/^(head|ear|beak)/.test(b.name) ? [i] : []));
  for (let v = 0; v < count; v++) {
    // A roupa nunca sobe para a cabeça.
    const head = headBones.reduce((sum, b) => sum + shape.weights[v * bones + b], 0);
    f[v] = shape.tips?.[v] ? -1 : min(field(P[v * 3], P[v * 3 + 1], P[v * 3 + 2], v), (0.3 - head) * 0.06);
  }
  const ids = new Map(), pos = [], nor = [], weave = [], wei = [], index = [];
  const add = (a, b, t) => {
    const key = t === 0 ? a : `${min(a, b)}:${max(a, b)}`;
    if (ids.has(key)) return ids.get(key);
    const mix = (arr, size, k) => arr[a * size + k] + (arr[b * size + k] - arr[a * size + k]) * t;
    const p = [0, 1, 2].map((k) => mix(P, 3, k)), n = [0, 1, 2].map((k) => mix(N, 3, k));
    const inside = max(0, f[a] + (f[b] - f[a]) * t);
    // Na bainha o tecido encosta à pele, por isso não se vê por baixo.
    const out = 0.0008 + push(...p, inside) * sqrt(smooth(0, 0.008, inside));
    pos.push(p[0] + n[0] * out, max(p[1] + n[1] * out, min(p[1], 0.001)), p[2] + n[2] * out);
    nor.push(...n);
    weave.push(inside, pattern(...p));
    for (let k = 0; k < bones; k++) wei.push(mix(shape.weights, bones, k));
    ids.set(key, pos.length / 3 - 1);
    return pos.length / 3 - 1;
  };
  const I = shape.index;
  for (let t = 0; t < I.length; t += 3) {
    const poly = [];
    for (let e = 0; e < 3; e++) {
      const a = I[t + e], b = I[t + ((e + 1) % 3)];
      if (f[a] > 0) poly.push(add(a, a, 0));
      if (f[a] > 0 !== f[b] > 0) poly.push(a < b ? add(a, b, f[a] / (f[a] - f[b])) : add(b, a, f[b] / (f[b] - f[a])));
    }
    for (let e = 2; e < poly.length; e++) index.push(poly[0], poly[e - 1], poly[e]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('weave', new THREE.Float32BufferAttribute(weave, 2));
  ['color', 'toneB', 'toneHem'].forEach((name, i) => {
    const c = new THREE.Color(tones[i]), n = pos.length / 3;
    g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(n * 3).map((_, k) => [c.r, c.g, c.b][k % 3]), 3));
  });
  g.setIndex(index);
  g.computeVertexNormals();
  const { skinIndex, skinWeight } = packWeights(new Float32Array(wei), bones);
  g.setAttribute('skinIndex', new THREE.BufferAttribute(skinIndex, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(skinWeight, 4));
  return g;
}

/** Prende uma peça solta aos ossos da pele mais próxima. */
function skinTo(shape, g) {
  const P = shape.position.array, p = g.attributes.position.array;
  // Só interessa a pele que está perto da peça.
  g.computeBoundingBox();
  const box = g.boundingBox.clone().expandByScalar(0.04), at = V(0, 0, 0), near = [];
  for (let k = 0; k < P.length; k += 3) if (!shape.tips?.[k / 3] && box.containsPoint(at.fromArray(P, k))) near.push(k);
  // Por ordem de altura: procura-se do nível do ponto para fora e para-se quando já não pode haver melhor.
  near.sort((a, b) => P[a + 1] - P[b + 1]);
  const si = new Uint16Array((p.length / 3) * 4), sw = new Float32Array((p.length / 3) * 4);
  for (let v = 0; v < p.length / 3; v++) {
    let best = 0, d = 1e9;
    const y = p[v * 3 + 1];
    let hi = 0, end = near.length;
    while (hi < end) { const m = (hi + end) >> 1; if (P[near[m] + 1] < y) hi = m + 1; else end = m; }
    for (let step = 1, i = hi; step >= -1; step -= 2, i = hi - 1) {
      for (; i >= 0 && i < near.length; i += step) {
        const k = near[i], dy = (P[k + 1] - y) ** 2;
        if (dy >= d) break;
        const e = dy + (P[k] - p[v * 3]) ** 2 + (P[k + 2] - p[v * 3 + 2]) ** 2;
        if (e < d) { d = e; best = k / 3; }
      }
    }
    for (let s = 0; s < 4; s++) {
      si[v * 4 + s] = shape.skinIndex.array[best * 4 + s];
      sw[v * 4 + s] = shape.skinWeight.array[best * 4 + s];
    }
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  return g;
}

/** Medidas de alfaiate: volta do pescoço, topo da cabeça e tamanho do tronco. */
function measure(shape, species) {
  if (shape.measures) return shape.measures;
  const at = (n) => shape.bones[shape.boneIndex.get(n)].at;
  const { body } = shape;
  const neck = at('neck'), head = at('head');
  const fit = species.fit ?? {};
  const axis = head.clone().sub(neck).normalize().lerp(V(0, 1, 0), 0.35).normalize();
  const center = neck.clone().addScaledVector(axis, fit.neckUp ?? 0);
  const side = V(1, 0, 0), front = side.clone().cross(axis).normalize();
  if (front.z < 0) front.negate();
  const spokes = 40, radii = [];
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * PI * 2;
    const dir = front.clone().multiplyScalar(cos(a)).addScaledVector(side, sin(a));
    let r = 0.02;
    while (r < 0.16 && body.distance(center.x + dir.x * r, center.y + dir.y * r, center.z + dir.z * r) < 0) r += 0.0015;
    radii.push(r);
  }
  // Onde o queixo ou as costas se metem à frente, segue a média para não saltar.
  const typical = [...radii].sort((a, b) => a - b)[Math.floor(spokes * 0.4)];
  const even = radii.map((r) => min(r, typical * (fit.neckMax ?? 1.22)));
  const neckPoint = (a, extra = 0, drop = 0) => {
    const u = (((a / (PI * 2)) % 1) + 1) % 1 * spokes, i = Math.floor(u), t = u - i;
    const r = even[i % spokes] * (1 - t) + even[(i + 1) % spokes] * t + extra;
    return center.clone().addScaledVector(front, cos(a) * r).addScaledVector(side, sin(a) * r).addScaledVector(axis, -drop);
  };
  const hatZ = fit.hatZ ?? head.z + 0.02;
  const top = body.hit(V(0, 1, hatZ), V(0, -1, 0), 1.2);
  const up = body.normal(top.x, top.y, top.z).lerp(V(0, 1, 0), 0.55).normalize();
  return (shape.measures = {
    neck: center, axis, front, neckPoint, radius: typical, top, up, hat: fit.hat ?? 1,
    chest: at('chest'), hips: at('hips'), bodyBone: at('body'), sleeve: fit.sleeve ?? 0.52, upright: !!fit.upright,
  });
}

function neckTube(m, r, { extra = 0, drop = 0, wave = 0 } = {}) {
  const points = Array.from({ length: 36 }, (_, i) => {
    const a = (i / 36) * PI * 2;
    return m.neckPoint(a, extra, drop + wave * sin(a * 3));
  });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, true), 72, r, 10, true);
}

/** Leva uma peça feita na origem (virada para +Z) para a frente do pescoço. */
function toFront(m, g, { out = 0.006, drop = 0, angle = 0 } = {}) {
  const p = m.neckPoint(angle, out, drop);
  const z = p.clone().sub(m.neck).normalize().lerp(m.front, 0.4).normalize();
  const x = m.axis.clone().cross(z).normalize();
  return g.applyMatrix4(new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z).setPosition(p));
}

// ---- peças ---------------------------------------------------------------------

const HATS = {
  gorro: (c) => [
    paintAll(lathe([[0.074, 0], [0.074, 0.022], [0.066, 0.05], [0.046, 0.078], [0.02, 0.092], [0.001, 0.095]]), (x, y, z) => (sin(Math.atan2(z, x) * 14) > 0.2 ? c : shade(c, 0.86))),
    paintAll(ring(0.072, 0.0125, 0.008), pale(c, 0.85)),
    ...Array.from({ length: 20 }, (_, i) => { const y = 1 - (i + 0.5) / 10, r = sqrt(1 - y * y), a = i * 2.4; return paintAll(ball(0.0115, cos(a) * r * 0.017, 0.106 + y * 0.017, sin(a) * r * 0.017, [1, 1, 1], 8), pale(c, 0.85)); }),
  ],
  palha: (c) => [
    paintAll(lathe([[0.001, 0.055], [0.034, 0.054], [0.052, 0.044], [0.058, 0.012], [0.07, 0.003], [0.118, -0.006], [0.12, -0.01], [0.07, -0.002], [0.056, 0.004]], 48), (x, y, z) => (sin(Math.hypot(x, z) * 700) * 0.5 + sin(Math.atan2(z, x) * 40) * 0.5 > 0 ? '#f3cf7a' : '#e5b958')),
    paintAll(ring(0.0575, 0.0068, 0.014).scale(1, 1.4, 1), c),
    bow(0.022, new THREE.Color(c), shade(c, 0.8)).translate(0.03, 0.018, 0.055),
  ],
  cartola: (c) => [
    paintAll(lathe([[0.001, 0.096], [0.05, 0.096], [0.055, 0.092], [0.047, 0.01], [0.052, 0.003], [0.082, 0.004], [0.086, 0.01], [0.087, 0.004], [0.08, -0.003], [0.044, -0.003]], 44), c),
    paintAll(ring(0.0482, 0.0055, 0.017).scale(1, 1.7, 1), GOLD),
  ],
  boina: (c) => [
    paintAll(ball(0.078, 0.012, 0.025, -0.004, [1, 0.42, 1], 28).rotateZ(-0.14), c),
    paintAll(ring(0.05, 0.007, 0.003), shade(c, 0.75)),
    paintAll(new THREE.CapsuleGeometry(0.0035, 0.012, 3, 8).translate(0.018, 0.062, -0.004), shade(c, 0.75)),
  ],
  festa: (c) => [
    paintAll(new THREE.ConeGeometry(0.048, 0.11, 32, 12).translate(0, 0.055, 0), (x, y, z) => (sin(Math.atan2(z, x) * 3 + y * 110) > 0.25 ? WHITE : c)),
    paintAll(ball(0.016, 0, 0.113, 0), GOLD),
    paintAll(ring(0.047, 0.006, 0.003), GOLD),
  ],
  flores: (c) => [
    paintAll(ring(0.066, 0.0055, 0.006), '#4f9a4b'),
    ...Array.from({ length: 9 }, (_, i) => {
      const a = (i / 9) * PI * 2, tone = [c, WHITE, '#ffd84d'][i % 3], r = i % 3 === 0 ? 0.0125 : 0.0095;
      const petals = Array.from({ length: 5 }, (_, k) => paintAll(ball(r, cos(k * 1.257) * r * 1.05, sin(k * 1.257) * r * 1.05, 0, [1, 1, 0.55], 10), tone));
      return mergeGeometries([...petals, paintAll(ball(r * 0.8, 0, 0, r * 0.45, [1, 1, 0.7], 10), i % 3 === 2 ? '#e8862e' : GOLD)]).rotateX(-0.45).rotateY(PI / 2 - a).translate(cos(a) * 0.069, 0.013, sin(a) * 0.069);
    }),
  ],
  coroa: (c) => [
    paintAll(new THREE.CylinderGeometry(0.05, 0.046, 0.022, 40, 1, true).translate(0, 0.012, 0), GOLD),
    paintAll(new THREE.CylinderGeometry(0.0485, 0.0445, 0.022, 40, 1, true).scale(-1, 1, 1).translate(0, 0.012, 0), '#c98f1f'),
    paintAll(ring(0.0465, 0.0045, 0.002), GOLD),
    ...Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * PI * 2; return mergeGeometries([paintAll(new THREE.ConeGeometry(0.014, 0.036, 12).scale(1, 1, 0.45).translate(0, 0.036, 0), GOLD), paintAll(ball(0.0062, 0, 0.056, 0), GOLD), paintAll(ball(0.0062, 0, 0.012, 0.004), i % 2 ? c : '#4ab3d6')]).rotateY(PI / 2 - a).translate(cos(a) * 0.0485, 0, sin(a) * 0.0485); }),
  ],
  laco: (c) => [bow(0.056, new THREE.Color(c), shade(c, 0.8)).translate(0, 0.02, 0.012)],
};

const NECK = {
  fio(m, c) {
    const loose = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0, 0), V(0.012, -0.018, 0.008), V(0.004, -0.036, 0.006), V(0.018, -0.052, 0.004)]), 18, 0.0032, 7);
    const loop = new THREE.TorusGeometry(0.012, 0.0032, 7, 20).scale(1.3, 0.8, 1).rotateZ(0.5).translate(-0.014, 0.002, 0.004);
    return [paintAll(neckTube(m, 0.0038, { extra: 0.001, wave: 0.002 }), c), paintAll(neckTube(m, 0.0034, { extra: 0.0015, drop: 0.007, wave: -0.002 }), shade(c, 0.88)),
      ...[loose, loop, ball(0.0075)].map((g) => paintAll(toFront(m, g), c))];
  },
  laco: (m, c) => [paintAll(neckTube(m, 0.006), shade(c, 0.85)), toFront(m, bow(0.056, new THREE.Color(c), shade(c, 0.8)), { out: 0.012 })],
  coleira: (m, c) => [paintAll(neckTube(m, 0.0075), c),
    paintAll(toFront(m, ball(0.0155, 0, -0.014, 0.006)), GOLD), paintAll(toFront(m, ring(0.0157, 0.002, -0.014).translate(0, 0, 0.006)), '#c98f1f'), paintAll(toFront(m, ball(0.0042, 0, -0.021, 0.0185)), '#5b3d1e')],
  cachecol(m, c) {
    const stripe = pale(c, 0.8);
    const end = (x, tilt, len) => paintAll(toFront(m, new THREE.CapsuleGeometry(0.0165, len, 6, 14, 14).scale(1, 1, 0.42).translate(0, -len * 0.55, 0.004).rotateZ(tilt), { out: 0.012, angle: x }), () => c);
    const wrap = neckTube(m, 0.0165, { extra: 0.004, drop: 0.002 });
    const band = (g) => { const p = g.attributes.position, k = g.attributes.color, s = new THREE.Color(stripe); for (let i = 0; i < p.count; i++) if (sin((m.neck.y - p.getY(i)) * 260) > 0.35) k.setXYZ(i, s.r, s.g, s.b); return g; };
    return [paintAll(wrap, c), band(end(0.42, 0.1, 0.075)), band(end(0.62, 0.32, 0.055)), paintAll(toFront(m, ball(0.019, 0, 0, 0.004, [1, 1, 0.7]), { out: 0.008, angle: 0.5 }), shade(c, 0.88))];
  },
  medalha(m, c) {
    const heart = new THREE.Shape(Array.from({ length: 36 }, (_, i) => { const t = (i / 36) * PI * 2; return new THREE.Vector2(sin(t) ** 3 * 0.011, (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) * 0.0007); }));
    const disc = new THREE.CylinderGeometry(0.022, 0.022, 0.006, 32).rotateX(PI / 2).translate(0, -0.024, 0.009);
    const mark = new THREE.ExtrudeGeometry(heart, { depth: 0.003, bevelEnabled: false }).translate(0, -0.024, 0.012);
    return [paintAll(neckTube(m, 0.006), c), paintAll(toFront(m, disc), GOLD), paintAll(toFront(m, new THREE.TorusGeometry(0.022, 0.0026, 8, 32).translate(0, -0.024, 0.011)), '#c98f1f'), paintAll(toFront(m, mark), c)];
  },
  lenco: (m, c) => [paintAll(neckTube(m, 0.0085, { extra: 0.001 }), c)],
};

const below = (m) => (x, y, z) => (m.neck.x - x) * m.axis.x + (m.neck.y - y) * m.axis.y + (m.neck.z - z) * m.axis.z;

/** Zona coberta por roupa: abaixo da gola, e tudo o que fica por trás do pescoço. */
const covered = (m) => {
  const depth = below(m);
  return (x, y, z) => max(depth(x, y, z), (m.neck.z - 0.012 - z) * 0.9) - 0.004;
};
const dots = (u, v, size, r) => r - Math.hypot((((u / size) % 1) + 1.5) % 1 - 0.5, (((v / size) % 1) + 1.5) % 1 - 0.5);

const CLOTH = {
  /** Lenço de bico sobre o peito. */
  lenco(m, c) {
    const depth = below(m), L = m.radius * 1.35;
    return {
      field: (x, y, z) => { const d = depth(x, y, z); return z > m.neck.z - 0.01 ? min(d + 0.004, (L - d) * 0.8 - abs(x) * 1.05, y - m.chest.y * 0.5) : -1; },
      push: () => 0.006, pattern: (x, y, z) => dots(x, depth(x, y, z), 0.023, 0.27), tones: [c, WHITE, WHITE],
    };
  },
  camisola(m, c) {
    const zone = covered(m), back = m.hips.z + 0.012;
    if (m.upright) return { field: (x, y, z) => min(zone(x, y, z), y - m.chest.y * m.sleeve), push: () => 0.0068, pattern: (x, y) => sin(y * 190) - 0.2, tones: [c, WHITE, pale(c, 0.85)] };
    return { field: (x, y, z) => min(zone(x, y, z), z - back, y - m.chest.y * m.sleeve), push: () => 0.0068, pattern: (x, y, z) => sin((z - y * 0.15) * 190) - 0.2, tones: [c, WHITE, pale(c, 0.85)] };
  },
  colete(m, c) {
    const zone = covered(m), back = m.bodyBone.z - 0.025;
    // Aberto à frente e sem mangas.
    return { field: (x, y, z) => min(zone(x, y, z), z - back, y - m.chest.y * 0.72, max(abs(x) - 0.012 - max(0, m.neck.y - y) * 0.15, m.chest.z + 0.02 - z)), push: () => 0.007, tones: [c, c, GOLD] };
  },
  capa(m, c) {
    const zone = covered(m), end = m.hips.z - 0.055;
    if (m.upright) return { field: (x, y, z) => min(zone(x, y, z), y - m.chest.y * 0.5, m.neck.z + 0.02 - z), push: (x, y) => 0.008 + 0.022 * smooth(m.neck.y, m.chest.y * 0.5, y) * (1 + 0.35 * sin(x * 130)), tones: [c, c, GOLD] };
    return { field: (x, y, z) => min(zone(x, y, z), z - end, y - m.chest.y * 0.86, m.neck.z + 0.05 - z), push: (x, y, z) => 0.008 + 0.018 * smooth(m.neck.z, end, z) * (1 + 0.35 * sin(x * 130)), tones: [c, c, GOLD] };
  },
  vestido(m, c) {
    const zone = covered(m), back = m.bodyBone.z - 0.03;
    if (m.upright) return { field: (x, y, z) => min(zone(x, y, z), y - m.chest.y * 0.7), push: () => 0.0068, pattern: (x, y, z) => dots(Math.atan2(x, z - m.chest.z) * m.radius, y, 0.024, 0.2), tones: [c, WHITE, WHITE] };
    return { field: (x, y, z) => min(zone(x, y, z), z - back, y - m.chest.y * 0.66), push: () => 0.0068, pattern: (x, y, z, a = Math.atan2(x, y - m.chest.y) * m.radius) => dots(a, z, 0.024, 0.2), tones: [c, WHITE, WHITE] };
  },
};

/** Saia de folhos à volta da cintura. */
function skirt(shape, m, c) {
  // Nos bichos de pé a saia cai para baixo; nos de quatro patas abre-se para trás.
  const along = m.upright ? V(0, -1, 0) : V(0, 0, -1), up = m.upright ? V(0, 0, 1) : V(0, 1, 0);
  const center = m.upright ? V(0, m.chest.y * 0.76, m.bodyBone.z) : V(0, m.bodyBone.y, m.bodyBone.z - 0.022), parts = [], at = V(0, 0, 0);
  const spokes = 96;
  [[0.044, 0.044, c], [0.056, 0.03, pale(c, 0.6)]].forEach(([length, flare, color], layer) => {
    const pos = [], idx = [];
    for (let i = 0; i <= spokes; i++) {
      const a = (i / spokes) * PI * 2, dir = V(sin(a), 0, 0).addScaledVector(up, cos(a));
      let r = 0.03;
      while (r < 0.2 && shape.body.distance(...at.copy(center).addScaledVector(dir, r)) < 0) r += 0.002;
      for (let k = 0; k <= 5; k++) {
        const t = k / 5, wave = sin(a * 12 + layer) * 0.0085 * t;
        const out = r + 0.004 + flare * t + wave;
        at.copy(center).addScaledVector(dir, out).addScaledVector(along, length * t - 0.004 - cos(a * 12 + layer) * 0.004 * t);
        pos.push(at.x, max(0.02, at.y), at.z);
      }
      if (i < spokes) for (let k = 0; k < 5; k++) { const p = i * 6 + k; idx.push(p, p + 6, p + 1, p + 1, p + 6, p + 7); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    parts.push(paintAll(g, color));
  });
  return mergeGeometries(parts);
}

/** Armação à medida dos olhos de cada espécie, em coordenadas da cabeça. */
function glasses(shape, species, id, c) {
  const { at, dir, w, h } = species.face.eye;
  const size = max(w, h) * (id === 'coracoes' ? 1.3 : 1.16), wire = max(0.0022, size * 0.085);
  // Olham quase em frente, mesmo quando os olhos estão mais para os lados.
  const look = V(...dir).normalize().lerp(V(0, 0, 1), 0.35).normalize();
  const eye = shape.body.hit(V(...at).addScaledVector(look, 0.2), look.clone().negate(), 0.6);
  const lensAt = eye.clone().addScaledVector(look, 0.013);
  const x = V(0, 1, 0).cross(look).normalize(), place = new THREE.Matrix4().makeBasis(x, look.clone().cross(x), look).setPosition(lensAt);
  let rim = new THREE.TorusGeometry(size, wire, 8, 36), lens = null;
  if (id === 'coracoes') {
    const heart = Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * PI * 2; return V(sin(t) ** 3 * size * 1.02, ((13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) / 15 + 0.1) * size, 0); });
    rim = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(heart, true), 60, wire, 8, true);
    lens = new THREE.ShapeGeometry(new THREE.Shape(heart.map((p) => new THREE.Vector2(p.x, p.y))));
  } else if (id === 'sol') lens = new THREE.CircleGeometry(size, 32);
  const half = [paintAll(rim, c)];
  if (lens) half.push(paintAll(lens, id === 'sol' ? '#39405c' : pale(c, 0.35)));
  const lensGroup = mergeGeometries(half).applyMatrix4(place);
  // Haste: do lado da lente até à face, por trás do olho.
  const outer = V(size, 0, 0).applyMatrix4(place), back = V(outer.x * 1.35, outer.y + 0.004, species.fit?.hatZ ?? shape.bones[shape.boneIndex.get('head')].at.z);
  const end = shape.body.hit(V(0.4, back.y, back.z), V(-1, 0, 0), 0.6) ?? back;
  const mid = outer.clone().lerp(end, 0.5); mid.x = max(outer.x, end.x) + 0.004;
  const arm = paintAll(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(outer, mid, end), 12, wire * 0.9, 6), c);
  const side = mergeGeometries([lensGroup, arm]);
  const other = side.clone().scale(-1, 1, 1);
  for (const { array, itemSize } of Object.values(other.attributes)) for (let i = 0; i < array.length; i += itemSize * 3) for (let k = 0; k < itemSize; k++) [array[i + k], array[i + itemSize + k]] = [array[i + itemSize + k], array[i + k]];
  const inner = V(-size, 0, 0).applyMatrix4(place);
  const top = V(0, inner.y + size * 0.22, inner.z + 0.004), from = V(max(inner.x, 0.001), inner.y, inner.z);
  const bridge = paintAll(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(from, top, V(-from.x, from.y, from.z)), 10, wire, 6), c);
  return mergeGeometries([side, other, bridge]);
}

/** Calçado: a pele das patas até certa altura, com sola e bainha. */
const SHOES = {
  botinhas: (hip, c) => ({ top: hip * 0.42, push: () => 0.0055, pattern: (x, y) => 0.007 - y, tones: [c, shade(c, 0.45), WHITE] }),
  meias: (hip, c) => ({ top: hip * 0.55, push: () => 0.0032, pattern: (x, y) => sin(y * 330), tones: [c, WHITE, c] }),
  sapatinhos: (hip, c) => ({ top: hip * 0.24, push: () => 0.005, pattern: (x, y) => 0.006 - y, tones: [c, shade(c, 0.4), c] }),
};

function shoes(shape, id, c) {
  const at = (n) => shape.bones[shape.boneIndex.get(n)].at, bones = shape.bones.length;
  const legs = shape.bones.flatMap((b, i) => (/^[FB][LR]\d/.test(b.name) ? [i] : []));
  const { top, ...look } = SHOES[id](at('BL1').y, c);
  const leg = (v) => legs.reduce((sum, b) => sum + shape.weights[v * bones + b], 0);
  return shell(shape, { ...look, field: (x, y, z, v) => min(top - y, (leg(v) - 0.5) * 0.08) });
}

const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });

/** Tecido: o padrão e a bainha decidem-se por pixel, para as riscas ficarem direitas. */
const cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide });
cloth.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec2 weave;\nattribute vec3 toneB, toneHem;\nvarying vec2 vWeave;\nvarying vec3 vToneB, vToneHem;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWeave = weave; vToneB = toneB; vToneHem = toneHem;');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec2 vWeave;\nvarying vec3 vToneB, vToneHem;')
    .replace('#include <color_fragment>', `#include <color_fragment>
float w = fwidth(vWeave.y) + 1e-4, h = fwidth(vWeave.x) + 1e-5;
diffuseColor.rgb = mix(diffuseColor.rgb, vToneB, smoothstep(-w, w, vWeave.y));
diffuseColor.rgb = mix(vToneHem, diffuseColor.rgb, smoothstep(-h, h, vWeave.x - 0.0075));`);
};
cloth.customProgramCacheKey = () => 'bichinhos-tecido';

/** Cria as malhas de uma peça já à medida do bicho. Devolve o que se deve deitar fora ao despir. */
export function dress(animal, slot, id, color) {
  const { shape, species, bones } = animal;
  const option = findOption(slot, id);
  if (!option) return [];
  const tone = option.tintable && color ? color : option.color;
  const m = measure(shape, species);
  const made = [];
  const wearSkin = (g, fabric = material) => {
    const mesh = new THREE.SkinnedMesh(g, fabric);
    mesh.bind(animal.mesh.skeleton, animal.mesh.bindMatrix);
    mesh.boundingSphere = animal.mesh.boundingSphere;
    animal.group.add(mesh);
    made.push(mesh);
  };
  if (slot === 'cabeca') {
    const g = mergeGeometries(HATS[id](tone));
    g.scale(m.hat, m.hat, m.hat);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), m.up));
    g.translate(...m.top.clone().addScaledVector(m.up, -0.007).sub(bones.head.userData.at));
    const mesh = new THREE.Mesh(g, material);
    bones.head.add(mesh);
    made.push(mesh);
  }
  if (slot === 'cara') {
    const mesh = new THREE.Mesh(glasses(shape, species, id, tone).translate(...bones.head.userData.at.clone().negate()), material);
    bones.head.add(mesh);
    made.push(mesh);
  }
  if (slot === 'patas') {
    wearSkin(shoes(shape, id, tone), cloth);
    if (id === 'sapatinhos') for (const name of ['FL3', 'FR3', 'BL3', 'BR3']) {
      const foot = bones[name];
      if (!foot) continue;
      const { x, y, z } = foot.userData.at, front = shape.body.hit(V(x, y + 0.004, z + 0.2), V(0, 0, -1), 0.4);
      if (!front) continue;
      const mesh = new THREE.Mesh(bow(0.016, new THREE.Color(pale(tone, 0.8)), pale(tone, 0.6)).translate(front.x - x, front.y - y + 0.004, front.z - z + 0.004), material);
      foot.add(mesh);
      made.push(mesh);
    }
  }
  if (NECK[id] && slot === 'pescoco') wearSkin(skinTo(shape, mergeGeometries(NECK[id](m, tone))));
  if (CLOTH[id] && slot !== 'cara' && slot !== 'patas') {
    const piece = CLOTH[id](m, tone);
    const thick = species.fit?.cloth ?? 0;
    const { push } = piece;
    // Quem tem picos leva roupa mais folgada, por cima deles.
    if (thick && slot === 'corpo') piece.push = (x, y, z) => push(x, y, z) + thick * smooth(0.5, 0.75, y / m.bodyBone.y);
    wearSkin(shell(shape, piece), cloth);
  }
  if (id === 'vestido') wearSkin(skinTo(shape, skirt(shape, m, tone)));
  for (const mesh of made) { mesh.castShadow = true; mesh.receiveShadow = true; }
  return made;
}
