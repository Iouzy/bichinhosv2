import * as THREE from 'three';
import { Builder } from './builder.js';
import { PLACES } from './layout.js';
import { solidMaterial } from './materials.js';
import { lightString } from './vintage.js';

const WOOD = '#8a5f42';
const WOOD_DARK = '#5d3d2e';
const SKY = 380; // dentro da cúpula do céu
const SIZE = 0.72;
const FRIENDS = 26; // lanternas dos vizinhos que sobem com a tua
const FLIGHT = 26; // segundos até se tornar estrela
const TOWARDS = Math.atan2(-0.35, 1); // rumo ao mar, visto do miradouro

/** Constelações que as lanternas vão desenhando: pontos em graus (lado, altura) à volta do centro. */
export const CONSTELLATIONS = [
  { id: 'gato', name: 'O Gato', at: [2, 14], points: [[-6, -4], [-7, 2], [-6, 7], [-3, 4], [3, 4], [6, 7], [7, 2], [6, -4], [0, -7]], loop: true },
  { id: 'coelho', name: 'O Coelho', at: [-19, 13], points: [[-4, -5], [-5, 0], [-3, 3], [-4, 9], [-1, 10], [0, 4], [2, 9], [5, 8], [3, 2], [4, -4]], loop: true },
  { id: 'novelo', name: 'O Novelo', at: [21, 14], points: [[-12, -6], [-7, -5], [-3, -6], [2, -5], [5, -1], [4, 4], [0, 6], [-4, 4], [-4, 0], [0, -1]], loop: false },
];
export const STARS = CONSTELLATIONS.reduce((n, c) => n + c.points.length, 0);

