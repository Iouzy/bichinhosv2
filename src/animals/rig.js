import * as THREE from 'three';
import { Body, packWeights } from './sdf.js';

/** Lista completa de ossos: os que acabam em L (ou FL1, BL2…) ganham o par direito. */
export function expandBones(bones) {
  const out = [];
  const right = (name) => (name.endsWith('L') ? `${name.slice(0, -1)}R` : name.replace(/^([FB])L(\d)$/, '$1R$2'));
  for (const [name, [parent, x, y, z]] of Object.entries(bones)) {
    out.push({ name, parent, at: new THREE.Vector3(x, y, z) });
    if (right(name) !== name) out.push({ name: right(name), parent: right(parent), at: new THREE.Vector3(-x, y, z) });
  }
  return out;
}

const cache = new Map();
let coarse = 1;

/** Malhas mais leves para telemóvel: 1 é o detalhe todo; 1.4 fica com cerca de metade dos triângulos. */
export function setBodyDetail(factor) { coarse = factor; }


/** Forma da espécie (malha, pele e ossos). Só se calcula uma vez; os bichos partilham-na. */
export function buildShape(species) {
  if (cache.has(species.id)) return cache.get(species.id);
  const bones = expandBones(species.bones);
  const boneIndex = new Map(bones.map((b, i) => [b.name, i]));
  const body = new Body(species.shapes);
  let { positions, normals, index } = body.mesh((species.cell ?? 0.0075) * coarse);
  let weights = body.weights(positions, index, boneIndex, bones.length);
  let tips = null;
  if (species.spines) ({ positions, normals, index, weights, tips } = addSpines(species.spines, { positions, normals, index, weights }, bones.length));
  const { skinIndex, skinWeight } = packWeights(weights, bones.length);
  const shape = {
    body, bones, boneIndex, weights, tips,
    position: new THREE.BufferAttribute(positions, 3),
    normal: new THREE.BufferAttribute(normals, 3),
    skinIndex: new THREE.BufferAttribute(skinIndex, 4),
    skinWeight: new THREE.BufferAttribute(skinWeight, 4),
    index,
  };
  cache.set(species.id, shape);
  return shape;
}

/** Espeta picos na pele, cada um preso aos mesmos ossos que o ponto onde nasce. */
function addSpines({ where, gap, length, width, lean }, skin, boneCount) {
  const { positions, normals, index, weights } = skin;
  const count = positions.length / 3;
  const chosen = [];
  // Percorre a pele numa ordem baralhada, para os picos não fazerem linhas.
  for (let i = 0, v = 0; i < count; i++, v = (v + 7919) % count) {
    const p = new THREE.Vector3().fromArray(positions, v * 3);
    const n = new THREE.Vector3().fromArray(normals, v * 3);
    if (where(p, n) && chosen.every((c) => c.p.distanceToSquared(p) > gap * gap)) chosen.push({ v, p, n });
  }
  const pos = [...positions], nor = [...normals], idx = [...index], wei = [...weights], tips = new Array(count).fill(0);
  const side = new THREE.Vector3(), other = new THREE.Vector3(), q = new THREE.Vector3();
  chosen.forEach(({ v, p, n }, i) => {
    const dir = n.clone().add(q.fromArray(lean)).normalize();
    side.crossVectors(dir, Math.abs(dir.y) > 0.9 ? q.set(1, 0, 0) : q.set(0, 1, 0)).normalize();
    other.crossVectors(dir, side);
    const size = length * (0.8 + 0.4 * ((i * 0.618) % 1));
    const base = pos.length / 3;
    for (let s = 0; s <= 6; s++) {
      const a = (s / 6) * Math.PI * 2;
      const out = q.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(other, Math.sin(a));
      const at = s < 6 ? p.clone().addScaledVector(out, width).addScaledVector(dir, -0.004) : p.clone().addScaledVector(dir, size);
      const facing = s < 6 ? out.clone().addScaledVector(dir, 0.25).normalize() : dir;
      pos.push(...at); nor.push(...facing); tips.push(s < 6 ? 0.02 : 1);
      for (let b = 0; b < boneCount; b++) wei.push(weights[v * boneCount + b]);
      if (s < 6) idx.push(base + s, base + ((s + 1) % 6), base + 6);
    }
  });
  return { positions: new Float32Array(pos), normals: new Float32Array(nor), index: idx, weights: new Float32Array(wei), tips };
}

export function buildSkeleton(shape) {
  const byName = {};
  const list = shape.bones.map(({ name }) => {
    const bone = new THREE.Bone();
    bone.name = name;
    byName[name] = bone;
    return bone;
  });
  const root = [];
  shape.bones.forEach(({ parent, at }, i) => {
    const bone = list[i];
    if (parent) {
      const from = shape.bones[shape.boneIndex.get(parent)].at;
      bone.position.copy(at).sub(from);
      byName[parent].add(bone);
    } else {
      bone.position.copy(at);
      root.push(bone);
    }
    bone.userData.rest = bone.position.clone();
    bone.userData.at = at;
  });
  return { bones: list, byName, root: root[0] };
}

/** Pinta cada vértice com a função de pelagem da espécie. */
export function paint(shape, positions, normals, coat, weights = null) {
  const count = positions.length / 3;
  const colors = new Float32Array(count * 3);
  const boneCount = shape.bones.length;
  const groups = new Map();
  const bonesOf = (prefix) => {
    if (!groups.has(prefix)) {
      groups.set(prefix, shape.bones.flatMap((b, i) => (b.name.startsWith(prefix) ? [i] : [])));
    }
    return groups.get(prefix);
  };
  let v = 0;
  const ctx = {
    x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0, tip: 0,
    color: new THREE.Color(),
    /** Força (0 a 1) com que os ossos deste nome puxam o ponto. */
    w: (prefix) => (weights ? bonesOf(prefix).reduce((sum, b) => sum + weights[v * boneCount + b], 0) : prefix === 'head' ? 1 : 0),
    cut: (tag) => shape.body.cutDistance(tag, ctx.x, ctx.y, ctx.z),
  };
  for (; v < count; v++) {
    ctx.x = positions[v * 3]; ctx.y = positions[v * 3 + 1]; ctx.z = positions[v * 3 + 2];
    ctx.nx = normals[v * 3]; ctx.ny = normals[v * 3 + 1]; ctx.nz = normals[v * 3 + 2];
    ctx.tip = weights ? shape.tips?.[v] ?? 0 : 0;
    coat(ctx);
    ctx.color.toArray(colors, v * 3);
  }
  return colors;
}
