import * as THREE from 'three';

const MIN_DIST = 3;
const MAX_DIST = 18;
const HEAD = 1.1; // altura para onde a câmara olha

const CLEARANCE = 0.45; // metros entre a câmara e uma parede

/**
 * Até onde se pode afastar a câmara de `from` para `to` (0 a 1) sem entrar num
 * obstáculo grande: `{ x, z, r | hw, hd, yaw, h }`, com `h` a altura do topo.
 */
export function clearFraction(from, to, blocks) {
  let best = 1;
  for (const b of blocks) {
    const reach = b.r ?? Math.hypot(b.hw, b.hd);
    const len = Math.hypot(to.x - from.x, to.z - from.z);
    if (Math.hypot(b.x - from.x, b.z - from.z) > reach + len + CLEARANCE) continue;
    const enter = b.r === undefined ? enterBox(from, to, b) : enterCircle(from, to, b);
    if (enter === null || enter >= best) continue;
    if (from.y + (to.y - from.y) * enter < b.h) best = enter;
  }
  return best;
}

function enterCircle(a, b, c) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const ox = a.x - c.x;
  const oz = a.z - c.z;
  const qa = dx * dx + dz * dz;
  const qb = ox * dx + oz * dz;
  const qc = ox * ox + oz * oz - (c.r + CLEARANCE) ** 2;
  if (qc <= 0 || qa === 0) return null; // já se está encostado: a parede não tapa
  const disc = qb * qb - qa * qc;
  if (disc < 0) return null;
  const t = (-qb - Math.sqrt(disc)) / qa;
  return t >= 0 && t <= 1 ? t : null;
}

function enterBox(a, b, c) {
  const sin = Math.sin(c.yaw);
  const cos = Math.cos(c.yaw);
  const local = (p) => [(p.x - c.x) * cos - (p.z - c.z) * sin, (p.x - c.x) * sin + (p.z - c.z) * cos];
  const p = local(a);
  const q = local(b);
  let t0 = 0;
  let t1 = 1;
  for (const [i, half] of [[0, c.hw + CLEARANCE], [1, c.hd + CLEARANCE]]) {
    const d = q[i] - p[i];
    if (Math.abs(d) < 1e-6) {
      if (Math.abs(p[i]) > half) return null;
      continue;
    }
    const near = (-Math.sign(d) * half - p[i]) / d;
    const far = (Math.sign(d) * half - p[i]) / d;
    t0 = Math.max(t0, near);
    t1 = Math.min(t1, far);
  }
  return t0 > 0 && t0 <= t1 ? t0 : null;
}

/** Câmara em 3.ª pessoa: roda à volta do jogador e nunca entra no chão. */
export class FollowCamera {
  constructor() {
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 900);
    this.yaw = 0;
    this.pitch = 0.42;
    this.dist = 9;
    this.smoothDist = 9;
    this.target = new THREE.Vector3();
    this.head = new THREE.Vector3();
    this.open = 1; // fração da distância que está livre
  }

  setAspect(aspect) {
    this.camera.aspect = aspect;
    this.camera.fov = aspect < 1 ? 55 : 42; // ao alto vê-se pouco para os lados
    this.camera.updateProjectionMatrix();
  }

  reset(pos, yaw) {
    this.target.copy(pos);
    this.yaw = yaw;
  }

  rotate(dx, dy) {
    this.yaw -= dx * 0.006;
    this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.004, 0.08, 1.25);
  }

  zoom(factor) {
    this.dist = THREE.MathUtils.clamp(this.dist * factor, MIN_DIST, MAX_DIST);
  }

  /** Põe-se à frente do jogador, para se ver a mudança de aspeto. */
  lookAtFace(player) {
    this.yaw = player.yaw;
    this.pitch = 0.15;
    this.dist = 4;
  }

  /** Volta lenta à ilha, para o ecrã de título. */
  showcase(dt, world) {
    this.yaw += dt * 0.05;
    const { casa } = world.places;
    const x = casa.x + Math.sin(this.yaw) * 34;
    const z = casa.z + Math.cos(this.yaw) * 34;
    const y = world.heightAt(casa.x, casa.z);
    this.camera.position.set(x, Math.max(y + 13, world.heightAt(x, z) + 5), z);
    this.camera.lookAt(casa.x, y + 3, casa.z);
  }

  update(dt, pos, world) {
    this.target.lerp(pos, 1 - Math.exp(-dt * 9));
    this.smoothDist = THREE.MathUtils.damp(this.smoothDist, this.dist, 8, dt);
    const flat = Math.cos(this.pitch) * this.smoothDist;
    const c = this.camera.position;
    c.set(
      this.target.x + Math.sin(this.yaw) * flat,
      this.target.y + HEAD + Math.sin(this.pitch) * this.smoothDist,
      this.target.z + Math.cos(this.yaw) * flat,
    );
    this.blocks ??= (world.colliders ?? []).filter((b) => b.h);
    this.head.copy(this.target).setY(this.target.y + HEAD);
    const free = clearFraction(this.head, c, this.blocks);
    // Encolhe logo, para nunca se ver o interior; afasta-se com calma.
    this.open = free < this.open ? free : THREE.MathUtils.damp(this.open, free, 4, dt);
    c.lerpVectors(this.head, c, this.open);
    c.y = Math.max(c.y, world.heightAt(c.x, c.z) + 0.5, world.waterLevel + 0.5);
    this.camera.lookAt(this.target.x, this.target.y + HEAD, this.target.z);
  }
}
