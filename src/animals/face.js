import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { eyeMaterial, mouthMaterial } from './materials.js';
import { paint } from './rig.js';

const UP = new THREE.Vector3(0, 1, 0);

/** Disco que assenta na cabeça como um autocolante, seguindo a curva da pele. */
function decal(body, { at, dir, w, h, bulge = 0, lift = 0.0006, rings = 9, spokes = 30 }) {
  const d = new THREE.Vector3(...dir).normalize();
  const right = new THREE.Vector3().crossVectors(UP, d).normalize();
  const up = new THREE.Vector3().crossVectors(d, right);
  const center = new THREE.Vector3(...at);
  const inward = d.clone().negate();
  const position = [], disc = [], index = [];
  const push = (u, v) => {
    const from = center.clone().addScaledVector(right, u * w).addScaledVector(up, v * h).addScaledVector(d, 0.2);
    const p = body.hit(from, inward, 0.6);
    const n = body.normal(p.x, p.y, p.z);
    p.addScaledVector(n, lift + bulge * (1 - u * u - v * v));
    position.push(p.x, p.y, p.z);
    disc.push(u, v);
  };
  push(0, 0);
  for (let r = 1; r <= rings; r++) for (let s = 0; s < spokes; s++) {
    const a = (s / spokes) * Math.PI * 2;
    push((Math.cos(a) * r) / rings, (Math.sin(a) * r) / rings);
  }
  const id = (r, s) => (r === 0 ? 0 : 1 + (r - 1) * spokes + (s % spokes));
  for (let r = 0; r < rings; r++) for (let s = 0; s < spokes; s++) {
    if (r === 0) index.push(0, id(1, s), id(1, s + 1));
    else index.push(id(r, s), id(r + 1, s), id(r + 1, s + 1), id(r, s), id(r + 1, s + 1), id(r, s + 1));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('disc', new THREE.Float32BufferAttribute(disc, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

function colored(geometry, hex) {
  const c = new THREE.Color(hex);
  const n = geometry.attributes.position.count;
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(out, i * 3);
  geometry.setAttribute('color', new THREE.BufferAttribute(out, 3));
  geometry.deleteAttribute('uv');
  return geometry.index ? geometry.toNonIndexed() : geometry;
}

function whisker(from, to, droop, width) {
  const mid = from.clone().lerp(to, 0.5);
  mid.y += droop;
  const curve = new THREE.QuadraticBezierCurve3(from, mid, to);
  const g = new THREE.TubeGeometry(curve, 8, width, 4, false);
  const p = g.attributes.position;
  const c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const t = Math.floor(i / 5) / 8;
    curve.getPoint(t, c);
    v.fromBufferAttribute(p, i).sub(c).multiplyScalar(1 - t * 0.85).add(c);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

/** Olhos, nariz, boca e bigodes, presos ao osso da cabeça. */
export function buildFace(shape, species, look, headBone) {
  const { body } = shape;
  const face = species.face;
  const head = headBone.userData.at;
  const group = new THREE.Group();
  group.position.copy(head).negate();

  const eyes = [];
  for (const side of [1, -1]) {
    const e = face.eye;
    const g = decal(body, { ...e, at: [e.at[0] * side, e.at[1], e.at[2]], dir: [e.dir[0] * side, e.dir[1], e.dir[2]] });
    const n = g.attributes.position.count;
    g.setAttribute('side', new THREE.BufferAttribute(new Float32Array(n).fill(side), 1));
    g.setAttribute('color', new THREE.BufferAttribute(
      paint(shape, g.attributes.position.array, g.attributes.normal.array, (ctx) => species.coat(ctx, look)), 3));
    const colors = Array.isArray(look.eyes[0]) ? look.eyes[side > 0 ? 0 : 1] : look.eyes;
    const mesh = new THREE.Mesh(g, eyeMaterial({ iris: colors[0], irisDeep: colors[1], slit: face.slit ?? 0 }));
    mesh.receiveShadow = true;
    group.add(mesh);
    eyes.push(mesh.material.userData.uniforms);
  }

  let mouth = null;
  if (face.mouth) {
    const mesh = new THREE.Mesh(decal(body, { ...face.mouth, lift: 0.001 }), mouthMaterial({ cat: face.mouth.cat ?? 1, line: look.line }));
    mesh.renderOrder = 1;
    group.add(mesh);
    mouth = mesh.material.userData.uniforms;
  }

  const parts = [];
  if (face.nose) {
    const { at, r } = face.nose;
    const g = new THREE.SphereGeometry(1, 18, 12);
    const p = g.attributes.position;
    // Um triângulo arredondado: largo em cima, estreito em baixo.
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 + 0.32 * p.getY(i)));
    g.scale(...r);
    g.translate(0, 0, 0);
    const hit = body.hit(new THREE.Vector3(at[0], at[1], at[2] + 0.2), new THREE.Vector3(0, 0, -1));
    g.translate(hit.x, hit.y, hit.z - r[2] * 0.1);
    g.computeVertexNormals();
    parts.push(colored(g, look.nose));
  }
  if (face.whiskers) {
    const { at, length, spread = 0.16 } = face.whiskers;
    for (const side of [1, -1]) for (let i = -1; i <= 1; i++) {
      const from = body.hit(new THREE.Vector3(at[0] * side, at[1] + i * 0.007, at[2] + 0.2), new THREE.Vector3(0, 0, -1));
      const to = from.clone().add(new THREE.Vector3(side * length, i * length * spread + 0.004, -length * 0.22));
      parts.push(colored(whisker(from, to, 0.006, 0.0009), look.whisker ?? '#fff8ee'));
    }
  }
  if (parts.length) {
    const g = mergeGeometries(parts);
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }));
    mesh.castShadow = false;
    group.add(mesh);
  }
  headBone.add(group);
  return { group, eyes, mouth };
}
