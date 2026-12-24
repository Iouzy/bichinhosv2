import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const FOOD = { racao: '#b9773f', cenoura: '#f4802b', milho: '#ffd23f', maca: '#e23d3d', peixe: '#8fb4cc', biscoito: '#d9a35b', baga: '#5a55b0', flor: '#ffd84d', cogumelo: '#d96a5a' };

/** Tigela que aparece com a comida e se vai esvaziando. */
export function createBowl() {
  const profile = [[0.001, 0], [0.075, 0], [0.095, 0.014], [0.108, 0.05], [0.1, 0.056], [0.088, 0.03], [0.001, 0.022]].map(([x, y]) => new THREE.Vector2(x, y));
  const group = new THREE.Group();
  const dish = new THREE.Mesh(new THREE.LatheGeometry(profile, 32), new THREE.MeshStandardMaterial({ color: '#4aa3a2', roughness: 0.35, side: THREE.DoubleSide }));
  const lumps = [];
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4, r = 0.017 * Math.sqrt(i);
    lumps.push(new THREE.SphereGeometry(0.019, 10, 7).translate(Math.cos(a) * r, 0.045 - i * 0.0006 + (i % 3) * 0.003, Math.sin(a) * r));
  }
  const food = new THREE.Mesh(mergeGeometries(lumps), new THREE.MeshStandardMaterial({ roughness: 0.7 }));
  dish.castShadow = food.castShadow = dish.receiveShadow = true;
  group.add(dish, food);
  group.scale.setScalar(1.6);
  group.visible = false;
  return {
    group,
    serve(kind, at, y) {
      food.material.color.set(FOOD[kind] ?? FOOD.racao);
      group.position.set(at.x, y, at.z);
      this.left(1);
      group.visible = true;
    },
    left(k) { food.scale.set(0.35 + 0.65 * k, Math.max(0.05, k), 0.35 + 0.65 * k); food.visible = k > 0.03; },
    hide() { group.visible = false; },
  };
}

/** Embrulhinho que os bichos trazem na boca quando encontram uma coisa para ti. */
export function createParcel(color) {
  const g = new THREE.Group();
  const part = (geometry, tone) => { const m = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: tone, roughness: 0.8 })); m.castShadow = true; g.add(m); return m; };
  part(new THREE.BoxGeometry(0.05, 0.042, 0.05), color);
  part(new THREE.BoxGeometry(0.0525, 0.0445, 0.011), '#fff4dc');
  part(new THREE.BoxGeometry(0.011, 0.0445, 0.0525), '#fff4dc');
  for (const s of [1, -1]) part(new THREE.TorusGeometry(0.009, 0.0032, 8, 16).scale(1.3, 0.9, 1), '#fff4dc').position.set(s * 0.011, 0.027, 0);
  return g;
}

/** Novelo de lã que rola e salta. */
export function createYarn(color = '#e4572e') {
  const R = 0.13;
  const parts = [new THREE.SphereGeometry(R * 0.96, 24, 16)];
  const turn = new THREE.Euler();
  for (let i = 0; i < 15; i++) {
    const tilt = (i % 3) * 1.05;
    const off = ((Math.floor(i / 3) - 2) / 2.6) * R;
    const g = new THREE.TorusGeometry(Math.sqrt(R * R - off * off) * 0.985, 0.01, 6, 30).translate(0, 0, off);
    parts.push(g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(turn.set(tilt * 1.4, tilt * 2, tilt))));
  }
  const mesh = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ color, roughness: 0.95 }));
  mesh.castShadow = true;
  mesh.visible = false;
  const velocity = new THREE.Vector3(), axis = new THREE.Vector3();
  return {
    mesh,
    velocity,
    radius: R,
    throw(from, dir, power) {
      mesh.position.copy(from);
      velocity.copy(dir).setY(0).normalize().multiplyScalar(power).setY(power * 0.75);
      mesh.visible = true;
    },
    hide() { mesh.visible = false; },
    update(dt, world) {
      if (!mesh.visible) return;
      const p = mesh.position;
      velocity.y -= 9.8 * dt;
      const x = p.x, z = p.z;
      p.addScaledVector(velocity, dt);
      if (world.isWater(p.x, p.z)) { p.x = x; p.z = z; velocity.x *= -0.5; velocity.z *= -0.5; }
      world.resolve(p, R);
      const floor = world.heightAt(p.x, p.z) + R;
      if (p.y < floor) {
        p.y = floor;
        velocity.y = Math.abs(velocity.y) > 0.6 ? Math.abs(velocity.y) * 0.45 : 0;
        const slow = Math.exp(-2.1 * dt);
        velocity.x *= slow; velocity.z *= slow;
      }
      const speed = Math.hypot(velocity.x, velocity.z);
      if (speed > 0.01) mesh.rotateOnWorldAxis(axis.set(velocity.z / speed, 0, -velocity.x / speed), (speed * dt) / R);
    },
  };
}
