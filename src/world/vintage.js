import * as THREE from 'three';
import { Builder } from './builder.js';
import { roundDoor } from './buildings.js';
import { PLACES } from './layout.js';
import { solidMaterial } from './materials.js';

const WOOD = '#8a5f42';
const WOOD_DARK = '#5d3d2e';
const CREAM = '#fff3dc';
const BRASS = '#e0b04e';
const CHROME = '#dfe6ea';

const SCREEN = { w: 8, h: 4.5, y: 3.35, z: -6 };

/** Filme mudo original, todo calculado: contagem, uma perseguição ao novelo e um final com estrelas. */
function filmMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uPower: { value: 0 }, uLight: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uTime, uPower, uLight;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }
      float ball(vec2 p, vec2 c, vec2 r) { return (length((p - c) / r) - 1.0) * min(r.x, r.y); }
      float stick(vec2 p, vec2 a, vec2 b, float r) {
        vec2 d = b - a;
        return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0)) - r;
      }
      float ink(float d) { return smoothstep(0.012, -0.012, d); }
      // Gato de perfil a correr; a origem fica entre as patas.
      float cat(vec2 p, float run) {
        p.y -= abs(sin(run)) * 0.07;
        float d = ball(p, vec2(0.0, 0.3), vec2(0.3, 0.17));
        d = min(d, ball(p, vec2(0.33, 0.47), vec2(0.17, 0.155)));
        for (int i = 0; i < 2; i++) {
          vec2 e = vec2(0.26 + float(i) * 0.14, 0.6);
          d = min(d, max(abs(p.x - e.x) * 1.7 + (p.y - e.y) - 0.11, e.y - 0.05 - p.y));
        }
        float s = sin(run);
        d = min(d, stick(p, vec2(0.18, 0.22), vec2(0.2 + s * 0.2, 0.02), 0.045));
        d = min(d, stick(p, vec2(0.13, 0.22), vec2(0.14 - s * 0.18, 0.02), 0.045));
        d = min(d, stick(p, vec2(-0.17, 0.22), vec2(-0.2 + s * 0.18, 0.02), 0.045));
        d = min(d, stick(p, vec2(-0.21, 0.22), vec2(-0.24 - s * 0.2, 0.02), 0.045));
        vec2 t = p - vec2(-0.27, 0.36);
        t.x += sin(t.y * 7.0 + run) * 0.05;
        return min(d, stick(t, vec2(0.0), vec2(-0.13, 0.36), 0.045));
      }
      void main() {
        float time = mod(uTime, 34.0);
        vec2 p = (vUv * 2.0 - 1.0) * vec2(1.78, 1.0);
        p += (hash(vec2(floor(uTime * 12.0), 3.0)) - 0.5) * 0.006;
        float tone;
        if (time < 4.0) {
          // Fita de contagem: círculos, mira e um ponteiro a rodar.
          float a = fract(atan(p.x, p.y) / 6.2832 + 1.0);
          tone = 0.78 - 0.22 * step(a, fract(time));
          float r = length(p);
          tone *= 1.0 - 0.75 * (ink(abs(r - 0.78) - 0.012) + ink(abs(r - 0.66) - 0.012));
          tone *= 1.0 - 0.6 * max(ink(abs(p.x) - 0.004), ink(abs(p.y) - 0.004));
          for (int i = 0; i < 4; i++) {
            float n = float(i);
            if (n < 4.0 - floor(time)) tone *= 1.0 - 0.9 * ink(ball(p, vec2((n - (3.0 - floor(time)) * 0.5) * 0.26, 0.0), vec2(0.09)));
          }
        } else {
          float t = time - 4.0;
          bool ending = t > 20.0;
          tone = 0.86 - 0.32 * vUv.y;
          // Lua, estrelas e dois montes que passam a velocidades diferentes.
          vec2 moon = vec2(0.95 - (ending ? 0.95 : t * 0.02), ending ? 0.2 : 0.5);
          float size = ending ? 0.62 : 0.25;
          float disc = ink(ball(p, moon, vec2(size)));
          tone = mix(tone + exp(-length(p - moon) * 2.4) * 0.2, 0.98, disc);
          vec2 cell = floor(p * 5.0);
          vec2 star = fract(p * 5.0) - 0.5;
          tone += (1.0 - disc) * step(0.8, hash(cell)) * smoothstep(0.12, 0.0, length(star)) * (0.4 + 0.3 * sin(uTime * 3.0 + hash(cell) * 9.0)) * step(-0.1, p.y);
          float scroll = ending ? 0.0 : t * 0.5;
          tone = mix(tone, 0.5, ink(p.y + 0.22 - sin(p.x * 1.6 + scroll * 0.4) * 0.16 - sin(p.x * 3.1 + scroll) * 0.04));
          tone = mix(tone, 0.27, ink(p.y + 0.5 - sin(p.x * 2.1 + scroll * 1.5) * 0.05));
          if (!ending) {
            float bounce = abs(sin(t * 3.0)) * 0.3;
            vec2 wool = vec2(0.62 + sin(t * 0.7) * 0.35, -0.42 + bounce);
            float yarn = ink(ball(p, wool, vec2(0.14)));
            float lines = 0.5 + 0.5 * sin((p.x - wool.x) * 45.0 + (p.y - wool.y) * 30.0 * sin(t * 4.0));
            tone = mix(tone, 0.5 + lines * 0.4, yarn);
            tone = mix(tone, 0.6, ink(stick(p, wool - vec2(0.12, 0.05), vec2(-1.8, -0.53), 0.008)));
            tone = mix(tone, 0.07, ink(cat((p - vec2(-0.45 + sin(t * 0.7 - 0.6) * 0.3, -0.56)) / 1.15, t * 11.0)));
          } else {
            // Dois gatos sentados à frente da lua, com as caudas enroladas.
            for (int i = 0; i < 2; i++) {
              float side = float(i) * 2.0 - 1.0;
              vec2 q = p - vec2(side * 0.2, -0.46);
              float d = ball(q, vec2(0.0, 0.2), vec2(0.15, 0.24));
              d = min(d, ball(q, vec2(-side * 0.02, 0.5), vec2(0.13, 0.12)));
              for (int k = 0; k < 2; k++) {
                float ex = -side * 0.02 + (float(k) - 0.5) * 0.15;
                d = min(d, max(abs(q.x - ex) * 1.7 + (q.y - 0.6) - 0.09, 0.56 - q.y));
              }
              d = min(d, stick(q, vec2(side * 0.1, 0.03), vec2(side * 0.36, 0.1 + sin(uTime * 2.0 + side) * 0.05), 0.035));
              tone = mix(tone, 0.07, ink(d));
            }
          }
          // Abre e fecha em círculo.
          float iris = 2.2 * smoothstep(0.0, 1.4, t) * smoothstep(0.0, 1.6, abs(t - 20.0)) * (1.0 - smoothstep(28.4, 29.8, t));
          tone *= smoothstep(iris, iris - 0.05, length(p));
        }
        // Película gasta: tremura, riscos, pó e cantos escuros.
        tone *= 0.93 + 0.07 * hash(vec2(floor(uTime * 14.0), 1.0));
        float line = hash(vec2(floor(uTime * 5.0), 7.0)) * 3.5 - 1.75;
        tone += 0.13 * smoothstep(0.008, 0.0, abs(p.x - line));
        tone += (hash(p + fract(uTime)) - 0.5) * 0.07;
        tone *= 1.0 - 0.22 * dot(p, p) * 0.3;
        vec3 film = pow(mix(vec3(0.13, 0.07, 0.09), vec3(1.0, 0.9, 0.74), clamp(tone, 0.0, 1.0)), vec3(2.2));
        vec3 blank = vec3(0.93, 0.89, 0.82) * uLight;
        gl_FragColor = vec4(mix(blank, film, uPower), 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

/** Descapotável de outros tempos, de frente para -z. */
function car(b, body, trim) {
  b.box(1.9, 0.52, 4.3, body, { y: 0.62, radius: 0.24, top: body });
  b.box(1.78, 0.34, 1.5, body, { y: 0.92, z: -1.28, radius: 0.16 });
  b.box(1.78, 0.3, 1.1, body, { y: 0.9, z: 1.52, radius: 0.14 });
  b.box(1.95, 0.16, 4.1, trim, { y: 0.55, radius: 0.07 });
  b.box(1.5, 0.12, 1.9, '#4a2f33', { y: 0.86, z: 0.2 });
  for (const z of [0.18, 0.98]) {
    b.box(1.46, 0.18, 0.55, '#fff0dc', { y: 0.86, z: z - 0.18, radius: 0.08 });
    b.box(1.46, 0.52, 0.17, '#fff0dc', { y: 1.1, z: z + 0.16, rx: 0.14, radius: 0.08 });
  }
  b.box(1.62, 0.05, 0.05, CHROME, { y: 1.55, z: -0.62 });
  for (const x of [-0.79, 0.79]) b.box(0.05, 0.56, 0.05, CHROME, { x, y: 1.3, z: -0.62 });
  b.add(new THREE.TorusGeometry(0.17, 0.025, 6, 18), '#4a2f33', { x: -0.38, y: 1.16, z: -0.32, rx: -0.5 });
  for (const side of [-1, 1]) {
    // Barbatanas, faróis e rodas de faixa branca.
    b.add(new THREE.ConeGeometry(0.14, 1.1, 8).rotateX(Math.PI / 2), body, { x: side * 0.85, y: 1.02, z: 1.7, s: [0.7, 1.9, 1] });
    b.ball(0.085, '#ff5a5f', { x: side * 0.85, y: 0.96, z: 2.2, glow: true, sides: 10 });
    b.add(new THREE.CylinderGeometry(0.19, 0.19, 0.16, 18).rotateX(Math.PI / 2), CHROME, { x: side * 0.66, y: 0.84, z: -2.06 });
    b.add(new THREE.CircleGeometry(0.145, 18).rotateY(Math.PI), '#fff0c0', { x: side * 0.66, y: 0.84, z: -2.15, glow: true });
    for (const z of [-1.3, 1.3]) {
      const wheel = (r, w, color) => b.add(new THREE.CylinderGeometry(r, r, w, 20).rotateZ(Math.PI / 2), color, { x: side * 0.88, y: 0.37, z });
      wheel(0.37, 0.24, '#3a3038');
      wheel(0.27, 0.26, '#fbf6ea');
      wheel(0.18, 0.28, CHROME);
    }
  }
  for (const z of [-2.16, 2.16]) b.box(1.86, 0.17, 0.16, CHROME, { y: 0.5, z, radius: 0.07 });
  for (let i = 0; i < 5; i++) b.box(0.13, 0.14, 0.04, CHROME, { x: -0.36 + i * 0.18, y: 0.72, z: -2.16 });
}

export function lightString(b, from, to, count) {
  const at = (t) => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - Math.sin(Math.PI * t) * 0.7, from[2] + (to[2] - from[2]) * t];
  b.tube([0, 0.25, 0.5, 0.75, 1].map(at), 0.014, WOOD_DARK, { sides: 4, steps: 12 });
  for (let i = 1; i < count; i++) {
    const [x, y, z] = at(i / count);
    b.ball(0.075, ['#ffd98a', '#ffb3c7', '#ffe9b8', '#bfe8e2'][i % 4], { x, y: y - 0.09, z, glow: true, sides: 8 });
  }
}

export function heart(size) {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.9).bezierCurveTo(-1.5, 0.1, -0.9, 1.1, 0, 0.45).bezierCurveTo(0.9, 1.1, 1.5, 0.1, 0, -0.9);
  return new THREE.ShapeGeometry(shape, 8).scale(size, size, size);
}

