import * as THREE from 'three';
import { createRng, smoothstep } from './noise.js';

const BLOCK = 4; // horas de jogo
const RAIN_CHANCE = 0.36;
const FIRST = 12; // o primeiro dia é sempre de sol
const BOX = 26;
const TALL = 14;
const DROPS = 1100;

// Só chove em blocos ímpares, para haver sempre uma aberta a seguir.
const rainsIn = (block) => block >= FIRST && block % 2 === 1 && createRng(block * 7919 + 13)() < RAIN_CHANCE;

/** Tempo a uma dada hora. Depende só do dia e da hora, por isso é igual para toda a gente. */
export function weatherAt(day, hour) {
  const now = (day * 24 + hour) / BLOCK;
  const block = Math.floor(now);
  const t = now - block;
  const rain = rainsIn(block) ? smoothstep(0, 0.12, t) * smoothstep(1, 0.86, t) : 0;
  const sunny = smoothstep(6.5, 8, hour) * smoothstep(19, 17.5, hour);
  const after = rainsIn(block - 1) && !rainsIn(block) ? smoothstep(0, 0.06, t) * smoothstep(0.55, 0.35, t) : 0;
  return { rain, rainbow: after * sunny };
}

/** Chuva de estrelas: uma noite em cada cinco, das nove às quatro. A noite conta pelo dia em que começa. */
export function starfall(day, hour) {
  const night = hour < 12 ? day - 1 : day;
  if (night % 5 !== 2) return 0;
  const t = hour < 12 ? hour + 24 : hour;
  return smoothstep(20.5, 21.2, t) * smoothstep(28, 27.4, t);
}

/** Riscos de chuva numa caixa que acompanha quem joga. */
export function createRain(rng) {
  const seeds = new Float32Array(DROPS * 2 * 4);
  for (let i = 0; i < DROPS; i++) {
    const seed = [rng(), rng(), rng()];
    seeds.set([...seed, 0, ...seed, 1], i * 8);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DROPS * 2 * 3), 3));
  geometry.setAttribute('seed', new THREE.BufferAttribute(seeds, 4));
  const uniforms = { uTime: { value: 0 }, uCenter: { value: new THREE.Vector3() }, uRain: { value: 0 }, uLight: { value: 1 } };
  const mesh = new THREE.LineSegments(
    geometry,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader: /* glsl */ `
        attribute vec4 seed;
        uniform float uTime, uRain;
        uniform vec3 uCenter;
        varying float vAlpha;
        void main() {
          vec3 size = vec3(${BOX.toFixed(1)}, ${TALL.toFixed(1)}, ${BOX.toFixed(1)});
          vec3 p = seed.xyz * size;
          p.y -= uTime * (15.0 + seed.x * 4.0);
          vec3 low = uCenter - vec3(size.x * 0.5, 1.0, size.z * 0.5);
          p = low + mod(p - low, size);
          p += seed.w * vec3(0.05, 0.55, 0.02);
          vAlpha = step(seed.z, uRain) * (0.18 + seed.w * 0.32);
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: 'varying float vAlpha; uniform float uLight; void main() { gl_FragColor = vec4(vec3(0.86, 0.94, 1.0) * uLight, vAlpha); }',
    }),
  );
  mesh.name = 'chuva';
  mesh.frustumCulled = false;
  return {
    mesh,
    update(time, rain, night, position) {
      mesh.visible = rain > 0.01;
      uniforms.uTime.value = time;
      uniforms.uRain.value = rain;
      uniforms.uLight.value = 1 - night * 0.5;
      uniforms.uCenter.value.copy(position);
    },
  };
}
