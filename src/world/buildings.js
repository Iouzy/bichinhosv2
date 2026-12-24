import * as THREE from 'three';
import { FRESH_LEVEL, PLACES } from './layout.js';
import { Builder } from './builder.js';
import { solidMaterial } from './materials.js';
import { siteOf } from './sites.js';

const WOOD = '#8a5f42';
const WOOD_DARK = '#5e4031';

/** Caixa de cartão aberta, com as abas para fora. */
export function cardboardBox(b, x, y, z, w) {
  const h = w * 0.62;
  const card = '#c99a63';
  b.box(w, 0.04, w, '#a97c4c', { x, y: y + 0.02, z, radius: 0.01 });
  for (const [side, ry] of [[1, 0], [1, Math.PI / 2], [1, Math.PI], [1, -Math.PI / 2]]) {
    const out = (d) => ({ x: x + Math.sin(ry) * d * side, z: z + Math.cos(ry) * d * side, ry });
    b.box(w, h, 0.035, card, { ...out(w / 2), y: y + h / 2, top: '#d9ae78', radius: 0.01 });
    b.box(w * 0.94, 0.03, w * 0.42, '#dcb480', { ...out(w * 0.69), y: y + h - 0.07, rx: 0.42, radius: 0.01 });
  }
  b.add(new THREE.TorusGeometry(w * 0.3, 0.09, 8, 20).rotateX(Math.PI / 2), '#f3e2c4', { x, y: y + 0.1, z });
}

export function yarnBall(b, x, y, z, r, colors, strands) {
  b.ball(r * 0.96, colors[0], { x, y, z, sides: 24 });
  for (let i = 0; i < strands; i++) {
    const tilt = i * 2.4;
    b.add(new THREE.TorusGeometry(r * (0.97 + (i % 3) * 0.015), r * 0.045, 4, 30), colors[i % colors.length], {
      x: x + Math.sin(i * 5.1) * r * 0.04,
      y: y + Math.cos(i * 3.7) * r * 0.04,
      z,
      rx: Math.sin(tilt) * 1.5,
      ry: i * 1.13,
    });
  }
}

