import * as THREE from 'three';
import { FRESH_LEVEL, SEA_LEVEL } from './layout.js';

const vertexShader = /* glsl */ `
  attribute vec2 flow;
  varying vec3 vWorld;
  varying vec2 vFlow;
  uniform float uTime, uSwell;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    world.y += (sin(world.x * 0.16 + uTime * 0.9) + sin(world.z * 0.21 - uTime * 0.7)) * uSwell;
    vWorld = world.xyz;
    vFlow = flow;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

const fragmentShader = /* glsl */ `
  varying vec3 vWorld;
  varying vec2 vFlow;
  uniform sampler2D uHeights;
  uniform vec3 uArea; // centro e lado do relevo
  uniform vec3 uShallow, uDeep, uTop, uHorizon, uSunColor, uLight, uFogColor;
  uniform float uTime, uNight, uBrightness, uDeepAt, uFogNear, uFogFar;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float ripples(vec2 p) {
    return noise(p * 0.9 + vec2(uTime * 0.35, uTime * 0.2)) * 0.6 + noise(p * 2.3 - vec2(uTime * 0.5, -uTime * 0.3)) * 0.4;
  }
  void main() {
    vec2 uv = (vWorld.xz - uArea.xy) / uArea.z + 0.5;
    vec2 border = smoothstep(0.0, 0.03, uv) * smoothstep(1.0, 0.97, uv);
    float ground = mix(-7.0, texture2D(uHeights, uv).r, border.x * border.y);
    float depth = max(vWorld.y - ground, 0.0);

    vec2 p = vWorld.xz - vFlow * uTime * 1.6;
    float e = 0.18;
    float n = ripples(p);
    // Ao longe as ondas são mais pequenas do que um pixel: alisa-se para não fazer grão.
    float calm = 0.55 * exp(-distance(cameraPosition, vWorld) * 0.012);
    vec3 normal = normalize(vec3((n - ripples(p + vec2(e, 0))) * calm, e * 2.2, (n - ripples(p + vec2(0, e))) * calm));
    vec3 view = normalize(cameraPosition - vWorld);
    float fresnel = 0.06 + 0.7 * pow(1.0 - max(dot(normal, view), 0.0), 4.0);

    vec3 color = mix(uShallow, uDeep, smoothstep(0.1, uDeepAt, depth)) * uBrightness;
    color += (n - 0.5) * 0.09 * uBrightness;
    vec3 reflected = reflect(-view, normal);
    color = mix(color, mix(uHorizon, uTop, clamp(reflected.y * 1.3, 0.0, 1.0)), fresnel);
    float glint = pow(max(dot(reflected, uLight), 0.0), 260.0);
    color += uSunColor * glint * 1.6;

    // Espuma junto à margem: uma linha fixa e ondas que chegam à praia.
    float shore = exp(-depth * 1.9);
    float wave = sin(depth * 6.5 + uTime * 1.5 + noise(vWorld.xz * 0.35) * 5.0);
    float foam = smoothstep(0.55, 0.95, wave * 0.5 + 0.5) * shore * 0.75;
    foam = max(foam, smoothstep(0.17, 0.06, depth + (noise(vWorld.xz * 2.5 + uTime * 0.3) - 0.5) * 0.12));
    foam = max(foam, smoothstep(0.74, 0.86, noise(p * vec2(1.7))) * min(length(vFlow), 1.0) * 0.5);
    color = mix(color, vec3(0.97, 1.0, 1.0) * uBrightness, foam);

    // De noite a rebentação brilha, com pontinhos de luz que acendem e apagam.
    vec2 grain = floor(vWorld.xz * 5.0);
    float round = smoothstep(0.24, 0.04, length(fract(vWorld.xz * 5.0) - 0.3 - 0.4 * vec2(hash(grain + 7.0), hash(grain + 11.0))));
    float spark = step(0.9, hash(grain)) * round * (0.5 + 0.5 * sin(uTime * 2.6 + hash(grain + 3.0) * 40.0));
    color += vec3(0.05, 0.75, 0.85) * uNight * (foam * 0.75 + spark * exp(-depth * 0.55) * 1.5);

    float alpha = max(mix(0.5, 0.94, smoothstep(0.0, uDeepAt * 0.5, depth)), max(foam, fresnel));
    float fog = smoothstep(uFogNear, uFogFar, distance(cameraPosition, vWorld));
    gl_FragColor = vec4(mix(color, uFogColor, fog), mix(alpha, 1.0, fog));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export function createWater(terrain, light) {
  const shared = {
    uHeights: { value: terrain.heightTexture },
    uArea: { value: new THREE.Vector3(terrain.cx, terrain.cz, terrain.size) },
    uTop: { value: light.top },
    uHorizon: { value: light.horizon },
    uSunColor: { value: light.sun },
    uLight: { value: light.lightDirection },
    uFogColor: { value: light.horizon },
    uTime: { value: 0 },
    uBrightness: { value: 1 },
    uNight: { value: 0 },
    uFogNear: { value: 60 },
    uFogFar: { value: 260 },
  };
  const makeMaterial = (shallow, deep, swell, deepAt) =>
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader,
      fragmentShader,
      uniforms: {
        ...shared,
        uShallow: { value: new THREE.Color(shallow) },
        uDeep: { value: new THREE.Color(deep) },
        uSwell: { value: swell },
        uDeepAt: { value: deepAt },
      },
    });

  const seaGeometry = new THREE.PlaneGeometry(900, 900, 60, 60).rotateX(-Math.PI / 2);
  seaGeometry.setAttribute('flow', new THREE.BufferAttribute(new Float32Array(seaGeometry.attributes.position.count * 2), 2));
  const sea = new THREE.Mesh(seaGeometry, makeMaterial('#5fd6cf', '#1f7fb8', 0.05, 5));
  sea.position.y = SEA_LEVEL;
  sea.name = 'mar';

  const fresh = new THREE.Mesh(createFreshGeometry(terrain), makeMaterial('#7ddcc4', '#2b8f9c', 0, 1.1));
  fresh.position.y = FRESH_LEVEL;
  fresh.name = 'rio';
  /** O mar muda-se para a ilha onde se está. */
  function setGround(relief) {
    shared.uHeights.value = relief.heightTexture;
    shared.uArea.value.set(relief.cx, relief.cz, relief.size);
    sea.position.set(relief.cx, SEA_LEVEL, relief.cz);
  }
  return { sea, fresh, uniforms: shared, setGround };
}

