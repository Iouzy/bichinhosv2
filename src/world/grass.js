import * as THREE from 'three';
import { fadeWithIsland, makeSoft, wind } from './materials.js';

const TILE = 64;

/** Relva só à volta de quem joga: os mesmos tufos dão a volta e reaparecem à frente. */
export function createGrass(terrain, rng, count = 42000) {
  const blades = [];
  const tips = [];
  for (let b = 0; b < 5; b++) {
    const angle = (b / 5) * Math.PI * 2 + rng();
    const reach = 0.05 + rng() * 0.12;
    const x = Math.cos(angle) * reach;
    const z = Math.sin(angle) * reach;
    const wx = -Math.sin(angle) * 0.032;
    const wz = Math.cos(angle) * 0.032;
    const h = 0.7 + rng() * 0.45;
    blades.push(x - wx, 0, z - wz, x + wx, 0, z + wz, x * 2.3, h, z * 2.3);
    tips.push(0, 0, 1);
  }
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.instanceCount = count;
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(blades, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(tips.flatMap(() => [0, 1, 0]), 3));
  geometry.setAttribute('tip', new THREE.Float32BufferAttribute(tips, 1));
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) seeds.set([rng() * TILE, rng() * TILE, rng() * Math.PI * 2, rng()], i * 4);
  geometry.setAttribute('seed', new THREE.InstancedBufferAttribute(seeds, 4));

  const uniforms = {
    ...wind,
    uTrail: { value: new THREE.Vector4() },
    uTrailOn: { value: 0 },
    uCenter: { value: new THREE.Vector3() },
    uArea: { value: new THREE.Vector3(terrain.cx, terrain.cz, terrain.size) },
    uHeights: { value: terrain.heightTexture },
    uTint: { value: terrain.tintTexture },
  };
  const material = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    makeSoft(shader);
    fadeWithIsland(shader);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec4 seed;
        attribute float tip;
        uniform sampler2D uHeights, uTint;
        uniform vec3 uCenter, uArea;
        uniform float uTime, uWind, uTrailOn, uSnow;
        uniform vec4 uTrail;
        varying vec3 vBlade;`,
      )
      .replace(
        '#include <begin_vertex>',
        `vec2 spot = uCenter.xz + mod(seed.xy - uCenter.xz, ${TILE.toFixed(1)}) - ${(TILE / 2).toFixed(1)};
        // Os vértices do terreno ficam no centro dos pontos da textura.
        vec2 uv0 = (spot - uArea.xy + uArea.z * 0.5 + 0.5) / (uArea.z + 1.0);
        vec4 ground = texture2D(uTint, uv0);
        float size = smoothstep(${(TILE / 2).toFixed(1)}, ${(TILE * 0.36).toFixed(1)}, distance(spot, uCenter.xz));
        size *= step(seed.w * 0.85 + 0.12, ground.a) * (0.21 + 0.24 * fract(seed.w * 7.3)) * (1.0 - uSnow * 0.4);
        // Erva rasteira ao longo do fio-guia.
        vec2 along = uTrail.zw - uTrail.xy;
        float t = clamp(dot(spot - uTrail.xy, along) / max(dot(along, along), 0.01), 0.0, 1.0);
        size *= mix(1.0, 0.3 + 0.7 * smoothstep(0.6, 1.7, distance(spot, uTrail.xy + along * t)), uTrailOn);
        float c = cos(seed.z), s = sin(seed.z);
        vec3 transformed = vec3(position.x * c - position.z * s, position.y * size, position.x * s + position.z * c);
        transformed.xz *= step(0.01, size);
        float gust = sin(uTime * 1.6 + spot.x * 0.22 + spot.y * 0.13) + 0.4 * sin(uTime * 4.2 + spot.x * 1.1 + seed.z);
        transformed.xz += vec2(0.13, 0.06) * gust * tip * uWind;
        // As ervas afastam-se dos pés de quem passa.
        vec2 away = spot - uCenter.xz;
        float push = smoothstep(0.9, 0.2, length(away)) * tip;
        transformed.xz += normalize(away + 0.001) * push * 0.3;
        transformed.y *= 1.0 - push * 0.6;
        transformed += vec3(spot.x, texture2D(uHeights, uv0).r - 0.02, spot.y);
        vBlade = ground.rgb * mix(0.82, 1.42 + seed.w * 0.25, tip);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBlade;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb = mix(vBlade, vec3(1.7, 1.02, 0.4) * vBlade.g, uAutumn * 0.6);');
  };
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'relva';
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  return {
    mesh,
    setDensity: (share) => (geometry.instanceCount = Math.round(count * share)),
    setTrail(from, to) {
      uniforms.uTrailOn.value = to ? 1 : 0;
      if (to) uniforms.uTrail.value.set(from.x, from.z, to.x, to.z);
    },
    /** Passa a nascer no chão da ilha onde se está. */
    setGround(relief) {
      uniforms.uArea.value.set(relief.cx, relief.cz, relief.size);
      uniforms.uHeights.value = relief.heightTexture;
      uniforms.uTint.value = relief.tintTexture;
    },
    update: (position) => uniforms.uCenter.value.copy(position),
  };
}
