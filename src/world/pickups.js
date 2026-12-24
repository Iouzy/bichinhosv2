import * as THREE from 'three';
import { merge, paint } from './builder.js';
import { solidMaterial } from './materials.js';

const RESPAWN = 150;
const REACH = 45;

const GEOMETRY = {
  baga: () =>
    merge([
      ...[[0, 0.3, 0.32], [0.3, 0.25, 0.24], [-0.28, 0.26, 0.25], [0.05, 0.25, 0.27]].map(([x, y, r], i) =>
        paint(new THREE.SphereGeometry(r, 9, 6).translate(x, y, i === 3 ? 0.27 : 0), '#3f7d3e', '#6fb04c'),
      ),
      ...Array.from({ length: 11 }, (_, i) => {
        const a = i * 2.4;
        const h = 0.18 + (i / 11) * 0.38;
        const r = 0.5 * Math.sqrt(1 - (h / 0.68) ** 2) + 0.05;
        return paint(new THREE.SphereGeometry(0.065, 6, 4).translate(Math.cos(a) * r, h, Math.sin(a) * r + 0.06), '#c92f55', '#ff6b86');
      }),
    ]),
  madeira: () =>
    merge(
      [[-0.14, 0.12, 0], [0.14, 0.12, 0.05], [0, 0.34, 0.02]].flatMap(([x, y, z]) => [
        paint(new THREE.CylinderGeometry(0.12, 0.13, 0.8, 9).rotateX(Math.PI / 2).translate(x, y, z), '#7a5238', '#9a6b49'),
        paint(new THREE.CylinderGeometry(0.1, 0.1, 0.82, 9).rotateX(Math.PI / 2).translate(x, y, z), '#e5bd86'),
      ]),
    ),
  flor: () =>
    merge([
      paint(new THREE.CylinderGeometry(0.02, 0.03, 0.5, 6).translate(0, 0.25, 0), '#5f9b45'),
      ...[0, 1].flatMap((ring) =>
        Array.from({ length: 6 }, (_, i) =>
          paint(new THREE.SphereGeometry(0.1, 6, 4).scale(0.75, 0.3, 1.2).translate(0, 0, 0.13 - ring * 0.04).rotateX(-0.3 - ring * 0.5).rotateY((i + ring * 0.5) * 1.047).translate(0, 0.52 + ring * 0.04, 0), ring ? '#ffd1f0' : '#d667d0'),
        ),
      ),
      paint(new THREE.SphereGeometry(0.065, 8, 6).translate(0, 0.58, 0), '#ffd23e'),
    ]),
  concha: () =>
    merge(
      Array.from({ length: 9 }, (_, i) => {
        const a = (i / 8 - 0.5) * 2;
        return paint(new THREE.SphereGeometry(0.05, 6, 4).scale(0.9, 0.7, 3.4).translate(0, 0, 0.17).rotateY(a).translate(0, 0.07, -0.12), i % 2 ? '#ffc2b0' : '#fff0e2');
      }),
    ),
  cogumelo: () =>
    merge(
      [[0, 0, 1], [0.2, 0.1, 0.65], [-0.13, 0.17, 0.5]].flatMap(([x, z, s]) => [
        paint(new THREE.CylinderGeometry(0.05, 0.075, 0.26, 10).scale(s, s, s).translate(x, 0.12 * s, z), '#fff3df'),
        paint(new THREE.SphereGeometry(0.17, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(s, s * 0.85, s).translate(x, 0.23 * s, z), '#b8693a', '#e39a55'),
        paint(new THREE.CylinderGeometry(0.17, 0.05, 0.03, 14).scale(s, s, s).translate(x, 0.22 * s, z), '#f3dcc0'),
      ]),
    ),
};

/** Coisas que se apanham do chão. Voltam a nascer uns minutos depois. */
export function createPickups(terrain, flora, rng) {
  const { biomeAt, slopeAt } = terrain;
  const shuffle = (list) => list.map((v) => [rng(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
  const inside = (names, low = 1.9, high = 10) => (s) =>
    names.includes(biomeAt(s.x, s.z)) && s.y > low && s.y < high && slopeAt(s.x, s.z) < 0.5 && flora.free(s.x, s.z, 0.2);
  const rules = {
    baga: [inside(['prado', 'cerejeiras']), 26],
    madeira: [inside(['pinhal', 'outono', 'prado']), 28],
    flor: [inside(['prado', 'alfazema', 'cerejeiras']), 26],
    concha: [(s) => s.y > 0.3 && s.y < 1.3 && terrain.riverDistance(s.x, s.z) > 8 && slopeAt(s.x, s.z) < 0.4, 20],
    cogumelo: [inside(['pinhal', 'outono']), 24],
  };
  const group = new THREE.Group();
  group.name = 'apanhaveis';
  const material = solidMaterial();
  material.side = THREE.DoubleSide;
  const list = [];
  const dummy = new THREE.Object3D();
  const meshes = {};

  /** Só se desenha o que está perto de quem joga. */
  function draw(position) {
    for (const mesh of Object.values(meshes)) mesh.count = 0;
    for (const item of list) {
      if (item.grow === 0 || Math.hypot(item.x - position.x, item.z - position.z) > REACH) continue;
      const mesh = meshes[item.kind];
      dummy.position.set(item.x, item.y, item.z);
      dummy.rotation.y = item.turn;
      dummy.scale.setScalar(item.grow);
      dummy.updateMatrix();
      mesh.setMatrixAt(mesh.count++, dummy.matrix);
    }
    for (const mesh of Object.values(meshes)) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.visible = mesh.count > 0;
    }
  }

  for (const [kind, [accept, limit]] of Object.entries(rules)) {
    const spots = shuffle(flora.scatter(5, accept)).slice(0, limit);
    const mesh = new THREE.InstancedMesh(GEOMETRY[kind](), material, spots.length);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    meshes[kind] = mesh;
    group.add(mesh);
    spots.forEach((spot, index) => {
      const item = { id: `${kind}-${index}`, kind, x: spot.x, y: spot.y, z: spot.z, ready: true, turn: spot.turn, wait: 0, grow: 1 };
      list.push(item);
    });
  }

  return {
    group,
    list,
    setShadows(on) {
      for (const mesh of Object.values(meshes)) mesh.castShadow = on;
    },
    /** Apanha; devolve o tipo, ou null se já não estiver lá. */
    take(id) {
      const item = list.find((p) => p.id === id);
      if (!item?.ready) return null;
      item.ready = false;
      item.wait = RESPAWN * (0.8 + Math.random() * 0.5);
      item.grow = 0;
      return item.kind;
    },
    update(dt, position) {
      for (const item of list) {
        if (item.grow === 1) continue;
        item.wait -= dt;
        if (item.wait > 0) continue;
        item.grow = Math.min(1, item.grow + dt * 1.5);
        item.ready = item.grow === 1;
      }
      draw(position);
    },
  };
}
