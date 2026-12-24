import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const ZONE = 40;
const TINY = 0.4; // peças mais pequenas do que isto não fazem sombra que se note
const scratch = new THREE.Color();

/** Pinta os vértices com uma cor, ou com um degradé de baixo para cima. */
export function paint(geometry, bottom, top = bottom) {
  const position = geometry.attributes.position;
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  const from = new THREE.Color(bottom);
  const to = new THREE.Color(top);
  const colors = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    scratch.lerpColors(from, to, (position.getY(i) - min.y) / (max.y - min.y || 1)).toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

function normalized(geometry) {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  for (const name of Object.keys(flat.attributes)) {
    if (!['position', 'normal', 'color'].includes(name)) flat.deleteAttribute(name);
  }
  return flat;
}

export const merge = (geometries) => mergeGeometries(geometries.map(normalized));

/** Junta muitas peças pequenas numa só malha, para se desenharem de uma vez. */
export class Builder {
  constructor() {
    this.parts = { solid: [], glow: [], glass: [] };
    this.origin = new THREE.Matrix4();
  }

  /** Muda a origem das peças seguintes. */
  at(x, y, z, yaw = 0) {
    this.origin.makeRotationY(yaw).setPosition(x, y, z);
    return this;
  }

  add(geometry, color, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, top = color, glow = false, glass = false } = {}) {
    const scale = Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s);
    const matrix = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')),
      scale,
    );
    paint(geometry, color, top).applyMatrix4(matrix.premultiply(this.origin));
    this.parts[glass ? 'glass' : glow ? 'glow' : 'solid'].push(geometry);
    return this;
  }

  box(w, h, d, color, options = {}) {
    // Em peças finas o arredondado não se nota e custa nove vezes mais.
    if (Math.min(w, h, d) < 0.15) return this.add(new THREE.BoxGeometry(w, h, d), color, options);
    const radius = Math.min(options.radius ?? 0.06, w / 2.01, h / 2.01, d / 2.01);
    return this.add(new RoundedBoxGeometry(w, h, d, 1, radius), color, options);
  }

  cylinder(top, bottom, h, color, options = {}) {
    return this.add(new THREE.CylinderGeometry(top, bottom, h, options.sides ?? 16), color, options);
  }

  ball(r, color, options = {}) {
    return this.add(new THREE.SphereGeometry(r, options.sides ?? 18, Math.round((options.sides ?? 18) * 0.6)), color, options);
  }

  lathe(points, color, options = {}) {
    const profile = new THREE.SplineCurve(points.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(options.detail ?? 14);
    return this.add(new THREE.LatheGeometry(profile, options.sides ?? 28), color, options);
  }

  tube(points, r, color, options = {}) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    return this.add(new THREE.TubeGeometry(curve, options.steps ?? points.length * 5, r, options.sides ?? 7), color, options);
  }

  build(solidMaterial, glowMaterial, glassMaterial) {
    const group = new THREE.Group();
    const center = new THREE.Vector3();
    for (const [name, material] of [['solid', solidMaterial], ['glow', glowMaterial], ['glass', glassMaterial]]) {
      // Uma malha por zona, para não se desenhar o que está fora da vista.
      const zones = new Map();
      for (const part of this.parts[name]) {
        part.computeBoundingBox();
        part.boundingBox.getCenter(center);
        const tiny = name === 'solid' && part.boundingBox.max.distanceTo(center) < TINY;
        const id = `${Math.round(center.x / ZONE)},${Math.round(center.z / ZONE)}${tiny ? ',m' : ''}`;
        if (!zones.has(id)) zones.set(id, []);
        zones.get(id).push(part);
      }
      for (const [id, parts] of zones) {
        const mesh = new THREE.Mesh(merge(parts), material);
        mesh.castShadow = name === 'solid' && !id.endsWith('m');
        mesh.receiveShadow = name === 'solid';
        // As miudezas deixam de se desenhar ao longe (ver `createCulling`).
        mesh.userData.tiny = id.endsWith('m');
        group.add(mesh);
      }
    }
    return group;
  }
}

/** Esconde as peças pequenas das zonas que ficam a mais de `reach` metros. */
export function createCulling(root) {
  const list = [];
  root.updateMatrixWorld(true);
  root.traverse((mesh) => {
    if (!mesh.userData.tiny) return;
    mesh.geometry.computeBoundingSphere();
    const { center, radius } = mesh.geometry.boundingSphere;
    list.push({ mesh, center: center.clone().applyMatrix4(mesh.matrixWorld), radius });
  });
  let reach = 80;
  return {
    setReach: (metres) => (reach = metres),
    update({ x, z }) {
      for (const { mesh, center, radius } of list) mesh.visible = Math.hypot(center.x - x, center.z - z) - radius < reach;
    },
  };
}
