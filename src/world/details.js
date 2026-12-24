import * as THREE from 'three';
import { Builder } from './builder.js';
import { yarnBall } from './buildings.js';
import { PLACES } from './layout.js';
import { canopy } from './flora.js';
import { BUSHES as FRIENDS } from './roses.js';
import { leafTexture, plantMaterial, solidMaterial } from './materials.js';

const WOOD = '#8a5f42';
const WOOD_LIGHT = '#c39a6c';
const ROPE = '#d9c39a';
export const SWING = 2.3; // comprimento das cordas do baloiço

/** Os recantos escondidos da ilha: um por cada passeio que valha a pena. */
export function createDetails(terrain, rng, colliders, smoke) {
  const group = new THREE.Group();
  group.name = 'recantos';
  const b = new Builder();
  const ground = terrain.groundHeightAt;
  const block = (x, z, r, h) => colliders.push({ x, z, r, h });
  const at = ({ x, z }, yaw = 0) => b.at(x, ground(x, z), z, yaw);
  const swing = new THREE.Group(); // roda à volta da trave

  // Cerejal: baloiço e manta de piquenique.
  {
    const { x, z } = PLACES.baloico;
    at(PLACES.baloico);
    for (const side of [-1, 1]) {
      for (const lean of [-1, 1]) b.cylinder(0.08, 0.1, 3.1, WOOD, { x: side * 1.5, y: 1.45, z: lean * 0.55, rx: -lean * 0.35 });
      block(x + side * 1.5, z, 0.5);
    }
    b.cylinder(0.08, 0.08, 3.5, WOOD, { y: 2.85, rz: Math.PI / 2 });
    for (let i = 0; i < 12; i++) b.ball(0.13, ['#ff9cc2', '#fff0f6', '#ffc3d9'][i % 3], { x: -1.6 + i * 0.29, y: 2.93 + (i % 2) * 0.06, z: (i % 3) * 0.05, sides: 8 });
    b.at(x + 1, ground(x + 1, z + 3.2) + 0.03, z + 3.2, 0.4);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) b.box(0.4, 0.03, 0.4, (i + j) % 2 ? '#ffffff' : '#e8685f', { x: (i - 2) * 0.4, y: 0.02, z: (j - 1.5) * 0.4 });
    b.cylinder(0.28, 0.22, 0.26, WOOD_LIGHT, { x: 0.5, y: 0.17, z: -0.3 });
    b.add(new THREE.TorusGeometry(0.25, 0.025, 6, 18, Math.PI), WOOD, { x: 0.5, y: 0.28, z: -0.3 });
    b.ball(0.09, '#e2503f', { x: -0.3, y: 0.12, z: 0.2, sides: 10 });
    b.ball(0.11, '#eab266', { x: -0.05, y: 0.1, z: 0.3, s: [1.5, 0.7, 0.8], sides: 10 });
  }

  // Bosque de outono: canteiro de abóboras e um monte de folhas.
  {
    const { x, z } = PLACES.aboboras;
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      const r = 0.6 + Math.sqrt(i) * 1.0;
      const [px, pz] = [x + Math.cos(a) * r, z + Math.sin(a) * r];
      const size = 0.28 + ((i * 5) % 7) * 0.055;
      b.at(px, ground(px, pz), pz, i);
      for (let k = 0; k < 7; k++) b.ball(size * 0.62, '#d9681f', { x: Math.cos(k * 0.9) * size * 0.45, y: size * 0.55, z: Math.sin(k * 0.9) * size * 0.45, s: [1, 1, 1], top: '#ffae42', sides: 10 });
      b.cylinder(size * 0.08, size * 0.14, size * 0.5, '#6b8a3d', { y: size * 1.25, rz: 0.2, sides: 7 });
      block(px, pz, size);
    }
    b.at(x + 3.4, ground(x + 3.4, z + 1.5), z + 1.5);
    b.ball(1, '#c8602a', { s: [1.2, 0.55, 1.1], top: '#f2b03d' });
    for (let i = 0; i < 46; i++) {
      const a = i * 2.4;
      const y = (i / 46) * 0.52;
      const r = 1.15 * Math.sqrt(1 - (y / 0.58) ** 2);
      b.add(new THREE.CircleGeometry(0.15, 5), ['#f08a2c', '#e2562b', '#f7b733', '#cc3f33'][i % 4], { x: Math.cos(a) * r, y: y + 0.04, z: Math.sin(a) * r, rx: -0.9 + Math.sin(i) * 0.6, ry: -a + Math.PI / 2 });
    }
  }

  // Praia: chapéu de sol, toalha e castelo de areia.
  {
    const { x, z } = PLACES.guardasol;
    at(PLACES.guardasol, 0.3);
    b.cylinder(0.04, 0.04, 2.3, '#ffffff', { y: 1.1, rz: 0.12 });
    for (let i = 0; i < 10; i++) b.add(new THREE.ConeGeometry(1.35, 0.55, 3, 1, true, (i / 10) * Math.PI * 2, Math.PI / 5), i % 2 ? '#ffffff' : '#f2764a', { x: -0.14, y: 2.25, rz: 0.12 });
    for (let i = 0; i < 6; i++) b.box(0.85, 0.03, 0.3, i % 2 ? '#fff3dc' : '#4d9ea8', { x: 0.9, y: 0.05, z: -0.75 + i * 0.3 });
    block(x, z, 0.15);
    const c = { x: x - 2.4, z: z - 1 };
    at(c, 0.5);
    b.box(1.1, 0.3, 1.1, '#e2c384', { y: 0.13, top: '#f3dca8' });
    for (const [px, pz] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) {
      b.cylinder(0.17, 0.2, 0.55, '#e2c384', { x: px, y: 0.27, z: pz, top: '#f3dca8', sides: 12 });
      b.add(new THREE.ConeGeometry(0.2, 0.22, 12), '#d9b673', { x: px, y: 0.65, z: pz });
    }
    b.cylinder(0.24, 0.28, 0.8, '#e2c384', { y: 0.45, top: '#f3dca8', sides: 14 });
    b.add(new THREE.ConeGeometry(0.28, 0.3, 14), '#d9b673', { y: 1.0 });
    b.cylinder(0.01, 0.01, 0.35, WOOD, { y: 1.28, sides: 5 });
    b.box(0.22, 0.13, 0.01, '#e8506a', { x: 0.11, y: 1.38 });
    block(c.x, c.z, 0.75);
  }

  // Um barquito encalhado, com um remendo de lã.
  {
    const { x, z } = PLACES.barco;
    at(PLACES.barco, 0.9);
    const hull = new THREE.SphereGeometry(1, 24, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    b.add(hull, '#3f7f9a', { y: 0.75, rz: 0.16, s: [0.85, 0.85, 2.1], top: '#5fb3c4' });
    b.add(new THREE.TorusGeometry(1, 0.06, 8, 36).rotateX(Math.PI / 2), '#fff3dc', { y: 0.76, rz: 0.16, s: [0.85, 1, 2.1] });
    for (const dz of [-0.8, 0.5]) b.box(1.45, 0.07, 0.32, WOOD_LIGHT, { y: 0.62, z: dz, rz: 0.16 });
    b.cylinder(0.04, 0.05, 2.6, WOOD, { x: -0.3, y: 1.6, rz: 0.16 });
    b.add(new THREE.CircleGeometry(1.1, 3), '#fff3dc', { x: 0.15, y: 1.95, rz: 0.68, s: [0.75, 1, 1] });
    b.add(new THREE.CircleGeometry(0.2, 14), '#e8506a', { x: 0.1, y: 1.75, z: 0.02, rz: 0.16 });
    b.tube([[0.8, 0.8, 0.8], [1.5, 0.2, 1.2], [1.9, 0.06, 0.4], [1.4, 0.06, -0.4]], 0.035, ROPE);
    for (const [dx, dz] of [[0, 0], [0.75, 0.6], [-0.75, -0.6]]) block(x + dx * 1.1, z + dz * 1.1, 0.95);
  }

  // Termas: um poço quente rodeado de pedras.
  const pool = new THREE.Mesh(new THREE.CircleGeometry(2.35, 36).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#62d3cf', transparent: true, opacity: 0.86 }));
  {
    const { x, z } = PLACES.termas;
    const y = ground(x, z);
    at(PLACES.termas);
    pool.position.set(x, y + 0.24, z);
    group.add(pool);
    for (let i = 0; i < 15; i++) {
      const a = (i / 15) * Math.PI * 2;
      const r = 0.46 + ((i * 7) % 5) * 0.06;
      b.add(new THREE.IcosahedronGeometry(r, 2), '#77727d', { x: Math.cos(a) * 2.45, y: 0.1, z: Math.sin(a) * 2.45, s: [1.1, 0.75, 1], ry: i, top: '#bab4b4' });
    }
    // Um balde e toalhas dobradas.
    b.cylinder(0.2, 0.17, 0.3, WOOD_LIGHT, { x: 2.9, y: 0.15, z: 1.8 });
    for (let i = 0; i < 3; i++) b.box(0.5, 0.1, 0.35, ['#ffffff', '#ffc2cf', '#c9e6f2'][i], { x: 2.3, y: 0.06 + i * 0.1, z: 2.4, ry: 0.6 });
    block(x, z, 2.85);
    smoke.push([x - 0.9, y - 0.1, z + 0.3], [x + 0.8, y - 0.1, z - 0.6]);
  }

  // Círculo de pedras com orelhas: uma por espécie, com uma pata gravada que só se acende com a amizade.
  const stones = [];
  {
    const { x, z } = PLACES.pedras;
    for (let i = 0; i < FRIENDS.length; i++) {
      const a = (i / FRIENDS.length) * Math.PI * 2 + 0.3;
      const [px, pz] = [x + Math.cos(a) * 4.3, z + Math.sin(a) * 4.3];
      const h = 1.7 + ((i * 3) % 4) * 0.25;
      b.at(px, ground(px, pz) - 0.15, pz, Math.atan2(x - px, z - pz));
      b.box(0.95, h, 0.5, '#7f7b88', { y: h / 2, radius: 0.18, top: '#b9b4ba' });
      for (const side of [-1, 1]) b.add(new THREE.ConeGeometry(0.2, 0.36, 4), '#b9b4ba', { x: side * 0.27, y: h + 0.1, s: [1, 1, 0.7], ry: Math.PI / 4 });
      stones.push({ species: FRIENDS[i][0], color: new THREE.Color(FRIENDS[i][1]), x: px, y: ground(px, pz) - 0.15 + h * 0.62, z: pz, yaw: Math.atan2(x - px, z - pz), lit: 0, goal: 0 });
      block(px, pz, 0.55);
    }
    at(PLACES.pedras);
    b.cylinder(0.9, 1, 0.25, '#8f8a95', { y: 0.05, sides: 24, top: '#c4bfc4' });
  }

  // Casa na árvore, no fundo do pinhal.
  {
    const { x, z } = PLACES.arvore;
    at(PLACES.arvore, 0.9);
    const crown = [[0, 7.9, 0, 2.2]];
    b.lathe([[1.5, -0.3], [0.85, 0.6], [0.7, 2.6], [0.72, 5.2], [0.5, 6.6]], '#5f4333', { top: '#8a644a' });
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257 + 0.3;
      b.tube([[Math.cos(a) * 0.5, 4.4, Math.sin(a) * 0.5], [Math.cos(a) * 1.6, 5.5, Math.sin(a) * 1.6], [Math.cos(a) * 2.3, 6.3, Math.sin(a) * 2.3]], 0.2, '#7a573f');
      crown.push([Math.cos(a) * 2.2, 6.9 + (i % 2) * 0.4, Math.sin(a) * 2.2, 1.6]);
    }
    const leaves = plantMaterial({ sway: 0.004, map: leafTexture(rng, { leaves: 75, length: 0.13, width: 0.062 }) });
    leaves.color.set('#7cc04c');
    const foliage = new THREE.Mesh(canopy(rng, [], crown, 420, 1.35), leaves);
    foliage.position.set(x, ground(x, z), z);
    foliage.castShadow = foliage.receiveShadow = true;
    group.add(foliage);
    b.cylinder(2.1, 2.1, 0.16, WOOD_LIGHT, { y: 2.9, sides: 20 });
    for (let i = 0; i < 14; i++) if (i !== 3) b.cylinder(0.04, 0.04, 0.65, WOOD, { x: Math.cos(i * 0.449) * 2, y: 3.25, z: Math.sin(i * 0.449) * 2, sides: 6 });
    b.add(new THREE.TorusGeometry(2, 0.045, 6, 36).rotateX(Math.PI / 2), WOOD, { y: 3.58 });
    b.box(1.4, 1.35, 1.2, '#e9c99a', { x: -0.75, y: 3.65, z: 1.05, top: '#f7e2bd' });
    b.add(new THREE.ConeGeometry(1.35, 0.9, 4).rotateY(Math.PI / 4), '#8b6bd1', { x: -0.75, y: 4.75, z: 1.05, top: '#b697dc' });
    b.add(new THREE.CircleGeometry(0.27, 20), '#ffdf9a', { x: -0.75, y: 3.8, z: 1.66, glow: true });
    b.add(new THREE.TorusGeometry(0.27, 0.05, 8, 20), WOOD, { x: -0.75, y: 3.8, z: 1.67 });
    for (const side of [-1, 1]) b.cylinder(0.035, 0.035, 3.1, ROPE, { x: 0.75 + side * 0.25, y: 1.45, z: 2.15, rx: -0.06, sides: 6 });
    for (let i = 0; i < 8; i++) b.cylinder(0.03, 0.03, 0.5, WOOD, { x: 0.75, y: 0.3 + i * 0.36, z: 2.22 - i * 0.02, rz: Math.PI / 2, sides: 6 });
    // Fio de bandeirinhas à volta da varanda.
    for (let i = 0; i < 18; i++) b.add(new THREE.ConeGeometry(0.11, 0.24, 3), ['#e8506a', '#f4b53d', '#4d9ea8', '#fff3dc'][i % 4], { x: Math.cos(i * 0.349) * 2.05, y: 2.68, z: Math.sin(i * 0.349) * 2.05, rx: Math.PI, ry: i * 0.349, s: [1, 1, 0.4] });
    block(x, z, 1.35, 9.5);
  }

  const solid = solidMaterial();
  solid.side = THREE.DoubleSide;
  {
    const { x, z } = PLACES.baloico;
    const rope = new Builder();
    for (const side of [-1, 1]) rope.cylinder(0.018, 0.018, SWING, ROPE, { x: side * 0.45, y: -SWING / 2, sides: 6 });
    rope.box(1.1, 0.08, 0.4, '#e8506a', { y: 0.01 - SWING });
    swing.add(rope.build(solid));
    swing.position.set(x, ground(x, z) + 2.83, z);
  }
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  for (const mesh of [...b.build(solid, glow).children]) group.add(mesh);
  const spheres = group.children.map((mesh) => {
    mesh.geometry.computeBoundingSphere();
    return { mesh, center: mesh.geometry.boundingSphere.center.clone().add(mesh.position), radius: mesh.geometry.boundingSphere.radius };
  });
  group.add(swing);

  const paw = new Builder();
  paw.add(new THREE.CircleGeometry(0.17, 18), '#ffffff', { s: [1.2, 1, 1], glow: true });
  for (let k = 0; k < 4; k++) paw.add(new THREE.CircleGeometry(0.068, 12), '#ffffff', { x: (k - 1.5) * 0.145, y: 0.26 - Math.abs(k - 1.5) * 0.045, glow: true });
  const pawMaterial = new THREE.MeshBasicMaterial();
  const paws = new THREE.InstancedMesh(paw.build(null, pawMaterial).children[0].geometry, pawMaterial, stones.length);
  const beamMaterial = new THREE.ShaderMaterial({
    uniforms: { uPower: { value: 0 }, uTime: { value: 0 } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uPower, uTime;
      void main() {
        float rays = 0.7 + 0.3 * sin(vUv.x * 62.8 + uTime * 0.7) * sin(vUv.x * 37.7 - uTime * 0.4);
        gl_FragColor = vec4(mix(vec3(1.0, 0.85, 0.55), vec3(0.55, 0.8, 1.0), vUv.y), pow(1.0 - vUv.y, 2.2) * rays * uPower);
      }`,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 1.0, 26, 40, 1, true).translate(0, 13, 0), beamMaterial);
  beam.position.set(PLACES.pedras.x, ground(PLACES.pedras.x, PLACES.pedras.z), PLACES.pedras.z);
  const pumpkin = giantPumpkin(solid, PLACES.aboboras.x + 0.5, PLACES.aboboras.z - 3.7, ground);
  colliders.push(pumpkin.collider);
  group.add(paws, beam, pumpkin.object);
  const place = new THREE.Object3D();
  const tint = new THREE.Color();
  stones.forEach((s, i) => {
    place.position.set(s.x + Math.sin(s.yaw) * 0.265, s.y, s.z + Math.cos(s.yaw) * 0.265);
    place.rotation.y = s.yaw;
    place.updateMatrix();
    paws.setMatrixAt(i, place.matrix);
  });
  paws.computeBoundingSphere();
  let reach = 0; // ao longe estes pormenores não se distinguem
  return {
    group,
    swing,
    pumpkin,
    /** As pedras: `light(species, now)` acende a pata de uma espécie de vez. */
    stones: {
      list: stones,
      light(species, now = false) {
        const stone = stones.find((s) => s.species === species);
        if (!stone) return;
        stone.goal = 1;
        if (now) stone.lit = 1;
      },
    },
    setReach: (metres) => (reach = metres),
    update(dt, time, night, position) {
      for (const { mesh, center, radius } of spheres) mesh.visible = center.distanceTo(position) - radius < reach;
      paws.visible = beam.position.distanceTo(position) < reach;
      let lit = 0;
      stones.forEach((s, i) => {
        s.lit += Math.max(0, Math.min(s.goal - s.lit, dt * 0.6));
        lit += s.lit;
        // Apagada, a pata é só um risco escuro na pedra.
        tint.set('#5d5966').multiplyScalar(1 - night * 0.4);
        paws.setColorAt(i, tint.lerp(s.color, s.lit).multiplyScalar(1 + s.lit * (0.1 + night * 0.35)));
      });
      paws.instanceColor.needsUpdate = true;
      beamMaterial.uniforms.uTime.value = time;
      beamMaterial.uniforms.uPower.value = (lit / stones.length) ** 1.5 * (0.06 + night * 0.42);
      beam.visible = lit > 0.01;
      pumpkin.update(dt);
      pumpkin.object.visible = pumpkin.object.position.distanceTo(position) < reach;
      swing.visible = swing.position.distanceTo(position) < reach;
      glow.color.setScalar(0.45 + night * 0.95);
      pool.material.emissive.set('#2aa9a0').multiplyScalar(0.18 + night * 0.12);
    },
  };
}

/** A abóbora que se cuida todos os dias; `grow(0..4)` diz até onde já chegou. */
function giantPumpkin(solid, x, z, ground) {
  const b = new Builder();
  for (let k = 0; k < 9; k++) b.ball(0.62, '#d9601a', { x: Math.cos(k * 0.698) * 0.46, y: 0.6, z: Math.sin(k * 0.698) * 0.46, s: [1, 0.98, 1], top: '#ffb04a', sides: 14 });
  b.tube([[0, 1.1, 0], [0.03, 1.32, 0.02], [0.16, 1.48, 0.05]], 0.085, '#6b8a3d', { sides: 7 });
  b.tube([[0.1, 1.2, 0], [0.7, 1.15, 0.5], [1.15, 0.4, 0.8], [1.5, 0.08, 1.3]], 0.03, '#5f8f3a', { sides: 5 });
  for (const [px, py, pz, ry] of [[0.75, 1.1, 0.5, 0.5], [1.2, 0.25, 0.85, 1.9], [-0.35, 1.22, 0.25, 3.6]]) b.add(new THREE.CircleGeometry(0.3, 7), '#5f9f45', { x: px, y: py, z: pz, rx: -1.1, ry, top: '#8cc75a' });
  const object = b.build(solid);
  object.position.set(x, ground(x, z) - 0.04, z);
  const collider = { x, z, r: 0.3 };
  let goal = 0;
  let size = 0;
  const update = (dt) => {
    size += Math.max(-dt * 2, Math.min(goal - size, dt * 0.6));
    object.scale.setScalar(0.28 + size * 0.3);
    collider.r = 0.3 + size * 0.24;
  };
  update(0);
  return {
    object,
    collider,
    x,
    z,
    grow(stage, now = false) {
      goal = stage;
      if (now) size = stage;
    },
    update,
  };
}

/** Novelinhos dourados escondidos: [x, z, altura acima do chão]. */
const HIDDEN = [
  [PLACES.arvore.x + 2.6, PLACES.arvore.z - 1.6],
  [PLACES.pedras.x, PLACES.pedras.z, 0.2],
  [PLACES.termas.x - 2.6, PLACES.termas.z - 2.6],
  [PLACES.barco.x - 2.1, PLACES.barco.z - 1.6],
  [PLACES.aboboras.x - 3.2, PLACES.aboboras.z - 1.6],
  [PLACES.baloico.x + 2.7, PLACES.baloico.z - 1.6],
  [PLACES.moinho.x + 1, PLACES.moinho.z - 3.6],
  [PLACES.farol.x + 3.4, PLACES.farol.z + 1.2],
  [PLACES.lagoa.x - 1.5, PLACES.lagoa.z - 8.6],
  [PLACES.coreto.x + 0.5, PLACES.coreto.z - 4.6],
];

export function createSecrets(heightAt) {
  const b = new Builder();
  yarnBall(b, 0, 0, 0, 0.19, ['#ffc933', '#ffe58a', '#f2a91f'], 7);
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#8a5a00' });
  const { geometry } = b.build(material).children[0];
  const mesh = new THREE.InstancedMesh(geometry, material, HIDDEN.length);
  mesh.name = 'segredos';
  mesh.frustumCulled = false;
  const list = HIDDEN.map(([x, z, lift = 0], i) => ({ id: `dourado-${i + 1}`, x, z, y: heightAt(x, z) + lift + 0.28, found: false }));
  const dummy = new THREE.Object3D();
  return {
    mesh,
    list,
    find(id) {
      const secret = list.find((s) => s.id === id);
      if (!secret || secret.found) return false;
      secret.found = true;
      return true;
    },
    update(time, position) {
      mesh.count = 0;
      list.forEach((secret, i) => {
        if (secret.found || Math.hypot(secret.x - position.x, secret.z - position.z) > 45) return;
        dummy.position.set(secret.x, secret.y + Math.sin(time * 2 + i) * 0.06, secret.z);
        dummy.rotation.set(0.3, time * 0.9 + i, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(mesh.count++, dummy.matrix);
      });
      mesh.visible = mesh.count > 0;
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

/** Boneco de neve e árvore enfeitada: aparecem com a neve, e em dezembro a árvore vem sempre. */
export function createFestive(terrain, colliders) {
  const group = new THREE.Group();
  group.name = 'festa';
  const solid = solidMaterial({ snowy: false });
  solid.side = THREE.DoubleSide;
  const lights = new THREE.MeshBasicMaterial({ vertexColors: true });
  const make = ({ x, z, r }, yaw, fill) => {
    const b = new Builder().at(x, terrain.groundHeightAt(x, z), z, yaw);
    fill(b);
    const part = b.build(solid, lights);
    group.add(part);
    const collider = { x, z, r, off: true };
    colliders.push(collider);
    return (shown) => {
      part.visible = shown;
      collider.off = !shown;
    };
  };
  const { praca } = PLACES;
  const showTree = make({ x: praca.x - 5.6, z: praca.z - 3.6, r: 0.75 }, 0, (b) => {
    b.cylinder(0.16, 0.22, 0.8, WOOD, { y: 0.4 });
    for (let i = 0; i < 5; i++) b.add(new THREE.ConeGeometry(1.45 - i * 0.24, 1.25, 18, 2), '#4f9a72', { y: 1.15 + i * 0.62, top: '#0b4a2b' });
    for (let i = 0; i < 44; i++) {
      const t = i / 44;
      const a = t * Math.PI * 9;
      const y = 0.72 + t * 3.1;
      const r = 1.42 * (1 - t * 0.86);
      b.ball(i % 4 ? 0.055 : 0.11, ['#ffd84a', '#ff5d73', '#6fd3ff', '#ffffff', '#8df0a0'][i % 5], { x: Math.cos(a) * r, y, z: Math.sin(a) * r, sides: 8, glow: i % 4 !== 0 });
    }
    yarnBall(b, 0, 4.4, 0, 0.24, ['#ffc933', '#ffe58a', '#f2a91f'], 7);
    for (const [x, z, s, color, tie] of [[0.9, 0.9, 0.42, '#e8506a', '#fff3dc'], [-0.8, 1.05, 0.34, '#4d9ea8', '#ffd84a'], [0.2, 1.35, 0.27, '#f4b53d', '#e8506a']]) {
      b.box(s, s, s, color, { x, y: s / 2, z, ry: x });
      b.box(s * 1.03, s * 1.03, s * 0.2, tie, { x, y: s / 2, z, ry: x });
    }
  });
  const showSnowman = make({ x: praca.x + 2.2, z: praca.z - 6.2, r: 0.6 }, -0.2, (b) => {
    for (const [y, r] of [[0.45, 0.58], [1.15, 0.42], [1.7, 0.31]]) b.ball(r, '#f3f8ff', { y, top: '#ffffff' });
    for (const side of [-1, 1]) {
      b.add(new THREE.ConeGeometry(0.11, 0.2, 10), '#ffffff', { x: side * 0.17, y: 2.0, rz: -side * 0.3 });
      b.ball(0.035, '#33272a', { x: side * 0.11, y: 1.78, z: 0.28, sides: 8 });
      b.tube([[side * 0.36, 1.25, 0], [side * 0.7, 1.45, 0.1], [side * 0.92, 1.68, 0.1]], 0.03, WOOD);
      for (const lift of [-0.05, 0.03]) b.cylinder(0.006, 0.006, 0.26, '#6d7887', { x: side * 0.24, y: 1.66 + lift, z: 0.27, rz: Math.PI / 2, sides: 4 });
    }
    b.ball(0.04, '#ff8fa3', { y: 1.69, z: 0.32, sides: 8 });
    b.add(new THREE.TorusGeometry(0.3, 0.085, 8, 22).rotateX(Math.PI / 2), '#e8506a', { y: 1.45 });
    b.box(0.16, 0.5, 0.07, '#e8506a', { x: 0.18, y: 1.2, z: 0.38, rz: 0.1 });
    for (const y of [1.0, 1.2]) b.ball(0.04, '#33272a', { y, z: 0.42, sides: 8 });
  });
  return {
    group,
    update(time, snow, night) {
      showTree(snow > 0.5 || new Date().getMonth() === 11);
      showSnowman(snow > 0.7);
      lights.color.setScalar(0.85 + night * 0.4 + Math.sin(time * 2.5) * 0.15);
    },
  };
}