/** Uma só malha para o rio e a lagoa, para a transparência não se somar onde se tocam. */
function createFreshGeometry(terrain) {
  const positions = [];
  const flows = [];
  const flowAt = (x, z) => {
    let best = Infinity;
    let flow = [0, 0];
    for (let i = 1; i < terrain.river.length; i++) {
      const [ax, az] = terrain.river[i - 1];
      const [bx, bz] = terrain.river[i];
      const d = Math.hypot((ax + bx) / 2 - x, (az + bz) / 2 - z);
      if (d < best) {
        best = d;
        const length = Math.hypot(bx - ax, bz - az);
        flow = [(bx - ax) / length, (bz - az) / length];
      }
    }
    // A água abranda até parar no meio da lagoa.
    const calm = Math.min(1, Math.max(0, (Math.hypot(x + 30, z - 44) - 6) / 14));
    return [flow[0] * calm, flow[1] * calm];
  };
  for (let x = -64; x < 64; x++) {
    for (let z = -64; z < 72; z++) {
      if (terrain.riverDistance(x + 0.5, z + 0.5) > 5) continue;
      const corners = [[x, z], [x, z + 1], [x + 1, z], [x + 1, z], [x, z + 1], [x + 1, z + 1]];
      if (corners.every(([cx, cz]) => terrain.groundHeightAt(cx, cz) > FRESH_LEVEL)) continue;
      for (const [cx, cz] of corners) {
        positions.push(cx, 0, cz);
        flows.push(...flowAt(cx, cz));
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('flow', new THREE.Float32BufferAttribute(flows, 2));
  return geometry;
}
