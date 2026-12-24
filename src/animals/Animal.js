import * as THREE from 'three';
import { buildShape, buildSkeleton, paint } from './rig.js';
import { buildFace } from './face.js';
import { furMaterial } from './materials.js';
import { dress, findOption } from './wardrobe.js';
import { ACTIONS, CHANNELS, GAITS, MOODS, clearPose } from './poses.js';

const { sin, cos, min, max, abs, PI } = Math;
const clamp = (v, a, b) => min(b, max(a, v));
const damp = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));
/** Tamanho no mundo: os bichos são os protagonistas e têm de se ver bem por cima da erva. */
export const WORLD_SIZE = 1.75;
const LEGS = ['FL', 'FR', 'BL', 'BR'];
const X = new THREE.Vector3(1, 0, 0);

const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3();
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion();

function seeded(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

/**
 * O corpo de um bicho: modelo, esqueleto, expressões e movimento.
 * Não sabe nada do jogo; quem o usa diz-lhe a que velocidade anda e o que faz.
 * Origem entre os pés, virado para +Z, em metros.
 */
export class Animal {
  constructor(species, { look, seed = 1, growth = 1 } = {}) {
    this.species = species;
    this.look = typeof look === 'object' && look ? look : species.looks[look] ?? Object.values(species.looks)[0];
    this.random = seeded(seed);
    this.shape = buildShape(species);

    const rig = buildSkeleton(this.shape);
    this.bones = rig.byName;
    const g = new THREE.BufferGeometry();
    for (const name of ['position', 'normal', 'skinIndex', 'skinWeight']) g.setAttribute(name, this.shape[name]);
    g.setIndex(this.shape.index);
    g.setAttribute('color', new THREE.BufferAttribute(paint(
      this.shape, this.shape.position.array, this.shape.normal.array, (ctx) => species.coat(ctx, this.look), this.shape.weights), 3));
    this.mesh = new THREE.SkinnedMesh(g, furMaterial({ fuzz: species.fuzz }));
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.add(rig.root);
    this.mesh.updateMatrixWorld(true);
    this.mesh.bind(new THREE.Skeleton(rig.bones), new THREE.Matrix4());
    this.mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, species.height / 2, 0), species.height * 1.8);

    this.group = new THREE.Group();
    this.group.name = species.id;
    this.group.add(this.mesh);
    this.face = buildFace(this.shape, species, this.look, this.bones.head);
    species.extras?.(this);

    this.outfit = {};
    this.legs = LEGS.filter((name) => this.bones[`${name}1`]).map((name) => {
      const [a, b, c] = [1, 2, 3].map((i) => this.bones[`${name}${i}`]);
      const at = [a, b, c].map((bone) => bone.userData.at);
      return {
        name, a, b, c, parent: a.parent, foot: at[2],
        upper: at[0].distanceTo(at[1]), lower: at[1].distanceTo(at[2]),
        dirA: at[1].clone().sub(at[0]).normalize(), dirB: at[2].clone().sub(at[1]).normalize(),
        bend: Math.sign(at[1].z - (at[0].z + at[2].z) / 2) || (name[0] === 'F' ? -1 : 1),
      };
    });
    this.tail = Object.keys(this.bones).filter((n) => n.startsWith('tail')).sort().map((n) => this.bones[n]);

    // Medidas que as poses usam para servirem a qualquer espécie.
    const at = (n) => this.bones[n].userData.at;
    this.A = {
      biped: !!species.biped, L: at('BL1').y, bodyY: at('body').y,
      half: abs(at('hips').z - at('body').z), run: 1, ball: species.ball, ...species.body,
    };
    this.gait = GAITS[species.gait];

    this.pose = clearPose({});
    this.from = clearPose({});
    this.next = clearPose({});
    this.fade = 1;
    this.fadeTime = 0.3;
    this.action = 'parado';
    this.time = 0;
    this.resting = 'parado';
    this.speed = 0;
    this.targetSpeed = 0;
    this.phase = this.random();
    this.clock = this.random() * 50;
    this.mood = 'contente';
    this.moodNow = { smile: 0.5, pupil: 0.7, top: 0, bottom: 0, tilt: 0, ear: 0, tail: 0, sway: 0, head: 0, roll: 0, low: 0 };
    this.target = null;
    this.headYaw = 0; this.headPitch = 0;
    this.blink = 0; this.nextBlink = 1 + this.random() * 3;
    this.gaze = new THREE.Vector2(); this.gazeTo = new THREE.Vector2(); this.nextGaze = 1;
    this.earFlick = [0, 0]; this.nextFlick = 2;
    this.swing = 0; this.swingSpeed = 0; this.lastYaw = 0;
    this.bounce = 0; this.bounceSpeed = 0; this.lastY = 0;
    /** Chamado com 'passo' ou 'salto' para quem quiser pôr sons. */
    this.onEvent = null;
    this.setGrowth(growth);
    this.update(0);
  }

  get height() { return this.species.height * this.group.scale.y; }

  get radius() { return this.species.radius * this.group.scale.y; }

  /** 0 é cria, 1 é adulto: as crias são pequenas e cabeçudas. */
  setGrowth(growth) {
    this.growth = clamp(growth, 0, 1);
    this.group.scale.setScalar(WORLD_SIZE * THREE.MathUtils.lerp(0.68, 1, this.growth));
    this.headScale = THREE.MathUtils.lerp(1.26, 1, this.growth);
  }

  setSpeed(speed) { this.targetSpeed = max(0, speed); }

  setMood(mood) { if (MOODS[mood]) this.mood = mood; }

  /** Olha para um ponto do mundo; null volta a olhar em frente. */
  lookAt(point) { this.target = point ? (this.target ?? new THREE.Vector3()).copy(point) : null; }

  /** As ações com duração voltam sozinhas à posição de descanso anterior. */
  play(name, { restart = true } = {}) {
    const action = ACTIONS[name];
    if (!action || (!restart && this.action === name) || (action.loop && this.action === name)) return;
    if (action.loop) this.resting = name;
    this.start(name);
  }

  start(name) {
    Object.assign(this.from, this.pose);
    // Uma volta inteira acaba onde começou: a passagem seguinte não a desenrola.
    for (const c of ['yaw', 'roll']) this.from[c] = Math.atan2(sin(this.from[c]), cos(this.from[c]));
    this.fade = 0;
    this.fadeTime = name === 'assustar' || name === 'saltar' ? 0.08 : name === 'dormir' ? 0.8 : 0.35;
    this.action = name;
    this.time = 0;
    if (name === 'saltar') this.onEvent?.('salto');
  }

  /** Veste uma peça num sítio ('cabeca', 'pescoco', 'corpo'); id null despe. */
  wear(slot, id = null, color = null) {
    const now = this.outfit[slot];
    if (now?.id === id && now?.color === color) return;
    for (const mesh of now?.meshes ?? []) { mesh.removeFromParent(); mesh.geometry.dispose(); }
    delete this.outfit[slot];
    if (id && findOption(slot, id)) this.outfit[slot] = { id, color, meshes: dress(this, slot, id, color) };
  }

  /** Ponto do mundo por cima da cabeça, para balões e corações. */
  above(out = new THREE.Vector3()) {
    return this.bones.head.getWorldPosition(out).add(v1.set(0, this.species.height * 0.4 * this.group.scale.y, 0));
  }

  update(dt) {
    dt = min(dt, 0.1);
    this.clock += dt;
    this.time += dt;
    const A = this.A, P = clearPose(this.next), t = this.clock;

    // Movimento
    const scale = this.group.scale.y;
    this.speed = damp(this.speed, this.targetSpeed, 9, dt);
    if (this.speed < 0.02 && this.targetSpeed === 0) this.speed = 0;
    const v = this.speed / scale;
    const moving = clamp(v / 0.25, 0, 1);
    const action = ACTIONS[this.action];
    if (this.targetSpeed > 0.05 && action !== ACTIONS.parado && !['falar', 'nadar', 'saltar'].includes(this.action)) {
      this.resting = 'parado'; this.start('parado');
    }
    if (action.duration && this.time >= action.duration) this.start(this.resting);
    const swimming = this.action === 'nadar';
    if (moving > 0 && !swimming) {
      const before = this.phase;
      this.phase += this.gait.rate(v, A) * dt;
      if (Math.floor(before * 2) !== Math.floor(this.phase * 2)) this.onEvent?.('passo');
      this.gait.pose(P, A, this.phase, v);
      for (const c of CHANNELS) if (c !== 'look') P[c] *= moving;
    }
    ACTIONS[this.action].pose(P, this.time, A);

    // Passagem suave entre ações
    this.fade = min(1, this.fade + dt / this.fadeTime);
    const k = this.fade * this.fade * (3 - 2 * this.fade);
    for (const c of CHANNELS) this.pose[c] = this.from[c] + (P[c] - this.from[c]) * k;

    this.feel(dt, t);
    this.sway(dt);
    this.applyPose(this.pose, t);
    this.applyFace(this.pose, dt);
  }

  feel(dt, t) {
    const want = MOODS[this.mood], now = this.moodNow;
    for (const key in now) now[key] = damp(now[key], want[key] ?? 0, 6, dt);

    let yaw = 0, pitch = 0;
    if (this.target) {
      v1.copy(this.target);
      this.group.updateWorldMatrix(true, false);
      this.group.worldToLocal(v1);
      const head = this.bones.head.userData.at;
      v1.y -= head.y + this.pose.y * this.A.L;
      v1.z -= head.z * 0.5;
      yaw = Math.atan2(v1.x, v1.z);
      // Se estiver mesmo atrás, não torce o pescoço.
      if (abs(yaw) > 2.3) yaw = 0; else yaw = clamp(yaw, -1.15, 1.15);
      pitch = clamp(-Math.atan2(v1.y, Math.hypot(v1.x, v1.z)), -0.75, 0.6);
    } else if (this.pose.look > 0.5 && this.speed < 0.05) {
      yaw = 0.35 * sin(t * 0.37) * smoothNoise(t * 0.21 + 3);
      pitch = 0.08 * sin(t * 0.53);
    }
    this.headYaw = damp(this.headYaw, yaw * this.pose.look, 6, dt);
    this.headPitch = damp(this.headPitch, pitch * this.pose.look, 6, dt);

    this.nextBlink -= dt;
    if (this.nextBlink < 0) { this.blink = 1; this.nextBlink = this.random() < 0.18 ? 0.28 : 1.8 + this.random() * 4; }
    this.blink = max(0, this.blink - dt / 0.2);
    this.nextGaze -= dt;
    if (this.nextGaze < 0) {
      this.nextGaze = 0.7 + this.random() * 2.4;
      this.gazeTo.set((this.random() - 0.5) * 0.9, (this.random() - 0.5) * 0.5);
      if (this.target || this.random() < 0.4) this.gazeTo.multiplyScalar(0.25);
    }
    this.gaze.lerp(this.gazeTo, 1 - Math.exp(-22 * dt));
    this.nextFlick -= dt;
    if (this.nextFlick < 0) { this.earFlick[this.random() < 0.5 ? 0 : 1] = 1; this.nextFlick = 1.5 + this.random() * 5; }
    for (let i = 0; i < 2; i++) this.earFlick[i] = max(0, this.earFlick[i] - dt / 0.32);
  }

  /** Cauda e orelhas atrasam-se em relação ao corpo, como coisas macias. */
  sway(dt) {
    if (dt <= 0) return;
    const yaw = this.group.rotation.y;
    let turn = yaw - this.lastYaw;
    turn = Math.atan2(sin(turn), cos(turn)) / dt;
    this.lastYaw = yaw;
    const y = this.pose.y * this.A.L;
    const rise = (y - this.lastY) / dt;
    this.lastY = y;
    for (let left = dt; left > 0; left -= 0.012) {
      const h = min(left, 0.012);
      this.swingSpeed += ((clamp(-turn * 0.13, -0.6, 0.6) - this.swing) * 90 - this.swingSpeed * 10) * h;
      this.swing += this.swingSpeed * h;
      this.bounceSpeed += ((clamp(rise * 0.35, -0.5, 0.5) - this.bounce) * 160 - this.bounceSpeed * 12) * h;
      this.bounce += this.bounceSpeed * h;
    }
  }

  applyPose(P, t) {
    const { bones, A } = this, mood = this.moodNow;
    const breath = sin(t * (P.eyesShut > 0.9 ? 1.5 : 2.6));
    const set = (bone, x, y, z) => bone && bone.rotation.set(x, y, z, 'YXZ');

    const squash = P.squash + 0.006 * breath;
    const body = bones.body;
    body.position.copy(body.userData.rest);
    body.position.y += (P.y - mood.low) * A.L;
    body.position.z += P.z * A.L;
    set(body, P.pitch, P.yaw, P.roll);
    body.scale.set(1 - squash * 0.5, 1 + squash, 1 - squash * 0.5);
    set(bones.hips, P.hipsPitch, P.hipsYaw, P.hipsRoll);
    set(bones.chest, P.chestPitch + 0.01 * breath, P.chestYaw, P.chestRoll);
    // Quem tem a cabeça perto do chão (`bow`) não precisa de dobrar tanto o pescoço.
    set(bones.neck, P.neckPitch * (P.neckPitch > 0 ? A.bow ?? 1 : 1) + this.headPitch * 0.35 + mood.head, P.neckYaw + this.headYaw * 0.4, 0);
    set(bones.head, P.headPitch + this.headPitch * 0.65 - this.bounce * 0.12, P.headYaw + this.headYaw * 0.6, P.headRoll + mood.roll * sin(t * 0.7));
    bones.head.scale.setScalar(this.headScale);

    // Cauda: abana sempre um bocadinho, em onda da base para a ponta.
    const swayAmount = (0.1 + P.tailSway * 0.3 + mood.sway * 0.35) * (this.species.tailSway ?? 1);
    const wag = this.species.wag ? 9 * (0.6 + mood.tail) : 2;
    const wagAmount = this.species.wag ? 0.12 + max(0, mood.tail) * 0.9 + P.tailSway * 0.4 : swayAmount;
    this.tail.forEach((bone, i) => {
      const share = i === 0 ? 1 : 0.4;
      set(bone,
        (P.tailLift + mood.tail * 0.5) * share + P.tailCurl + this.bounce * 0.25 * share,
        P.tailYaw * (i === 0 ? 1 : 0.8) + wagAmount * sin(t * wag - i * 0.8) * (0.5 + i * 0.25) + this.swing * (0.6 + i * 0.2), 0);
    });

    // Orelhas
    const back = P.earBack + mood.ear;
    ['L', 'R'].forEach((s, i) => {
      const dir = i ? -1 : 1;
      const flick = sin(this.earFlick[i] * PI * 3) * this.earFlick[i] * 0.4;
      set(bones[`ear${s}`], -back * (this.species.earBack ?? 0.75) - this.bounce * 0.5 + flick * 0.4, 0, -dir * (P.earOut + max(0, back) * (this.species.earDrop ?? 0.45) + flick));
      set(bones[`ear2${s}`], -back * 0.35 - this.bounce * 1.2, 0, -dir * (max(0, back) * 0.2 + flick * 0.6));
      set(bones[`wing${s}`], 0, 0, dir * (P.wing + P.wingFlap * 0.8 * sin(t * 26)));
    });
    set(bones.beak, P.beak * 0.5 + P.open * 0.4, 0, 0);

    this.solveLegs(P);
  }

  solveLegs(P) {
    const { A, bones } = this;
    // Matrizes do corpo no espaço do bicho.
    for (const b of [bones.body, bones.hips, bones.chest]) {
      if (!b) continue;
      b.updateMatrix();
      if (b === bones.body) { b.userData.m = b.matrix.clone(); b.userData.q = b.quaternion.clone(); } else {
        b.userData.m = (b.userData.m ?? new THREE.Matrix4()).multiplyMatrices(bones.body.userData.m, b.matrix);
        b.userData.q = (b.userData.q ?? new THREE.Quaternion()).copy(bones.body.userData.q).multiply(b.quaternion);
      }
    }
    for (const leg of this.legs) {
      const { m, q } = leg.parent.userData;
      const start = v1.copy(leg.a.userData.rest).applyMatrix4(m);
      const off = v2.set(P[`${leg.name}x`], P[`${leg.name}y`], P[`${leg.name}z`]).multiplyScalar(A.L);
      const foot = v3.copy(leg.foot).add(off);
      if (P.free > 0) {
        // Pés presos ao corpo (no ar, de barriga para cima, a nadar) em vez de no chão.
        v4.copy(leg.foot).add(off).sub(leg.parent.userData.at).applyMatrix4(m);
        foot.lerp(v4, P.free);
      }
      const reach = foot.sub(start);
      const { upper, lower } = leg;
      const dist = clamp(reach.length(), abs(upper - lower) + 0.004, (upper + lower) * 0.999);
      const dir = reach.normalize();
      const cosA = clamp((upper * upper + dist * dist - lower * lower) / (2 * upper * dist), -1, 1);
      const sinA = Math.sqrt(1 - cosA * cosA);
      // Para que lado dobra: joelhos para a frente, cotovelos para trás.
      const pole = v2.set(0, 0, leg.bend).applyQuaternion(q);
      pole.addScaledVector(dir, -pole.dot(dir));
      if (pole.lengthSq() < 1e-5) pole.set(0, 1, 0).addScaledVector(dir, -dir.y);
      pole.normalize();
      const up = v4.copy(dir).multiplyScalar(cosA).addScaledVector(pole, sinA);
      const low = dir.multiplyScalar(dist).addScaledVector(up, -upper).normalize();

      q1.setFromUnitVectors(leg.dirA, up);
      leg.a.quaternion.copy(q2.copy(q).invert()).multiply(q1);
      q3.setFromUnitVectors(leg.dirB, low);
      leg.b.quaternion.copy(q2.copy(q1).invert()).multiply(q3);
      q1.setFromAxisAngle(X, P[`${leg.name}p`]);
      if (P.free > 0) q1.premultiply(q2.identity().slerp(q, P.free));
      leg.c.quaternion.copy(q2.copy(q3).invert()).multiply(q1);
    }
  }

  applyFace(P) {
    const mood = this.moodNow;
    const happy = clamp(P.eyesHappy, 0, 1);
    const blink = this.blink > 0 ? sin(this.blink * PI) ** 0.6 : 0;
    const shut = max(clamp(P.eyesShut, 0, 1), blink);
    for (const u of this.face.eyes) {
      const k = happy / max(0.001, happy + shut);
      u.uTop.value = max(mood.top, happy, shut);
      u.uBottom.value = max(mood.bottom, happy, shut);
      u.uMeet.value = -0.34 + 0.3 * k;
      u.uCurve.value = -0.5 + 1.35 * k;
      u.uTilt.value = mood.tilt;
      u.uPupil.value = mood.pupil * (this.species.face.pupil ?? 1);
      u.uGaze.value.copy(this.gaze).multiplyScalar(0.6);
    }
    if (this.face.mouth) {
      this.face.mouth.uSmile.value = clamp(mood.smile + P.smile, -1, 1.2);
      this.face.mouth.uOpen.value = clamp(P.open, 0, 1);
      this.face.mouth.uLick.value = clamp(P.lick, 0, 1);
    }
  }

  dispose() {
    this.group.removeFromParent();
    for (const slot of Object.keys(this.outfit)) this.wear(slot);
    this.group.traverse((o) => {
      if (!o.isMesh) return;
      // A forma do corpo é partilhada entre bichos; só a pele pintada é deste.
      o.geometry.dispose();
      o.material.dispose();
    });
    this.mesh.skeleton.dispose();
  }
}

function smoothNoise(t) { return 0.5 + 0.5 * sin(t * 1.7) * cos(t * 0.9 + 1); }
