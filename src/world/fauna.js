import * as THREE from 'three';
import { merge, paint } from './builder.js';
import { PLACES } from './layout.js';
import { makeSoft } from './materials.js';

const TILE = 30;

/** Material que bate as asas: quanto mais longe do corpo, mais sobe e desce. */
function flapMaterial(speed, reach) {
  const uniforms = { uTime: { value: 0 } };
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    makeSoft(shader);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float beat = sin(uTime * ${speed.toFixed(1)} + float(gl_InstanceID) * 2.4) * ${reach.toFixed(2)};
        transformed.y += abs(position.x) * beat;
        transformed.x *= 1.0 - abs(beat) * 0.35;`,
      );
  };
  material.customProgramCacheKey = () => `asas-${speed}`;
  return { material, uniforms };
}

function wing(points, bottom, top) {
  const shape = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, z)));
  const geometry = new THREE.ShapeGeometry(shape).rotateX(Math.PI / 2);
  // Normais para cima: as asas ficam sempre iluminadas pelo céu.
  geometry.attributes.normal.array.fill(0).forEach((_, i, normals) => (normals[i] = i % 3 === 1 ? 1 : 0));
  return paint(geometry, bottom, top);
}

const mirror = (points) => points.map(([x, z]) => [-x, z]);

function butterfly() {
  const front = [[0, 0.01], [0.07, 0.1], [0.14, 0.11], [0.15, 0.04], [0.08, -0.01], [0, -0.01]];
  const back = [[0, 0], [0.09, -0.02], [0.1, -0.09], [0.04, -0.11], [0, -0.03]];
  return merge([
    ...[front, mirror(front), back, mirror(back)].map((p) => wing(p, '#ffffff')),
    paint(new THREE.CapsuleGeometry(0.009, 0.1, 3, 6).rotateX(Math.PI / 2), '#3a2a2a'),
  ]);
}

function gull() {
  const inner = [[0.05, 0.16], [0.75, 0.2], [0.75, -0.02], [0.05, -0.12]];
  const tip = [[0.75, 0.2], [1.45, -0.06], [0.75, -0.02]];
  return merge([
    ...[inner, mirror(inner)].map((p) => wing(p, '#f4f7fa')),
    ...[tip, mirror(tip)].map((p) => wing(p, '#6d7887')),
    paint(new THREE.SphereGeometry(0.13, 12, 8).scale(1, 0.9, 2.7), '#ffffff'),
    paint(new THREE.SphereGeometry(0.1, 10, 8).translate(0, 0.07, 0.36), '#ffffff'),
    paint(new THREE.ConeGeometry(0.035, 0.16, 6).rotateX(Math.PI / 2).translate(0, 0.05, 0.51), '#f3a13b'),
  ]);
}

/** Borboletas à volta de quem joga e gaivotas por cima da praia e do farol. */
export function createFauna(terrain, rng) {
  const group = new THREE.Group();
  group.name = 'voadores';
  const flutter = flapMaterial(17, 1.1);
  const glide = flapMaterial(3.2, 0.32);
  const butterflies = new THREE.InstancedMesh(butterfly(), flutter.material, 16);
  const gulls = new THREE.InstancedMesh(gull(), glide.material, 9);
  butterflies.frustumCulled = gulls.frustumCulled = false;
  const colors = ['#ff9f43', '#ffe066', '#7cc6ff', '#ff8fb8', '#ffffff'].map((hex) => new THREE.Color(hex));
  const flight = Array.from({ length: 16 }, (_, i) => {
    butterflies.setColorAt(i, colors[i % colors.length]);
    return { x: rng() * TILE, z: rng() * TILE, phase: rng() * 20, size: 0 };
  });
  const circles = Array.from({ length: 9 }, (_, i) => {
    const center = i % 3 ? PLACES.praia : PLACES.farol;
    return { x: center.x, z: center.z + 6, r: 13 + rng() * 20, y: 11 + rng() * 9, speed: (0.16 + rng() * 0.1) * (i % 2 ? 1 : -1), phase: rng() * 7 };
  });
  group.add(butterflies, gulls);
  const dummy = new THREE.Object3D();
  dummy.rotation.order = 'YXZ';

  const path = (b, t) => [
    b.x + Math.sin(t * 0.31 + b.phase) * 4 + Math.sin(t * 1.3 + b.phase) * 0.7,
    b.z + Math.cos(t * 0.27 + b.phase * 2) * 4 + Math.cos(t * 1.1) * 0.7,
  ];
  const wrap = (v, center) => center + ((((v - center + TILE / 2) % TILE) + TILE) % TILE) - TILE / 2;

  function update(dt, time, calm, position) {
    flutter.uniforms.uTime.value = glide.uniforms.uTime.value = time;
    flight.forEach((b, i) => {
      const [px, pz] = path(b, time);
      const [qx, qz] = path(b, time + 0.1);
      const x = wrap(px, position.x);
      const z = wrap(pz, position.z);
      const h = terrain.groundHeightAt(x, z);
      const edge = Math.max(Math.abs(x - position.x), Math.abs(z - position.z));
      const wanted = calm > 0.6 && h > 1.7 && h < 9 && edge < TILE / 2 - 1.5 ? 1.5 : 0;
      b.size += (wanted - b.size) * Math.min(1, dt * 3);
      dummy.position.set(x, h + 1.05 + Math.sin(time * 1.7 + b.phase) * 0.4, z);
      dummy.rotation.set(-0.35, Math.atan2(qx - px, qz - pz), 0);
      dummy.scale.setScalar(b.size);
      dummy.updateMatrix();
      butterflies.setMatrixAt(i, dummy.matrix);
    });
    butterflies.instanceMatrix.needsUpdate = true;
    gulls.visible = calm > 0.3;
    circles.forEach((g, i) => {
      const a = time * g.speed + g.phase;
      dummy.position.set(g.x + Math.cos(a) * g.r, g.y + Math.sin(time * 0.4 + g.phase) * 1.2, g.z + Math.sin(a) * g.r);
      dummy.rotation.set(0, -a + (g.speed > 0 ? 0 : Math.PI), g.speed > 0 ? -0.3 : 0.3);
      dummy.scale.setScalar(0.95);
      dummy.updateMatrix();
      gulls.setMatrixAt(i, dummy.matrix);
    });
    gulls.instanceMatrix.needsUpdate = true;
  }
  return { group, update };
}