/** Lua em quarto crescente, de néon. */
function crescent(b, x, y, z, r, color, options = {}) {
  const points = [];
  for (let i = 0; i <= 12; i++) {
    const a = -1.15 - (i / 12) * 3.98;
    points.push([x + Math.cos(a) * r, y + Math.sin(a) * r, z]);
  }
  for (let i = 1; i < 9; i++) {
    const a = 1.15 + (i / 9) * 3.98;
    points.push([x + r * 0.36 + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.9, z]);
  }
  points.push(points[0]);
  b.tube(points, 0.05, color, { steps: 64, sides: 6, glow: true, ...options });
}

/** O recanto vintage: um cinema ao ar livre e uma loja de roupa dentro de uma mala gigante. */
export function createVintage(terrain, colliders, lamps) {
  const group = new THREE.Group();
  group.name = 'vintage';
  const ground = terrain.groundHeightAt;
  const solid = solidMaterial();
  solid.side = THREE.DoubleSide;
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const b = new Builder();
  const { cinema, loja } = PLACES;
  const floor = ground(cinema.x, cinema.z);

  // Ecrã com cortinas e luzes à volta.
  b.at(cinema.x, floor, cinema.z);
  const { w, h, y, z } = SCREEN;
  b.box(w + 0.7, h + 0.7, 0.22, '#8f2f45', { y, z: z - 0.16, top: '#b8435a' });
  for (const side of [-1, 1]) {
    b.box(0.3, y + h / 2 + 0.3, 0.3, WOOD, { x: side * (w / 2 + 0.55), y: (y + h / 2) / 2, z: z - 0.2 });
    b.ball(0.26, BRASS, { x: side * (w / 2 + 0.55), y: y + h / 2 + 0.45, z: z - 0.2, sides: 14 });
    b.box(0.2, 3.4, 0.2, WOOD_DARK, { x: side * 2.6, y: 1.5, z: z - 1.0, rx: 0.42 });
    // Cortina apanhada ao lado.
    for (let i = 0; i < 4; i++) b.lathe([[0.2, 0.9], [0.13, 2.1], [0.24, 3.6], [0.27, y + h / 2 + 0.2]], i % 2 ? '#d14f6b' : '#b8435a', { x: side * (w / 2 - 0.05 + i * 0.17), z: z + 0.02 + (i % 2) * 0.07, sides: 9 });
    b.add(new THREE.TorusGeometry(0.42, 0.06, 6, 18).rotateX(Math.PI / 2), BRASS, { x: side * (w / 2 + 0.2), y: 2.1, z: z + 0.05 });
  }
  for (let i = 0; i < 9; i++) b.add(new THREE.SphereGeometry(0.55, 12, 7, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), i % 2 ? '#d14f6b' : '#b8435a', { x: (i - 4) * 0.98, y: y + h / 2 + 0.32, z: z + 0.05, s: [1, 0.85, 0.4] });
  for (let i = 0; i < 19; i++) b.ball(0.075, i % 2 ? '#ffe9b8' : '#ffb3c7', { x: (i - 9) * 0.48, y: y + h / 2 + 0.42, z: z + 0.14, glow: true, sides: 8 });
  crescent(b, 0, y + h / 2 + 1.15, z, 0.5, '#ffb3c7');
  b.box(2.6, 0.12, 0.12, WOOD, { y: y + h / 2 + 0.55, z: z - 0.05 });
  colliders.push({ x: cinema.x, z: cinema.z + z - 0.2, hw: w / 2 + 0.8, hd: 0.4, yaw: 0, h: 6 });

  // Dois carros e, ao meio, mantas com almofadas.
  const seats = [];
  const seat = (x, zz, height) => seats.push({ x: cinema.x + x, z: cinema.z + zz, yaw: Math.PI, y: height });
  for (const [x, zz, body, trim] of [[-4, 2.6, '#8fd3c4', '#fff3dc'], [4, 2.6, '#f2a7b5', '#fff3dc']]) {
    b.at(cinema.x + x, ground(cinema.x + x, cinema.z + zz), cinema.z + zz);
    car(b, body, trim);
    colliders.push({ x: cinema.x + x, z: cinema.z + zz, hw: 0.98, hd: 2.2, yaw: 0 });
  }
  for (const [x, zz, color, cushion] of [[-1.15, 0.9, '#c9566f', '#ffe0a8'], [1.15, 0.9, '#5d8f9c', '#f7b8c4']]) {
    b.at(cinema.x + x, ground(cinema.x + x, cinema.z + zz) + 0.02, cinema.z + zz);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) b.box(0.4, 0.05, 0.42, (i + j) % 2 ? CREAM : color, { x: (i - 2) * 0.4, y: 0.03, z: (j - 2) * 0.42 });
    for (const side of [-1, 1]) b.box(0.62, 0.2, 0.55, cushion, { x: side * 0.45, y: 0.15, z: 0.5, ry: side * 0.12, radius: 0.09 });
    seat(x - 0.45, zz + 0.5, 0.25);
    seat(x + 0.45, zz + 0.5, 0.25);
  }

  // Projetor numa mesinha, com as duas bobinas.
  const back = 6.6;
  b.at(cinema.x, ground(cinema.x, cinema.z + back), cinema.z + back);
  b.cylinder(0.5, 0.5, 0.08, WOOD, { y: 1.05, sides: 22 });
  for (let i = 0; i < 3; i++) b.cylinder(0.04, 0.05, 1.1, WOOD_DARK, { x: Math.cos(i * 2.1) * 0.3, y: 0.52, z: Math.sin(i * 2.1) * 0.3, sides: 8 });
  b.box(0.34, 0.42, 0.62, '#4d6d78', { y: 1.32, radius: 0.08, top: '#7fa3ab' });
  b.add(new THREE.CylinderGeometry(0.1, 0.13, 0.26, 16).rotateX(Math.PI / 2), BRASS, { y: 1.36, z: -0.42 });
  b.add(new THREE.CircleGeometry(0.09, 16).rotateY(Math.PI), '#fff6d8', { y: 1.36, z: -0.56, glow: true });
  for (const dz of [-0.2, 0.3]) {
    b.add(new THREE.TorusGeometry(0.24, 0.05, 6, 24).rotateY(Math.PI / 2), '#4a3a40', { x: 0.1, y: 1.78, z: dz });
    b.add(new THREE.CylinderGeometry(0.07, 0.07, 0.1, 12).rotateZ(Math.PI / 2), BRASS, { x: 0.1, y: 1.78, z: dz });
    for (let i = 0; i < 3; i++) b.box(0.03, 0.46, 0.04, BRASS, { x: 0.1, y: 1.78, z: dz, rx: (i * Math.PI) / 3 });
  }
  colliders.push({ x: cinema.x, z: cinema.z + back, r: 0.55 });

  // Carrinho das pipocas.
  {
    const [x, zz] = [cinema.x - 5.2, cinema.z + 6.4];
    b.at(x, ground(x, zz), zz, 0.9);
    b.box(1.3, 0.75, 0.85, '#d9485f', { y: 0.72 });
    for (let i = 0; i < 4; i++) b.box(0.16, 0.7, 0.88, CREAM, { x: -0.48 + i * 0.32, y: 0.72 });
    for (const px of [-0.58, 0.58]) for (const pz of [-0.36, 0.36]) b.cylinder(0.03, 0.03, 0.95, BRASS, { x: px, y: 1.55, z: pz, sides: 8 });
    for (let i = 0; i < 26; i++) b.ball(0.1, ['#fff6dc', '#ffe9a8', '#ffffff'][i % 3], { x: Math.cos(i * 2.4) * 0.48 * Math.sqrt(i / 26), y: 1.34 - i * 0.007, z: Math.sin(i * 2.4) * 0.3 * Math.sqrt(i / 26), sides: 7 });
    for (let i = 0; i < 6; i++) b.add(new THREE.CylinderGeometry(0.5, 0.5, 0.25, 12, 1, false, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), i % 2 ? CREAM : '#d9485f', { x: -0.625 + i * 0.25, y: 2.0, s: [1, 0.7, 1] });
    for (const side of [-1, 1]) {
      b.add(new THREE.TorusGeometry(0.3, 0.04, 6, 24), BRASS, { x: side * 0.4, y: 0.32, z: 0.48 });
      for (let i = 0; i < 4; i++) b.box(0.58, 0.025, 0.03, BRASS, { x: side * 0.4, y: 0.32, z: 0.48, rz: (i * Math.PI) / 4 });
    }
    b.ball(0.09, '#ffe9b8', { y: 1.86, glow: true, sides: 10 });
    colliders.push({ x, z: zz, r: 0.8 });
  }

  // Postes com fios de luzes por cima da plateia.
  const poles = [[-6.6, -4.4], [-7, 7.6], [7, 7.6], [6.6, -4.4]].map(([dx, dz]) => {
    const [x, zz] = [cinema.x + dx, cinema.z + dz];
    b.at(x, ground(x, zz), zz).cylinder(0.07, 0.1, 4.1, WOOD, { y: 2, sides: 10 }).ball(0.13, BRASS, { y: 4.1, sides: 10 });
    colliders.push({ x, z: zz, r: 0.16 });
    return [x, ground(x, zz) + 4, zz];
  });
  b.at(0, 0, 0);
  lightString(b, poles[0], poles[1], 14);
  lightString(b, poles[1], poles[2], 16);
  lightString(b, poles[2], poles[3], 14);
  lamps.push([cinema.x - 5, floor + 3.4, cinema.z + 5.5], [cinema.x + 5, floor + 3.4, cinema.z + 5.5]);

  // Loja: uma mala de viagem gigante, com porta e autocolantes de outras paragens.
  {
    const { x, z: lz, yaw } = loja;
    b.at(x, ground(x, lz), lz, yaw);
    const [mw, mh, md] = [6.2, 3.9, 3.1];
    b.box(mw, mh, md, '#b8674f', { y: mh / 2, radius: 0.32, top: '#d98b69' });
    for (const px of [-2.05, 2.05]) {
      b.box(0.36, mh + 0.08, md + 0.08, '#6d3d33', { x: px, y: mh / 2, radius: 0.1 });
      b.box(0.62, 0.42, 0.1, BRASS, { x: px, y: 3.1, z: md / 2 + 0.06 });
      b.box(0.34, 0.18, 0.12, '#6d3d33', { x: px, y: 3.1, z: md / 2 + 0.08 });
    }
    b.box(mw + 0.05, 0.1, md + 0.05, '#7f4638', { y: 3.45 });
    for (const px of [-1, 1]) for (const py of [0.32, mh - 0.32]) for (const pz of [-1, 1]) b.ball(0.42, BRASS, { x: px * (mw / 2 - 0.27), y: py, z: pz * (md / 2 - 0.27), sides: 14 });
    b.tube([[-0.95, mh - 0.1, 0], [-0.85, mh + 0.6, 0], [0, mh + 0.78, 0], [0.85, mh + 0.6, 0], [0.95, mh - 0.1, 0]], 0.17, '#6d3d33', { sides: 10, steps: 24 });
    for (const px of [-0.95, 0.95]) b.cylinder(0.26, 0.26, 0.12, BRASS, { x: px, y: mh + 0.03 });
    roundDoor(b, { x: 0, y: 1.2, z: md / 2 + 0.05, color: '#3f8f8a' });
    // Etiqueta presa à pega.
    b.box(0.75, 0.46, 0.05, CREAM, { x: 1.35, y: mh + 0.25, z: 0.5, rz: -0.35 });
    b.add(heart(0.13), '#d9485f', { x: 1.35, y: mh + 0.25, z: 0.535, rz: -0.35 });
    // Letreiro de néon por cima da porta: lua e corações.
    const front = md / 2 + 0.13;
    crescent(b, 0, 3.02, front, 0.36, '#ff9ec4');
    for (const side of [-1, 1]) b.add(heart(0.16), '#ff7fa8', { x: side * 0.85, y: 3.0, z: front, glow: true });
    // Autocolantes: palmeiras ao pôr do sol, uma rosa e uma onda.
    const sticker = (px, py, r, color, rz) => b.add(new THREE.CylinderGeometry(r, r, 0.03, 22).rotateX(Math.PI / 2), color, { x: px, y: py, z: md / 2 + 0.02, rz });
    sticker(-2.7, 1.9, 0.32, '#ffd27d', 0);
    b.add(new THREE.CircleGeometry(0.2, 18, 0, Math.PI), '#f2705f', { x: -2.7, y: 1.86, z: md / 2 + 0.04 });
    b.box(0.5, 0.04, 0.01, '#3f8f8a', { x: -2.7, y: 1.82, z: md / 2 + 0.04 });
    sticker(2.72, 2.25, 0.28, '#bfe3df', 0);
    for (let i = 0; i < 6; i++) b.add(new THREE.CircleGeometry(0.075, 10), i ? '#d9485f' : '#a52f48', { x: 2.72 + (i ? Math.cos(i * 1.256) * 0.09 : 0), y: 2.27 + (i ? Math.sin(i * 1.256) * 0.09 : 0), z: md / 2 + 0.045 + (i ? 0 : 0.004) });
    // Montras de cada lado, com um vestido em cada uma.
    for (const [px, dress, top] of [[-1.36, '#d9485f', '#ff9aa8'], [1.36, '#4d8f9c', '#a5dbe0']]) {
      b.box(0.86, 1.75, 0.08, WOOD_DARK, { x: px * 1.0, y: 1.3, z: md / 2 + 0.03 });
      b.box(0.72, 1.6, 0.05, '#ffe6b8', { x: px, y: 1.3, z: md / 2 + 0.07, glow: true });
      b.lathe([[0.27, 0.72], [0.2, 0.95], [0.085, 1.28], [0.13, 1.5], [0.1, 1.66]], dress, { x: px, z: md / 2 + 0.16, s: [1, 1, 0.5], sides: 16, top });
      b.add(new THREE.TorusGeometry(0.09, 0.022, 6, 16).rotateX(Math.PI / 2), CREAM, { x: px, y: 1.28, z: md / 2 + 0.16, s: [1, 1, 0.55] });
      for (let i = 0; i < 6; i++) b.ball(0.022, CREAM, { x: px + ((i % 3) - 1) * 0.11, y: 0.84 + (i > 2 ? 0.17 : 0), z: md / 2 + 0.29 - (i > 2 ? 0.05 : 0), sides: 6 });
    }
    // Lambreta e um varão à porta.
    b.box(1.9, 0.06, 0.9, '#e4a853', { y: 0.05, z: md / 2 + 0.75, radius: 0.03 });
    for (const px of [-4.3, -3.35]) b.cylinder(0.03, 0.04, 1.5, BRASS, { x: px, y: 0.75, z: 1.2, sides: 8 });
    b.add(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 8).rotateZ(Math.PI / 2), BRASS, { x: -3.82, y: 1.5, z: 1.2 });
    ['#ffd27d', '#c86f9c', '#8fd3c4', '#f2705f'].forEach((color, i) => b.lathe([[0.24, 0.55], [0.13, 1.0], [0.15, 1.3], [0.04, 1.42]], color, { x: -4.17 + i * 0.23, z: 1.2, s: [0.4, 1, 1], sides: 12, top: CREAM }));
    colliders.push({ x, z: lz, hw: mw / 2, hd: md / 2, yaw, h: 4.8 });
    colliders.push({ x: x + Math.cos(yaw) * -3.82 + Math.sin(yaw) * 1.2, z: lz + Math.sin(yaw) * 3.82 + Math.cos(yaw) * 1.2, r: 0.5 });
    lamps.push([x + Math.sin(yaw) * 2.6, ground(x, lz) + 3.2, lz + Math.cos(yaw) * 2.6]);
  }

  const scenery = b.build(solid, glow);
  const casters = scenery.children.filter((mesh) => mesh.castShadow);
  group.add(scenery);
  const film = new THREE.Mesh(new THREE.PlaneGeometry(w, h), filmMaterial());
  film.position.set(cinema.x, floor + y, cinema.z + z);
  group.add(film);

  // Feixe do projetor, do foco até às bordas do ecrã.
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, h * 0.62, back - z - 0.6, 20, 1, true),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uPower: { value: 0 }, uTime: film.material.uniforms.uTime },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        varying vec2 vUv; uniform float uPower, uTime;
        void main() {
          float rays = 0.75 + 0.25 * sin(vUv.x * 40.0 + sin(uTime * 3.0) * 2.0);
          gl_FragColor = vec4(vec3(1.0, 0.92, 0.76) * uPower * rays * 0.075 * smoothstep(0.0, 0.9, vUv.y), 1.0);
        }`,
    }),
  );
  const [from, to] = [new THREE.Vector3(0, 1.36, back - 0.55), new THREE.Vector3(0, y, z + 0.05)];
  beam.position.copy(from).add(to).multiplyScalar(0.5).add(new THREE.Vector3(cinema.x, floor, cinema.z));
  beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), from.clone().sub(to).normalize());
  group.add(beam);

  const state = { seats, playing: false };
  let reach = 90;
  function update(time, night, daylight, position) {
    const away = Math.hypot(position.x - cinema.x, position.z - cinema.z);
    group.visible = away < reach;
    for (const mesh of casters) mesh.castShadow = away < 34;
    const power = THREE.MathUtils.smoothstep(night, 0.35, 0.75);
    state.playing = power > 0.5;
    if (!group.visible) return;
    film.material.uniforms.uTime.value = time;
    film.material.uniforms.uPower.value = power;
    film.material.uniforms.uLight.value = daylight;
    beam.visible = power > 0.01;
    beam.material.uniforms.uPower.value = power;
    glow.color.setScalar(0.62 + night * 0.6);
  }
  return { group, state, update, setReach: (metres) => (reach = metres) };
}
