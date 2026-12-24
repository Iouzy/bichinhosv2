import * as THREE from 'three';
import { BIOMES } from './layout.js';
import { smoothstep } from './noise.js';

const BOX = 34;

const vertexShader = /* glsl */ `
  attribute vec4 seed;
  uniform vec3 uCenter;
  uniform float uTime, uSize, uFall, uDrift, uAmount;
  varying float vBlink;
  varying float vShade;
  void main() {
    vec3 p = seed.xyz * vec3(${BOX.toFixed(1)}, 9.0, ${BOX.toFixed(1)});
    p.y -= uTime * uFall * (0.7 + seed.w * 0.6);
    p.x += sin(uTime * (0.4 + seed.w) + seed.x * 40.0) * uDrift + uTime * uFall * 0.6;
    p.z += cos(uTime * (0.3 + seed.w) + seed.z * 40.0) * uDrift;
    vec3 low = uCenter - vec3(${(BOX / 2).toFixed(1)}, 0.6, ${(BOX / 2).toFixed(1)});
    p = low + mod(p - low, vec3(${BOX.toFixed(1)}, 9.0, ${BOX.toFixed(1)}));
    vBlink = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * (1.0 + seed.w * 1.6) + seed.y * 50.0), 2.0);
    vShade = seed.w;
    vec4 view = viewMatrix * vec4(p, 1.0);
    float edge = smoothstep(${(BOX / 2).toFixed(1)}, ${(BOX * 0.36).toFixed(1)}, distance(p.xz, uCenter.xz));
    gl_Position = projectionMatrix * view;
    gl_PointSize = step(seed.w, uAmount) * edge * uSize * projectionMatrix[1][1] * 420.0 / max(-view.z, 0.5);
  }`;

function particles(rng, count, uniforms, fragmentShader, blending) {
  const seeds = new Float32Array(count * 4).map(() => rng());
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute('seed', new THREE.BufferAttribute(seeds, 4));
  const points = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending, uniforms, vertexShader, fragmentShader }),
  );
  points.frustumCulled = false;
  return points;
}

/** Pirilampos de noite, pólen de dia, pétalas nas cerejeiras, folhas no outono e fumo nas chaminés. */
export function createAmbience(rng, smokeSpots) {
  const group = new THREE.Group();
  group.name = 'ambiente';
  const center = { value: new THREE.Vector3() };
  const time = { value: 0 };

  const motes = particles(
    rng,
    170,
    { uCenter: center, uTime: time, uSize: { value: 0.1 }, uFall: { value: 0 }, uDrift: { value: 1.3 }, uAmount: { value: 1 }, uColor: { value: new THREE.Color() }, uGlow: { value: 0 } },
    /* glsl */ `
      varying float vBlink; varying float vShade; uniform vec3 uColor; uniform float uGlow;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = exp(-d * d * 5.0) * smoothstep(1.0, 0.7, d) * vBlink * uGlow;
        gl_FragColor = vec4(uColor * a, a);
        #include <colorspace_fragment>
      }`,
    THREE.AdditiveBlending,
  );
  const falling = particles(
    rng,
    260,
    { uCenter: center, uTime: time, uSize: { value: 0.15 }, uFall: { value: 0.75 }, uDrift: { value: 0.8 }, uAmount: { value: 0 }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uLight: { value: 1 } },
    /* glsl */ `
      varying float vBlink; varying float vShade; uniform vec3 uA, uB; uniform float uLight;
      void main() {
        vec2 p = gl_PointCoord - 0.5;
        float turn = vShade * 30.0 + vBlink * 3.0;
        p = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * p;
        if (length(p * vec2(1.0, 1.9)) > 0.46) discard;
        gl_FragColor = vec4(mix(uA, uB, fract(vShade * 9.0)) * uLight, 1.0);
        #include <colorspace_fragment>
      }`,
    THREE.NormalBlending,
  );
  const snow = particles(
    rng,
    700,
    { uCenter: center, uTime: time, uSize: { value: 0.085 }, uFall: { value: 1.1 }, uDrift: { value: 0.5 }, uAmount: { value: 0 }, uLight: { value: 1 } },
    /* glsl */ `
      varying float vBlink; varying float vShade; uniform float uLight;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        gl_FragColor = vec4(vec3(1.0) * uLight, smoothstep(1.0, 0.4, d) * 0.9);
        #include <colorspace_fragment>
      }`,
    THREE.NormalBlending,
  );
  group.add(motes, falling, snow);

  const puffs = smokeSpots.flatMap((spot) =>
    Array.from({ length: 7 }, (_, i) => {
      const sprite = new THREE.Mesh(
        new THREE.SphereGeometry(0.3, 12, 8),
        new THREE.MeshLambertMaterial({ color: '#fffaf2', transparent: true, depthWrite: false }),
      );
      sprite.userData = { spot, phase: i / 7 };
      group.add(sprite);
      return sprite;
    }),
  );

  const pollen = new THREE.Color('#fff2b8');
  const firefly = new THREE.Color('#d8ff6a');
  const near = (biome, p) => smoothstep(biome.r + 6, biome.r - 8, Math.hypot(p.x - biome.x, p.z - biome.z));

  function update(dt, now, night, position, snowfall) {
    snow.visible = snowfall > 0.01;
    snow.material.uniforms.uAmount.value = snowfall;
    snow.material.uniforms.uLight.value = 1 - night * 0.45;
    time.value = now;
    center.value.copy(position);
    const glow = motes.material.uniforms;
    glow.uColor.value.copy(pollen).lerp(firefly, night);
    glow.uGlow.value = 0.35 + night * 1.1;
    glow.uSize.value = 0.07 + night * 0.16;
    glow.uAmount.value = 0.4 + night * 0.6;

    const fall = falling.material.uniforms;
    const petals = near(BIOMES.cerejeiras, position);
    const autumn = near(BIOMES.outono, position);
    fall.uAmount.value = Math.max(petals, autumn * 0.6);
    fall.uA.value.set(petals > autumn ? '#ffb5d0' : '#f0862e');
    fall.uB.value.set(petals > autumn ? '#fff0f6' : '#d8452f');
    fall.uLight.value = 1 - night * 0.65;
    falling.visible = fall.uAmount.value > 0.01;

    for (const puff of puffs) {
      const { spot, phase } = puff.userData;
      const t = (now * 0.13 + phase) % 1;
      puff.position.set(spot[0] + t * t * 2.2 + Math.sin(now + phase * 9) * 0.12, spot[1] + t * 4, spot[2] + t * 0.6);
      puff.scale.setScalar(0.5 + t * 2.2);
      puff.material.opacity = Math.min(1, t * 6) * (1 - t) * 0.6;
    }
  }
  return { group, update };
}
