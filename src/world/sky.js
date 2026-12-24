import * as THREE from 'three';

/** Cúpula do céu: gradiente, sol, lua, estrelas e nuvens que andam. */
export function createSky(light) {
  const uniforms = {
    uTop: { value: light.top },
    uHorizon: { value: light.horizon },
    uSunColor: { value: light.sun },
    uSun: { value: light.sunDirection },
    uMoon: { value: light.moonDirection },
    uNight: { value: 0 },
    uTime: { value: 0 },
    uCloudiness: { value: 0.35 },
    uRainbow: { value: 0 },
    uShower: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vDir;
      uniform vec3 uTop, uHorizon, uSunColor, uSun, uMoon;
      uniform float uNight, uTime, uCloudiness, uRainbow, uShower;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float hash3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      float fbm(vec2 p) {
        float s = 0.0, a = 0.5;
        for (int i = 0; i < 5; i++) { s += noise(p) * a; p = p * 2.04 + 13.7; a *= 0.5; }
        return s;
      }
      void main() {
        vec3 dir = normalize(vDir);
        float up = max(dir.y, 0.0);
        vec3 color = mix(uHorizon, uTop, pow(smoothstep(0.0, 0.75, up), 0.62));

        float toSun = max(dot(dir, uSun), 0.0);
        float day = 1.0 - uNight;
        color += uSunColor * (pow(toSun, 9.0) * 0.22 + pow(toSun, 90.0) * 0.4) * day;
        color = mix(color, vec3(1.0, 0.97, 0.88) * 1.7, smoothstep(0.9988, 0.9993, toSun));

        float moon = distance(dir, uMoon);
        float crescent = smoothstep(0.052, 0.049, moon) * smoothstep(0.040, 0.046, distance(dir, normalize(uMoon + vec3(0.022, 0.016, 0.0))));
        color += vec3(0.45, 0.55, 0.9) * exp(-moon * 9.0) * 0.4 * uNight;
        color = mix(color, vec3(1.25, 1.2, 1.05), crescent * uNight);

        vec3 cell = floor(dir * 95.0);
        float star = step(0.9965, hash3(cell)) * smoothstep(0.42, 0.0, length(fract(dir * 95.0) - 0.5));
        float twinkle = 0.65 + 0.35 * sin(uTime * 2.0 + hash3(cell + 3.0) * 40.0);
        color += star * twinkle * uNight * smoothstep(0.02, 0.25, dir.y) * 1.6;

        if (uShower > 0.0) {
          // Estrelas cadentes: cada uma tem o seu ritmo, e nasce sempre noutro sítio.
          vec2 here = vec2(atan(dir.x, dir.z), dir.y * 1.3);
          for (int i = 0; i < 14; i++) {
            float n = float(i);
            float clock = uTime * (0.21 + n * 0.013) + n * 0.37;
            float turn = floor(clock), t = fract(clock) * 2.4;
            if (t > 1.0) continue;
            vec2 from = vec2(hash(vec2(turn, n)) * 6.28 - 3.14, 0.45 + 0.6 * hash(vec2(n, turn + 5.0)));
            vec2 way = normalize(vec2(0.8, -0.45 - 0.3 * hash(vec2(n, 2.0))));
            vec2 rel = here - from - way * t * 0.75;
            float back = clamp(-dot(rel, way), 0.0, 0.26);
            float d = length(rel + way * back);
            color += vec3(1.0, 0.95, 0.8) * smoothstep(0.0042 * (1.0 - back * 3.4), 0.0, d) * (1.0 - back * 3.7) * sin(t * 3.14) * uShower * 2.2;
          }
        }

        if (dir.y > 0.015) {
          vec2 p = dir.xz / (dir.y + 0.16) * 1.35 + uTime * vec2(0.006, 0.002);
          float body = fbm(p);
          float shape = smoothstep(0.62 - uCloudiness * 0.36, 0.86 - uCloudiness * 0.3, body);
          float lit = clamp((body - fbm(p + uSun.xz * 0.14)) * 3.2 + 0.62, 0.0, 1.0);
          vec3 shade = mix(uTop, uHorizon, 0.62) * mix(0.92, 0.7, uNight);
          vec3 bright = mix(mix(uHorizon, vec3(1.0), 0.72) * mix(vec3(1.0), uSunColor, 0.35), uHorizon * 1.15, uNight);
          color = mix(color, mix(shade, bright, lit), shape * smoothstep(0.015, 0.2, dir.y) * 0.92);
        }
        if (uRainbow > 0.0) {
          // Arco do lado contrário ao sol, com o centro abaixo do horizonte.
          vec3 center = normalize(vec3(-uSun.x, -0.22, -uSun.z) + vec3(0.0001, 0.0, 0.0));
          float band = (acos(clamp(dot(dir, center), -1.0, 1.0)) - 0.62) / 0.075;
          vec3 hue = clamp(abs(fract((1.0 - band) * 0.78 + vec3(0.0, 0.6667, 0.3333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
          float inside = smoothstep(0.0, 0.25, band) * smoothstep(1.0, 0.75, band);
          color = mix(color, color * 0.72 + hue * 0.5, inside * uRainbow * 0.6 * smoothstep(0.0, 0.12, dir.y));
        }
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), material);
  mesh.name = 'ceu';
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return { mesh, uniforms };
}
