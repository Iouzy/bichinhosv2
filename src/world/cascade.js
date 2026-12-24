import * as THREE from 'three';
import { FRESH_LEVEL, PLACES } from './layout.js';
import { Builder } from './builder.js';
import { rockGeometry } from './flora.js';
import { solidMaterial } from './materials.js';

/** Fita de água que desce a encosta até ao poço onde nasce o rio. */
export function createCascade(terrain, rng, colliders) {
  const { cascata, gruta, montanha } = PLACES;
  const length = Math.hypot(montanha.x - cascata.x, montanha.z - cascata.z);
  const dir = [(montanha.x - cascata.x) / length, (montanha.z - cascata.z) / length];
  const side = [-dir[1], dir[0]];
  const steps = 40;
  const at = (t) => {
    const reach = 2.6 + t * 11.5;
    const x = cascata.x + dir[0] * reach;
    const z = cascata.z + dir[1] * reach;
    return [x, Math.max(terrain.groundHeightAt(x, z) + 0.3, FRESH_LEVEL), z];
  };
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i <= steps; i++) {
    const [x, , z] = at(i / steps);
    const half = 1.75 - (i / steps) * 0.7;
    for (let j = 0; j <= 4; j++) {
      const s = (j / 4 - 0.5) * 2 * half;
      const [px, pz] = [x + side[0] * s, z + side[1] * s];
      positions.push(px, Math.max(terrain.groundHeightAt(px, pz) + 0.22 + 0.16 * (1 - (s / half) ** 2), FRESH_LEVEL + 0.02), pz);
      uvs.push(j / 4, i / steps);
      if (i < steps && j < 4) {
        const n = i * 5 + j;
        indices.push(n, n + 1, n + 5, n + 1, n + 6, n + 5);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);

  const uniforms = { uTime: { value: 0 }, uLight: { value: 1 } };
  const material = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    uniforms,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uTime, uLight;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      void main() {
        float n = noise(vec2(vUv.x * 9.0, vUv.y * 7.0 + uTime * 2.6)) * 0.6 + noise(vec2(vUv.x * 21.0, vUv.y * 13.0 + uTime * 4.2)) * 0.4;
        float foam = smoothstep(0.42, 0.72, n) + smoothstep(0.12, 0.0, vUv.y) * 0.7;
        vec3 color = mix(vec3(0.24, 0.66, 0.74), vec3(0.95, 1.0, 1.0), clamp(foam, 0.0, 1.0)) * uLight;
        float edge = abs(vUv.x - 0.5) * 2.0 + (n - 0.5) * 0.4;
        gl_FragColor = vec4(color, 0.92 * smoothstep(1.0, 0.75, edge));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const group = new THREE.Group();
  group.name = 'cascata';
  group.add(new THREE.Mesh(geometry, material));

  // Pedras a ladear a queda.
  const b = new Builder();
  for (let i = 0; i < 44; i++) {
    const t = rng() ** 1.2;
    const [x, , z] = at(t);
    const s = (i % 2 ? 1 : -1) * (1.9 - t * 0.6 + rng() ** 2 * 1.8);
    const [px, pz] = [x + side[0] * s, z + side[1] * s];
    const r = 0.35 + rng() * 0.75;
    const stone = rockGeometry(rng, '#ffffff', '#ffffff');
    const [ry, rz] = [rng() * 6, rng() - 0.5];
    // Nenhuma pedra tapa a entrada da gruta.
    if (Math.hypot(px - gruta.x - Math.sin(gruta.yaw), pz - gruta.z - Math.cos(gruta.yaw)) < 2.3 + r) continue;
    b.add(stone, '#6d6a76', {
      x: px, y: terrain.groundHeightAt(px, pz) - r * 0.15, z: pz, s: [r * 1.2, r, r * 1.1], ry, rz, top: '#aaa5a8',
    });
    colliders.push({ x: px, z: pz, r: r * 0.9 });
  }
  group.add(b.build(solidMaterial()));
  return {
    group,
    update(time, light) {
      uniforms.uTime.value = time;
      uniforms.uLight.value = 1 - light.night * 0.65;
    },
  };
}