export function createBuildings(terrain, rng, colliders, decks) {
  const b = new Builder();
  const ground = terrain.groundHeightAt;
  const group = new THREE.Group();
  group.name = 'construcoes';
  const solid = solidMaterial();
  solid.side = THREE.DoubleSide;
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  const lamps = [];
  const board = { x: PLACES.praca.x - 4.6, z: PLACES.praca.z + 3.2, yaw: 2.1 };
  const novelo = new THREE.Group();
  const strands = new THREE.Group();
  const glowing = { uGlow: { value: 0 }, uFaded: { value: 0 } };
  const wool = new THREE.MeshLambertMaterial({ vertexColors: true });
  wool.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, glowing);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uGlow, uFaded;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.4))) + vec3(0.2, 0.15, 0.14), uFaded * 0.7);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.75, 0.55) * uGlow;');
  };
  // `h` só nos grandes: é a altura que a câmara tem de respeitar.
  const block = (x, z, r, h) => colliders.push({ x, z, r, h });
  const blockBox = (x, z, hw, hd, yaw = 0, h) => colliders.push({ x, z, hw, hd, yaw, h });

  // Coreto no meio do prado, aberto a toda a volta.
  {
    const { x, z } = PLACES.coreto;
    const y = ground(x, z);
    const [R, sides] = [3.1, 8];
    b.at(x, y, z);
    b.cylinder(R + 0.25, R + 0.4, 0.5, '#a59d98', { y: 0.1, sides, ry: Math.PI / 8, top: '#cfc4bb' });
    b.cylinder(R + 0.12, R + 0.12, 0.06, '#c98f5c', { y: 0.37, sides, ry: Math.PI / 8 });
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2 + Math.PI / 8;
      const [px, pz] = [Math.sin(a) * (R - 0.12), Math.cos(a) * (R - 0.12)];
      b.cylinder(0.07, 0.09, 2.7, '#fff3dc', { x: px, y: 1.75, z: pz, sides: 10 });
      b.ball(0.12, '#f2b5bd', { x: px, y: 0.52, z: pz, sides: 10 });
      const m = a + Math.PI / 8;
      const [w, d] = [2 * (R - 0.12) * Math.sin(Math.PI / 8), (R - 0.12) * Math.cos(Math.PI / 8)];
      b.box(w, 0.2, 0.09, '#fff3dc', { x: Math.sin(m) * d, y: 3.0, z: Math.cos(m) * d, ry: m });
      // A sul e a norte fica aberto, para passar.
      if (i === 7 || i === 3) continue;
      b.box(w, 0.07, 0.07, '#fff3dc', { x: Math.sin(m) * d, y: 1.12, z: Math.cos(m) * d, ry: m });
      for (let k = 1; k < 7; k++) b.box(0.045, 0.72, 0.03, '#f2b5bd', { x: Math.sin(m) * d + Math.cos(m) * (k / 7 - 0.5) * w, y: 0.74, z: Math.cos(m) * d - Math.sin(m) * (k / 7 - 0.5) * w, ry: m });
      blockBox(x + Math.sin(m) * d, z + Math.cos(m) * d, w / 2, 0.08, m);
      block(x + px, z + pz, 0.12);
    }
    b.add(new THREE.ConeGeometry(R + 0.75, 1.5, sides), '#2f8f95', { y: 3.85, ry: Math.PI / 8, top: '#7cc7c0' });
    b.cylinder(R + 0.74, R + 0.74, 0.1, '#fff3dc', { y: 3.1, sides, ry: Math.PI / 8 });
    b.ball(0.16, '#f2c14e', { y: 4.7 });
    b.ball(0.2, '#ffd88a', { y: 2.75, glow: true, sides: 12 });
    b.cylinder(0.015, 0.015, 0.35, WOOD_DARK, { y: 2.95 });
    decks.push({ x, z, yaw: 0, hw: 2.2, hl: 3, height: () => y + 0.4 }, { x, z, yaw: Math.PI / 2, hw: 1.2, hl: 3, height: () => y + 0.4 });
    lamps.push([x, y + 2.7, z]);
  }

  // Praça: o novelo gigante que dá nome à ilha, e a banca.
  {
    const { x, z } = PLACES.praca;
    const y = ground(x, z);
    b.at(x, y, z);
    for (let ring = 0; ring < 4; ring++) {
      const count = 9 + ring * 7;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + ring * 0.4;
        const r = 2.2 + ring * 1.05;
        b.cylinder(0.43, 0.46, 0.14, ['#cdbfae', '#bfb0a2', '#d9cdbb'][(i + ring) % 3], { x: Math.cos(a) * r, y: 0.01, z: Math.sin(a) * r, sides: 9, s: [1.05, 1, 0.9], ry: i });
      }
    }
    b.cylinder(1.5, 1.7, 0.45, '#a59d98', { y: 0.2, sides: 28, top: '#c9c1b9' });
    novelo.position.set(x, y + 0.4, z);
    const n = new Builder();
    yarnBall(n, 0, 1.4, 0, 1.45, ['#e8506a', '#f5788a', '#d93f5d', '#ff97a2'], 58);
    // Os fios não fazem sombra: basta uma bola lisa lá dentro.
    const threads = n.build(wool);
    for (const mesh of threads.children) mesh.castShadow = false;
    const core = new Builder().ball(1.42, '#d93f5d', { y: 1.4, sides: 20 }).build(wool);
    novelo.add(threads, core);
    // Voltas de fio caídas à volta, que só se veem enquanto ele está desfeito.
    const loose = new Builder();
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4;
      loose.add(new THREE.TorusGeometry(0.4 + (i % 4) * 0.13, 0.055, 5, 26).rotateX(Math.PI / 2), i % 2 ? '#e8506a' : '#f5788a', {
        x: Math.cos(a) * (1.1 + (i % 3) * 0.45), y: 0.06 + (i % 3) * 0.05, z: Math.sin(a) * (1.1 + (i % 3) * 0.45), rx: Math.sin(i * 3) * 0.12, s: [1.2, 1, 0.8], ry: i,
      });
    }
    strands.position.set(x, y + 0.42, z);
    strands.add(loose.build(wool));
    group.add(novelo, strands);
    lamps.push([x, y + 4, z]);
    block(x, z, 1.8, 3.4);

    // O fio solto vai do novelo até ao cesto no alpendre.
    const thread = [[0.9, 0.5, -1.1], [1.6, 0, -2.6], [0.4, 0, -4.6], [-1.6, 0, -6.4], [-0.6, 0, -8.6], [-2.4, 0, -10.8], [-3.6, 0, -12.4]];
    b.at(0, 0, 0).tube(thread.map(([dx, dy, dz], i) => [x + dx, (i ? ground(x + dx, z + dz) + 0.1 : y + dy), z + dz]), 0.05, '#e8506a', { steps: 70 });

    b.at(x + 4.6, ground(x + 4.6, z + 2.6), z + 2.6, -1.9);
    b.box(2.8, 0.95, 1, '#a8744a', { y: 0.48 });
    b.box(3, 0.1, 1.2, '#d9a56c', { y: 1 });
    for (const [px, pz] of [[-1.35, -0.5], [1.35, -0.5], [-1.35, 0.5], [1.35, 0.5]]) b.cylinder(0.06, 0.06, 2.6, WOOD, { x: px, y: 1.3, z: pz });
    for (let i = 0; i < 8; i++) b.add(new THREE.CylinderGeometry(1.05, 1.05, 0.4, 12, 1, false, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), i % 2 ? '#fff4e0' : '#f0944d', { x: -1.4 + i * 0.4, y: 2.45, s: [1, 0.55, 0.95] });
    for (let i = 0; i < 9; i++) b.ball(0.13, ['#e2503f', '#f4b53d', '#7db54a'][Math.floor(i / 3)], { x: -1.1 + (i % 3) * 0.24 + Math.floor(i / 3) * 0.85, y: 1.16, z: 0.12 + (i % 2) * 0.16, sides: 10 });
    blockBox(x + 4.6, z + 2.6, 1.5, 0.65, -1.9);

    // Quadro da ilha: cortiça com papéis, debaixo de um telhadinho.
    b.at(board.x, ground(board.x, board.z), board.z, board.yaw);
    for (const side of [-1, 1]) b.cylinder(0.07, 0.09, 2.35, WOOD, { x: side * 0.98, y: 1.17, sides: 9 });
    b.box(1.9, 1.15, 0.1, '#8a5a38', { y: 1.42 });
    b.box(1.74, 0.99, 0.04, '#d3a066', { y: 1.42, z: 0.055 });
    for (const side of [-1, 1]) b.box(2.5, 0.08, 0.5, '#d1495b', { y: 2.38, z: side * 0.2, rx: side * 0.6, top: '#ef7b86' });
    [['#fff7e6', -0.58, 1.6, 0.06], ['#ffd9e2', -0.12, 1.66, -0.08], ['#d8f0ee', 0.38, 1.58, 0.05], ['#fff0b8', -0.42, 1.2, -0.05], ['#fff7e6', 0.1, 1.2, 0.07], ['#e6dcff', 0.58, 1.22, -0.06]].forEach(([paper, px, py, tilt], i) => {
      b.box(0.34, 0.36, 0.012, paper, { x: px, y: py, z: 0.085, rz: tilt });
      b.ball(0.03, ['#e2503f', '#3d8bd4', '#f4b53d'][i % 3], { x: px, y: py + 0.14, z: 0.1, sides: 8 });
      for (let k = 0; k < 3; k++) b.box(0.2 - k * 0.04, 0.018, 0.012, '#8c7a6c', { x: px, y: py + 0.05 - k * 0.07, z: 0.09, rz: tilt });
    });
    blockBox(board.x, board.z, 1.1, 0.2, board.yaw);
  }

  // Pontes: onde um caminho passa por cima do rio.
  const bridge = (from, to, width) => {
    const dx = to[0] - from[0];
    const dz = to[1] - from[1];
    const length = Math.hypot(dx, dz);
    const yaw = Math.atan2(dx, dz);
    const [h0, h1] = [ground(...from) + 0.06, ground(...to) + 0.06];
    const height = (t) => h0 + (h1 - h0) * t + Math.sin(Math.PI * t) * 0.75;
    b.at(from[0], 0, from[1], yaw);
    const planks = Math.round(length / 0.36);
    for (let i = 0; i < planks; i++) {
      const t = (i + 0.5) / planks;
      const pitch = -Math.atan2(height(t + 0.01) - height(t - 0.01), length * 0.02);
      b.box(width, 0.12, 0.33, i % 3 ? '#b98a5c' : '#a87a4f', { y: height(t) - 0.06, z: t * length, rx: pitch, radius: 0.03 });
    }
    for (const side of [-1, 1]) {
      const rail = Array.from({ length: 9 }, (_, i) => [side * (width / 2 - 0.08), height(i / 8) + 0.9, (i / 8) * length]);
      b.tube(rail, 0.06, WOOD_DARK, { steps: 24 });
      for (const [px, py, pz] of rail) b.cylinder(0.06, 0.07, 1.1, WOOD, { x: px, y: py - 0.45, z: pz, sides: 8 });
      for (let i = 0; i <= 8; i++) {
        const [px, , pz] = rail[i];
        const sin = Math.sin(yaw);
        const cos = Math.cos(yaw);
        block(from[0] + px * cos + pz * sin, from[1] - px * sin + pz * cos, 0.14);
      }
    }
    decks.push({ x: (from[0] + to[0]) / 2, z: (from[1] + to[1]) / 2, yaw, hw: width / 2, hl: length / 2, height });
  };
  for (const path of terrain.paths.slice(0, 2)) {
    let crossing = 0;
    path.forEach(([px, pz], i) => {
      const [qx, qz] = path[crossing];
      if (terrain.riverDistance(px, pz) < terrain.riverDistance(qx, qz)) crossing = i;
    });
    let start = crossing;
    let end = crossing;
    while (ground(...path[start]) < FRESH_LEVEL + 0.9 && start > 0) start--;
    while (ground(...path[end]) < FRESH_LEVEL + 0.9 && end < path.length - 1) end++;
    bridge(path[start], path[end], 2.4);
  }

  // Cais de pesca na praia e um mais pequeno na lagoa.
  const pier = (x, z, yaw, length, level, width) => {
    b.at(x, 0, z, yaw);
    for (let i = 0; i < length / 0.42; i++) b.box(width, 0.1, 0.38, i % 3 ? '#c39a6c' : '#ad8458', { y: level - 0.05, z: i * 0.42, radius: 0.03, ry: Math.sin(i * 7) * 0.02 });
    for (let i = 0; i <= length; i += 3) for (const side of [-1, 1]) b.cylinder(0.12, 0.14, 4.4, WOOD_DARK, { x: side * (width / 2), y: level - 1.6, z: i, sides: 10 });
    decks.push({ x: x + Math.sin(yaw) * length / 2, z: z + Math.cos(yaw) * length / 2, yaw, hw: width / 2, hl: length / 2 + 0.2, height: () => level });
  };
  let shore = 70;
  while (ground(10, shore) > 0.95 && shore < 100) shore += 0.5;
  pier(10, shore - 1, 0, 17, 1.05, 2.6);
  const cais = { x: 10, z: shore + 14 };
  const dock = { x: 10.6, z: shore + 4.5, r: 2.2, yaw: Math.PI };
  pier(PLACES.lagoa.x - 1.5, PLACES.lagoa.z - 15.5, 0, 7.5, 1.75, 1.8);

  // O feixe do farol; a torre está em `shells.js`.
  const beacon = new THREE.Group();
  {
    const { x, z } = PLACES.farol;
    const y = ground(x, z);
    const beam = new THREE.Mesh(
      new THREE.ConeGeometry(4.5, 60, 24, 1, true).rotateX(-Math.PI / 2).translate(0, 0, 30),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { uPower: { value: 0 } },
        vertexShader: 'varying float vAlong; void main() { vAlong = position.z / 60.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'varying float vAlong; uniform float uPower; void main() { gl_FragColor = vec4(vec3(1.0, 0.9, 0.6) * pow(1.0 - vAlong, 2.0) * 0.22 * uPower, 1.0); }',
      }),
    );
    beacon.add(beam);
    beacon.position.set(x, y + 14.4, z);
    beacon.userData.beam = beam;
    group.add(beacon);
  }

  // Moinho: as velas rodam, por isso ficam numa malha à parte.
  const sails = new THREE.Group();
  {
    const { x, z } = PLACES.moinho;
    const y = ground(x, z);
    const { yaw } = siteOf('moinho');
    const s = new Builder();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const out = (r, side = 0) => ({ x: Math.cos(a) * r - Math.sin(a) * side, y: Math.sin(a) * r + Math.cos(a) * side, rz: a });
      s.box(5.5, 0.18, 0.14, WOOD, out(2.75));
      s.box(3.9, 1.4, 0.05, ['#ffd9a0', '#ffc2cf', '#c9e6f2', '#d9ecb4'][i], out(3.5, 0.75));
    }
    s.ball(0.42, WOOD_DARK, {});
    sails.add(s.build(solid, glow));
    sails.position.set(x + Math.sin(yaw) * 5.1, y + 8.75, z + Math.cos(yaw) * 5.1);
    sails.rotation.y = yaw;
    group.add(sails);
  }

  // Clareira do pinhal: roda de cogumelos gigantes que brilham de noite.
  {
    const { x, z } = PLACES.clareira;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const r = 5.4 + Math.sin(i * 5) * 0.6;
      const [px, pz] = [x + Math.cos(a) * r, z + Math.sin(a) * r];
      if (terrain.pathDistance(px, pz) < 1.6) continue;
      const size = 0.7 + ((i * 7) % 5) * 0.22;
      b.at(px, ground(px, pz), pz, i);
      b.lathe([[0.2, -0.1], [0.14, 0.7], [0.17, 1.3]], '#efe7da', { s: size });
      b.lathe([[0.1, 1.15], [0.8, 1.1], [0.72, 1.45], [0.35, 1.75], [0.01, 1.82]], '#3f7f9a', { top: '#7fd0d8', s: size });
      b.add(new THREE.CircleGeometry(0.7, 22).rotateX(Math.PI / 2), '#a8fff0', { y: 1.09 * size, s: size, glow: true });
      // Pintas no chapéu, que são o que se vê de longe à noite.
      for (let n = 0; n < 9; n++) {
        const around = n * 2.4;
        const down = 0.25 + (n / 9) * 0.95;
        const r = Math.sin(down) * 0.79;
        b.ball(0.05 + (n % 3) * 0.022, '#a8fff0', { x: Math.cos(around) * r * size, y: (1.13 + Math.cos(down) * 0.68) * size, z: Math.sin(around) * r * size, s: size, sides: 8, glow: true });
      }
      block(px, pz, 0.3 * size);
    }
    b.at(x, ground(x, z), z);
    b.cylinder(0.9, 1.05, 0.5, '#7a543b', { y: 0.2, sides: 20 });
    b.cylinder(0.84, 0.84, 0.02, '#d9ab75', { y: 0.46, sides: 20 });
    block(x, z, 1.05);
  }

  // Candeeiros ao longo dos caminhos.
  for (const path of terrain.paths) {
    for (let i = 5; i < path.length - 3; i += 10) {
      const side = (i / 5) % 4 < 2 ? 1 : -1;
      const [ax, az] = path[i];
      const [bx, bz] = path[i + 1];
      const length = Math.hypot(bx - ax, bz - az);
      const x = ax - ((bz - az) / length) * 1.9 * side;
      const z = az + ((bx - ax) / length) * 1.9 * side;
      const y = ground(x, z);
      if (terrain.riverDistance(x, z) < 1.5 || y < 1.1 || terrain.pathDistance(x, z) < 1.4) continue;
      if (Math.hypot(x - PLACES.praca.x, z - PLACES.praca.z) < 5.5) continue;
      b.at(x, y, z, Math.atan2(ax - x, az - z));
      b.cylinder(0.05, 0.09, 2.3, WOOD_DARK, { y: 1.1, sides: 8 });
      b.tube([[0, 2.2, 0], [0, 2.55, 0.12], [0, 2.5, 0.45]], 0.04, WOOD_DARK, { steps: 6, sides: 5 });
      b.ball(0.19, '#ffd88a', { y: 2.22, z: 0.45, glow: true, sides: 12 });
      b.lathe([[0.24, 2.32], [0.16, 2.44], [0.01, 2.5]], '#e8506a', { z: 0.45, sides: 12, detail: 4 });
      block(x, z, 0.16);
      lamps.push([x + ((ax - x) / 1.9) * 0.45, y + 2.2, z + ((az - z) / 1.9) * 0.45]);
    }
  }

  group.add(b.build(solid, glow));

  // Só há quatro luzes a sério: mudam-se para os candeeiros mais próximos de quem joga.
  const lights = Array.from({ length: 4 }, () => {
    const light = new THREE.PointLight('#ffc070', 0, 11, 1.6);
    group.add(light);
    return light;
  });

  function update(dt, time, night, position, warmth, room) {
    sails.visible = room !== 'moinho'; // de dentro não se vê o que está por cima do teto
    novelo.scale.setScalar(0.5 + warmth * 0.5);
    strands.visible = warmth < 0.95;
    strands.scale.set(1, 1 - warmth, 1);
    glowing.uFaded.value = 1 - warmth;
    glowing.uGlow.value = warmth * night * (0.55 + Math.sin(time * 1.4) * 0.08);
    sails.rotation.z = time * 0.45;
    beacon.rotation.y = time * 0.5;
    beacon.visible = night > 0.05;
    beacon.userData.beam.material.uniforms.uPower.value = night;
    glow.color.setScalar(0.62 + night * 0.75);
    const nearest = lamps
      .map((lamp) => ({ lamp, d: (lamp[0] - position.x) ** 2 + (lamp[2] - position.z) ** 2 }))
      .sort((a, c) => a.d - c.d);
    lights.forEach((light, i) => {
      const { lamp, d } = nearest[i];
      light.position.set(...lamp);
      // Apaga-se ao longe, para não se notar quando muda de candeeiro.
      light.intensity = night * 9 * THREE.MathUtils.smoothstep(34 - Math.sqrt(d), 0, 10);
    });
  }

  return { group, update, cais, dock, board, smoke: [], lamps };
}
