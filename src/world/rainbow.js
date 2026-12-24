import * as THREE from 'three';
import { Builder } from './builder.js';
import { yarnBall } from './buildings.js';
import { PLACES } from './layout.js';
import { solidMaterial } from './materials.js';

/** As cores do arco-íris, pela ordem em que se encontram. */
export const HUES = [
  { name: 'vermelho', tones: ['#ef4a52', '#ff8b8b', '#c8313f'] },
  { name: 'laranja', tones: ['#ff8f3a', '#ffbd80', '#de6d1c'] },
  { name: 'amarelo', tones: ['#ffd23f', '#fff0a3', '#e6ac1d'] },
  { name: 'verde', tones: ['#5fc265', '#aee6a4', '#3d9a4b'] },
  { name: 'azul', tones: ['#48b4ee', '#a9e0ff', '#2a8bc7'] },
  { name: 'anil', tones: ['#5468d4', '#9dabf5', '#3a49ab'] },
  { name: 'violeta', tones: ['#a566d8', '#d9b3f5', '#7d42b0'] },
];
const PLAIN = new THREE.Color('#efe3d0');
const ENDS = [[-23, 11], [15, -19], [-34, 26], [30, 24], [4, 50], [-20, -14], [48, 32], [-12, 46], [26, 60]];
const LINE = { x: PLACES.praca.x + 6.2, z: PLACES.praca.z - 3.2, yaw: -1.1, half: 2.5, high: 2.75 };

