import * as THREE from 'three';

const MIN_DIST = 3;
const MAX_DIST = 18;
const MAX_INDOORS = 7.5;
const MAX_ROOFED = 8.5;
const MAX_BUILDING = 38; // a construir, vê-se de mais longe
const HEAD = 1.25; // altura para onde a câmara olha

const CROWDED = 2.6; // mais perto do que isto, a câmara sobe em vez de tapar tudo com a cabeça
const CLEARANCE = 0.45; // metros entre a câmara e uma parede

/**
 * Até onde se pode afastar a câmara de `from` para `to` (0 a 1) sem entrar num
 * obstáculo grande: `{ x, z, r | hw, hd, yaw, top }`, com `top` a altura do topo.
 * `open` é a casa que está aberta à vista e não conta.
 */
export function clearFraction(from, to, blocks, open = null) {
  let best = 1;
  for (const b of blocks) {
    if (open && b.room === open) continue;
    const reach = b.r ?? Math.hypot(b.hw, b.hd);
    const len = Math.hypot(to.x - from.x, to.z - from.z);
    if (Math.hypot(b.x - from.x, b.z - from.z) > reach + len + CLEARANCE) continue;
    const enter = b.r === undefined ? enterBox(from, to, b) : enterCircle(from, to, b);
    if (enter === null || enter >= best) continue;
    if (from.y + (to.y - from.y) * enter < b.top) best = enter;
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
    this.indoors = false;
    this.roofed = false; // dentro de uma casa construída, em que se vê por cima das paredes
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

  zoom(factor, far = false) {
    this.dist = THREE.MathUtils.clamp(this.dist * factor, MIN_DIST, far ? MAX_BUILDING : MAX_DIST);
  }

  /** Chão por baixo da câmara. Numa sala conta o soalho, mesmo que por cima haja um monte. */
  floor(world, y) {
    return this.indoors ? y : world.heightAt(this.camera.position.x, this.camera.position.z);
  }

  /** Retrato para o guarda-roupa: de frente, perto, e com a pessoa na parte livre do ecrã. */
  portrait(dt, player, closeUp, world) {
    if (!this.before) {
      this.before = { yaw: this.yaw, pitch: this.pitch, dist: this.dist };
      Object.assign(this, { yaw: player.yaw + 0.25, pitch: 0.08, dist: MIN_DIST });
      this.zoomedIn = closeUp ? 1 : 0;
    }
    this.zoomedIn = THREE.MathUtils.damp(this.zoomedIn, closeUp ? 1 : 0, 6, dt);
    const { height } = player.person;
    const tall = this.camera.aspect < 1;
    const dist = THREE.MathUtils.lerp(tall ? 4.6 : 3.3, tall ? 2 : 1.5, this.zoomedIn) * (this.dist / MIN_DIST);
    const y = player.position.y + height * THREE.MathUtils.lerp(0.55, 0.86, this.zoomedIn);
    const flat = Math.cos(this.pitch) * dist;
    this.camera.position.set(player.position.x + Math.sin(this.yaw) * flat, y + Math.sin(this.pitch) * dist, player.position.z + Math.cos(this.yaw) * flat);
    this.camera.position.y = Math.max(this.camera.position.y, this.floor(world, player.position.y) + 0.2);
    this.camera.lookAt(player.position.x, y, player.position.z);
    // A janela ocupa a direita (ou o fundo, ao alto): empurra-se a imagem para o outro lado.
    const [w, h] = [innerWidth, innerHeight];
    this.camera.setViewOffset(w, h, tall ? 0 : w * 0.19, tall ? h * 0.27 : 0, w, h);
  }

  /** Volta à câmara de jogo. */
  release() {
    if (!this.before) return;
    Object.assign(this, this.before);
    this.before = null;
    this.camera.clearViewOffset();
  }

  /**
   * Ecrã de título: baloiça devagar à frente de `subject` (`{ x, z, yaw, dist }`), que fica
   * na metade de cima do ecrã, por cima do nome do jogo.
   */
  showcase(dt, subject, world) {
    this.tour = (this.tour ?? 0) + dt;
    const tall = this.camera.aspect < 1;
    const { x, z } = subject;
    const y = world.heightAt(x, z);
    const yaw = subject.yaw + Math.sin(this.tour * 0.16) * 0.35;
    const dist = subject.dist * (tall ? 1.15 : 1);
    const c = this.camera.position;
    this.blocks ??= (world.colliders ?? []).map((b) => ({ ...b, top: b.y + b.h }));
    this.head.set(x, y + HEAD, z);
    c.set(x + Math.sin(yaw) * dist, y + dist * 0.3, z + Math.cos(yaw) * dist);
    c.lerpVectors(this.head, c, Math.max(0.35, clearFraction(this.head, c, this.blocks)));
    c.y = Math.max(c.y, world.heightAt(c.x, c.z) + 1.2);
    this.camera.lookAt(x, y + 0.9, z);
    this.camera.setViewOffset(innerWidth, innerHeight, tall ? 0 : -innerWidth * 0.32, tall ? innerHeight * 0.12 : 0, innerWidth, innerHeight);
  }

  /**
   * Retrato de um bicho, com quem joga ao lado e a cara dele na metade de cima do ecrã.
   * Devolve a direção para onde o bicho deve olhar.
   */
  meet(animal, player, world) {
    const { position: p, body } = animal;
    if (this.meeting?.animal !== animal) {
      const toward = Math.atan2(player.x - p.x, player.z - p.z);
      const dist = 1.8 + body.height * 1.6;
      // Escolhe o lado por onde nada (nem ninguém) se mete à frente.
      const crowd = (yaw) => [0.4, 0.7, 1].reduce((sum, t) => {
        const at = new THREE.Vector3(p.x + Math.sin(yaw) * dist * t, p.y, p.z + Math.cos(yaw) * dist * t);
        const { x, z } = at;
        world.resolve(at, 0.3);
        return sum + Math.hypot(at.x - x, at.z - z);
      }, 0);
      const [yaw] = [0.9, -0.9, 1.5, -1.5, 2.2, -2.2].map((s) => toward + s).sort((a, b) => crowd(a) - crowd(b));
      this.meeting = { animal, yaw, dist };
    }
    const { yaw, dist } = this.meeting;
    const tall = this.camera.aspect < 1;
    this.camera.position.set(p.x + Math.sin(yaw) * dist, p.y + body.height + 0.35, p.z + Math.cos(yaw) * dist);
    this.camera.position.y = Math.max(this.camera.position.y, this.floor(world, p.y) + 0.3);
    this.camera.lookAt(p.x, p.y + body.height * 0.55, p.z);
    this.camera.setViewOffset(innerWidth, innerHeight, tall ? 0 : innerWidth * 0.2, tall ? innerHeight * 0.23 : 0, innerWidth, innerHeight);
    return yaw;
  }

  /** Acaba o retrato e volta à câmara de jogo. */
  part() {
    if (!this.meeting) return;
    this.meeting = null;
    this.camera.clearViewOffset();
  }

  update(dt, pos, world) {
    this.target.lerp(pos, 1 - Math.exp(-dt * 9));
    this.smoothDist = THREE.MathUtils.damp(this.smoothDist, this.indoors || world.cutaway ? Math.min(this.dist, MAX_INDOORS) : this.roofed ? Math.min(this.dist, MAX_ROOFED) : this.dist, 8, dt);
    const flat = Math.cos(this.pitch) * this.smoothDist;
    const c = this.camera.position;
    c.set(
      this.target.x + Math.sin(this.yaw) * flat,
      this.target.y + HEAD + Math.sin(this.pitch) * this.smoothDist,
      this.target.z + Math.cos(this.yaw) * flat,
    );
    this.blocks ??= (world.colliders ?? []).map((b) => ({ ...b, top: b.y + b.h }));
    this.head.copy(this.target).setY(this.target.y + HEAD);
    const free = clearFraction(this.head, c, this.blocks, world.cutaway);
    // Encolhe logo, para nunca se ver o interior; afasta-se com calma.
    this.open = free < this.open ? free : THREE.MathUtils.damp(this.open, free, 4, dt);
    c.lerpVectors(this.head, c, this.open);
    const crowd = 1 - Math.min(1, c.distanceTo(this.head) / CROWDED);
    c.y += crowd * 3.2;
    c.y = Math.max(c.y, this.floor(world, this.target.y) + 0.5, world.waterLevel + 0.5);
    this.camera.lookAt(this.target.x, this.target.y + HEAD, this.target.z);
  }
}