/** Miradouro sobre o mar de onde se lançam lanternas de papel, que ficam no céu como estrelas. */
export function createLanterns(terrain, rng, colliders, lamps) {
  const group = new THREE.Group();
  group.name = 'lanternas';
  const { x: cx, z: cz } = PLACES.lanternas;
  const ground = terrain.groundHeightAt;
  const b = new Builder();
  const solid = solidMaterial();
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  const at = (x, z, yaw = 0) => b.at(x, ground(x, z), z, yaw);

  // Banca com as lanternas por acender, debaixo de um arco de madeira.
  const stand = { x: cx + 3.1, z: cz + 0.7, yaw: -1.35 };
  at(stand.x, stand.z, stand.yaw);
  b.box(1.7, 0.09, 0.7, '#c39a6c', { y: 0.8 });
  for (const sx of [-0.75, 0.75]) b.box(0.09, 0.8, 0.6, WOOD, { x: sx, y: 0.4 });
  for (const [i, color] of ['#ffb45e', '#ff8fa8', '#ffd98a'].entries()) b.cylinder(0.15, 0.19, 0.36, color, { x: -0.5 + i * 0.5, y: 1.03, sides: 10, top: '#fff0cf', glow: true });
  for (const sx of [-1.05, 1.05]) b.cylinder(0.055, 0.075, 2.7, WOOD_DARK, { x: sx, y: 1.35, z: -0.35, sides: 8 });
  b.box(2.6, 0.11, 0.16, WOOD_DARK, { y: 2.66, z: -0.35 });
  b.box(3.0, 0.1, 0.2, '#b23a48', { y: 2.86, z: -0.35 });
  colliders.push({ x: stand.x, z: stand.z, hw: 1.1, hd: 0.55, yaw: stand.yaw });
  lamps.push([stand.x, ground(stand.x, stand.z) + 2.2, stand.z]);

  // Lanternas de chão a marcar o círculo de onde elas partem.
  const poles = [[-4, 3], [-4.2, -2], [4.2, -2.4], [4.4, 3.4]].map(([dx, dz]) => {
    const [x, z] = [cx + dx, cz + dz];
    at(x, z).cylinder(0.05, 0.07, 2.3, WOOD, { y: 1.1, sides: 8 });
    colliders.push({ x, z, r: 0.12 });
    return [x, ground(x, z) + 2.2, z];
  });
  b.at(0, 0, 0);
  lightString(b, poles[0], poles[1], 9);
  lightString(b, poles[2], poles[3], 9);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    at(cx + Math.cos(a) * 1.5, cz + Math.sin(a) * 1.5).ball(0.16, '#b9b3b8', { y: 0.03, s: [1, 0.5, 1], sides: 8, top: '#e3dee0' });
  }
  group.add(b.build(solid, glow));

  // Lanternas a voar: a primeira é a tua.
  const paper = new Builder();
  paper.lathe([[0.2, 0], [0.3, 0.25], [0.34, 0.55], [0.22, 0.8], [0.01, 0.86]], '#ffa648', { sides: 12, detail: 7, top: '#ffe2a0', glow: true });
  paper.cylinder(0.2, 0.2, 0.05, '#fff6d8', { y: 0.01, sides: 12, glow: true });
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  const flying = new THREE.InstancedMesh(paper.build(null, material).children[0].geometry, material, FRIENDS + 1);
  flying.frustumCulled = false;
  flying.visible = false;
  const routes = Array.from({ length: FRIENDS + 1 }, (_, i) => ({ x: i ? cx - 34 + rng() * 60 : cx, z: i ? cz + 16 + rng() * 34 : cz, y: 0, late: i ? rng() * 7 : 0, speed: i ? 0.6 + rng() * 0.7 : 0.62, phase: rng() * 9, s: i ? 0.9 + rng() * 0.9 : 1 }));
  const dummy = new THREE.Object3D();
  let flight = Infinity;

  // Estrelas: seguem quem joga, como o céu.
  const heavens = new THREE.Group();
  heavens.name = 'constelacoes';
  const stars = CONSTELLATIONS.flatMap((c) => c.points.map(([side, up]) => {
    const yaw = TOWARDS - THREE.MathUtils.degToRad(c.at[0] + side * SIZE);
    const lift = THREE.MathUtils.degToRad(c.at[1] + up * SIZE);
    return new THREE.Vector3(Math.sin(yaw) * Math.cos(lift), Math.sin(lift), Math.cos(yaw) * Math.cos(lift)).multiplyScalar(SKY);
  }));
  const uniforms = { uPower: { value: 0 }, uTime: { value: 0 } };
  const points = new THREE.Points(new THREE.BufferGeometry().setFromPoints(stars), new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying float vBeat;
      void main() {
        vBeat = 0.8 + 0.2 * sin(uTime * 1.7 + position.x);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = 36.0;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uPower;
      varying float vBeat;
      void main() {
        vec2 p = gl_PointCoord * 2.0 - 1.0;
        float d = length(p);
        float rays = max(0.0, 1.0 - abs(p.x * p.y) * 26.0) * max(0.0, 1.0 - d);
        gl_FragColor = vec4(vec3(1.0, 0.86, 0.6), (exp(-d * d * 26.0) * 1.3 + rays * 0.45) * vBeat * uPower);
      }`,
  }));
  const lineMaterial = new THREE.LineBasicMaterial({ color: '#ffe3ae', transparent: true, opacity: 0, fog: false, depthWrite: false });
  const lines = new THREE.LineSegments(new THREE.BufferGeometry(), lineMaterial);
  for (const mesh of [points, lines]) {
    mesh.frustumCulled = false;
    mesh.renderOrder = -9;
    heavens.add(mesh);
  }

  let count = 0;
  /** Quantas lanternas já são estrelas. Há um risco entre cada duas seguidas. */
  function setCount(n) {
    count = Math.min(STARS, n);
    points.geometry.setDrawRange(0, count);
    const ends = [];
    let first = 0;
    for (const { points: shape, loop } of CONSTELLATIONS) {
      for (let i = 1; i < shape.length && first + i < count; i++) ends.push(stars[first + i - 1], stars[first + i]);
      if (loop && first + shape.length <= count) ends.push(stars[first + shape.length - 1], stars[first]);
      first += shape.length;
    }
    lines.geometry.dispose();
    lines.geometry = new THREE.BufferGeometry().setFromPoints(ends);
    lines.visible = ends.length > 0;
  }
  setCount(0);
  group.add(flying);

  return {
    group,
    heavens,
    setCount,
    /** Solta uma lanterna em `from`; as dos vizinhos sobem logo atrás. */
    launch(from) {
      Object.assign(routes[0], { x: from.x, y: from.y + 1.5, z: from.z });
      flight = 0;
    },
    get flying() {
      return flight < FLIGHT;
    },
    update(dt, time, night, wet, position) {
      heavens.position.set(position.x, 0, position.z);
      uniforms.uTime.value = time;
      uniforms.uPower.value = night * (1 - wet * 0.85);
      lineMaterial.opacity = night * (1 - wet) * 0.6;
      heavens.visible = night > 0.05 && count > 0;
      glow.color.setScalar(0.72 + night * 0.5);
      group.visible = Math.hypot(position.x - cx, position.z - cz) < 130;
      flight += dt;
      flying.visible = flight < FLIGHT;
      if (!flying.visible) return;
      const far = THREE.MathUtils.smoothstep(FLIGHT - flight, 0, 7); // encolhe até ser só um ponto
      routes.forEach((r, i) => {
        const t = Math.max(0, flight - r.late);
        const drift = t * 0.35 + t * t * 0.018;
        dummy.position.set(r.x + Math.sin(time * 0.5 + r.phase) * Math.min(1, t * 0.2) - drift * 0.35, r.y + t * r.speed * 0.75 + t * t * 0.012, r.z + drift);
        dummy.rotation.set(Math.sin(time * 0.8 + r.phase) * 0.08, r.phase, Math.cos(time * 0.7 + r.phase) * 0.08);
        dummy.scale.setScalar(t > 0 ? r.s * far * Math.min(1, t * 1.5) : 0.0001);
        dummy.updateMatrix();
        flying.setMatrixAt(i, dummy.matrix);
      });
      flying.instanceMatrix.needsUpdate = true;
    },
  };
}