/** A ponta do arco-íris, com o cesto que lá está, e o fio de bandeirinhas da praça que ganha uma cor por cada um. */
export function createRainbow(heightAt, resolve, colliders) {
  const group = new THREE.Group();
  group.name = 'arcoiris';
  const solid = solidMaterial({ snowy: false });
  const spots = ENDS.map(([x, z]) => resolve({ x, z }, 2));

  const light = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1, 10, 72),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { uShow: { value: 0 }, uTime: { value: 0 } },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          // Meia volta inteira: assenta aqui e vai cair ao longe, já desfeito.
          float a = uv.y * 3.1416;
          float r = 46.0 - (uv.x - 0.5) * (3.4 + 3.0 * sin(a));
          vec3 p = vec3(46.0 - cos(a) * r, sin(a) * r, 0.0);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        uniform float uShow, uTime;
        void main() {
          vec3 hue = clamp(abs(fract(vUv.x * 0.78 + vec3(0.0, 0.6667, 0.3333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
          float side = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
          float rise = mix(1.0, 0.6, smoothstep(0.0, 0.25, vUv.y)) * smoothstep(1.0, 0.7, vUv.y);
          float shine = 0.9 + 0.1 * sin(uTime * 1.6 - vUv.y * 70.0);
          gl_FragColor = vec4(mix(hue, vec3(1.0), 0.25), side * rise * shine * uShow * 0.62);
        }`,
    }),
  );
  light.frustumCulled = false;
  light.renderOrder = 2;

  const basket = new THREE.Group();
  {
    const b = new Builder();
    b.lathe([[0.02, 0.03], [0.36, 0.03], [0.5, 0.42], [0.45, 0.42], [0.34, 0.12], [0.02, 0.12]], '#b57d45', { top: '#d9a566', sides: 22 });
    b.add(new THREE.TorusGeometry(0.48, 0.045, 8, 26).rotateX(Math.PI / 2), '#8f5d30', { y: 0.42 });
    b.add(new THREE.TorusGeometry(0.48, 0.035, 8, 22, Math.PI), '#8f5d30', { y: 0.42 });
    basket.add(b.build(solid));
    basket.scale.setScalar(1.3);
  }
  const wools = HUES.map(({ tones }) => {
    const b = new Builder();
    yarnBall(b, 0, 0.44, 0, 0.32, tones, 12);
    const wool = b.build(solid);
    wool.visible = false;
    basket.add(wool);
    return wool;
  });
  group.add(light, basket);

  const post = new Builder().at(LINE.x, 0, LINE.z, LINE.yaw);
  const cos = Math.cos(LINE.yaw);
  const sin = Math.sin(LINE.yaw);
  const along = (t) => ({ x: LINE.x + cos * t, z: LINE.z - sin * t });
  const floor = heightAt(LINE.x, LINE.z);
  const sag = (t) => floor + LINE.high - 0.55 * (1 - (t / LINE.half) ** 2);
  for (const side of [-1, 1]) {
    const at = along(side * LINE.half);
    const y = heightAt(at.x, at.z);
    post.cylinder(0.06, 0.085, floor + LINE.high + 0.2 - y, '#a8764a', { x: side * LINE.half, y: (floor + LINE.high + 0.2 + y) / 2, sides: 9 });
    post.ball(0.13, '#f4b53d', { x: side * LINE.half, y: floor + LINE.high + 0.26, sides: 12 });
    colliders.push({ x: at.x, z: at.z, r: 0.15 });
  }
  post.tube(Array.from({ length: 9 }, (_, i) => {
    const t = (i / 4 - 1) * LINE.half;
    return [t, sag(t), 0];
  }), 0.02, '#fff3e0');
  group.add(post.build(solid));

  const shape = new THREE.Shape().moveTo(-0.26, 0).lineTo(0.26, 0).lineTo(0.26, -0.4).lineTo(0, -0.64).lineTo(-0.26, -0.4);
  const cloth = new THREE.ShapeGeometry(shape);
  const flags = HUES.map(({ tones }, i) => {
    const mesh = new THREE.Mesh(cloth, new THREE.MeshLambertMaterial({ color: PLAIN, side: THREE.DoubleSide }));
    const t = (i / 3 - 1) * (LINE.half - 0.45);
    const at = along(t);
    mesh.position.set(at.x, sag(t), at.z);
    mesh.rotation.order = 'YXZ';
    mesh.castShadow = true;
    group.add(mesh);
    return { mesh, hue: new THREE.Color(tones[0]), on: 0, want: 0 };
  });

  const end = { x: 0, z: 0, r: 1.8, here: false, taken: false };
  let time = 0;
  let glow = 0;
  return {
    group,
    end,
    line: { x: LINE.x, z: LINE.z },
    /** Quantas bandeirinhas já têm cor. */
    paint(n, now = false) {
      flags.forEach((flag, i) => {
        flag.want = i < n ? 1 : 0;
        if (now) flag.on = flag.want;
      });
    },
    /** Põe a ponta do arco no sítio deste dia, com lã da cor `hue`. */
    land(day, hue, taken) {
      const at = spots[(day * 5) % spots.length];
      Object.assign(end, { x: at.x, z: at.z, taken });
      const y = heightAt(at.x, at.z);
      light.position.set(at.x, y - 0.2, at.z);
      basket.position.set(at.x, y, at.z);
      wools.forEach((wool, i) => (wool.visible = i === hue));
    },
    update(dt, strength, position, daylight) {
      time += dt;
      end.here = strength > 0.1 && !end.taken;
      glow += (strength - glow) * Math.min(1, dt * 2);
      light.visible = glow > 0.01;
      light.material.uniforms.uShow.value = glow;
      light.material.uniforms.uTime.value = time;
      light.rotation.y = Math.atan2(position.x - light.position.x, position.z - light.position.z);
      basket.visible = end.here;
      for (const [i, flag] of flags.entries()) {
        if (flag.on !== flag.want) flag.on = Math.max(0, Math.min(1, flag.on + Math.sign(flag.want - flag.on) * dt));
        const { color, emissive } = flag.mesh.material;
        color.copy(PLAIN).lerp(flag.hue, flag.on);
        emissive.copy(color).multiplyScalar(0.3 * daylight); // pano fino: a luz passa
        flag.mesh.rotation.set(Math.sin(time * 1.7 + i * 0.8) * 0.16, LINE.yaw, 0);
      }
    },
  };
}
