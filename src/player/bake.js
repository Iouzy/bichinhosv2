import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

function solid(mesh) {
  const m = mesh.material;
  return mesh.isMesh && m.isMeshStandardMaterial && !m.map && !m.transparent && m.emissive.getHex() === 0;
}

/** Geometria nas coordenadas da articulação, com a cor nos vértices. */
function painted(mesh) {
  mesh.updateMatrix();
  const geo = mesh.geometry.applyMatrix4(mesh.matrix);
  const n = geo.attributes.position.count;
  for (const name of Object.keys(geo.attributes)) if (name !== 'position' && name !== 'normal') geo.deleteAttribute(name);
  geo.morphAttributes = {};
  if (!geo.index) geo.setIndex([...Array(n).keys()]);
  const { r, g, b } = mesh.material.color;
  const colors = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) colors.set([r, g, b], i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

/**
 * Junta as peças lisas de cada articulação numa só malha por tipo de material.
 * Uma pessoa passa de mais de cem desenhos para perto de vinte.
 */
export function bake(root) {
  const groups = [];
  root.traverse((o) => !o.isMesh && groups.push(o));
  for (const group of groups) {
    const kinds = new Map();
    for (const mesh of group.children.filter(solid)) {
      const { roughness, metalness, side } = mesh.material;
      const key = [roughness < 0.45, metalness > 0.1, side].join();
      if (!kinds.has(key)) kinds.set(key, []);
      kinds.get(key).push(mesh);
    }
    for (const meshes of kinds.values()) {
      const { roughness, metalness, side } = meshes[0].material;
      const mesh = new THREE.Mesh(mergeGeometries(meshes.map(painted)), new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness, side }));
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      for (const m of meshes) {
        group.remove(m);
        m.geometry.dispose();
        m.material.dispose();
      }
      group.add(mesh);
    }
  }
  return root;
}
