import * as THREE from 'three';
import { buildBody } from './body.js';
import { buildFace, buildHair } from './head.js';
import { normalizeLook } from './look.js';
import { bake } from './bake.js';
import { COVERS, LIFT, dress } from './wardrobe.js';

const { smoothstep } = THREE.MathUtils;
const GESTURES = { mimo: 1.5, acenar: 1.7, apanhar: 0.7, vaidade: 2.2 }; // segundos

/** Uma pessoa da ilha, feita a partir do seu aspeto (ver look.js). Olha para +Z. */
export class Person {
  constructor(look) {
    this.object = new THREE.Group();
    this.phase = 0;
    this.time = Math.random() * 10;
    this.speed = 0;
    this.gesture = null;
    this.setLook(look);
  }

  setLook(look) {
    this.look = normalizeLook(look);
    this.dispose();
    this.object.clear();
    const rig = (this.rig = { ...buildBody(this.look), swing: [], wings: [] });
    this.eyes = buildFace(rig.head, this.look, rig.skin);
    rig.swing.push(...buildHair(rig.head, this.look, COVERS.has(this.look.hat.id)));
    dress(rig, this.look);
    this.lift = LIFT[this.look.shoes.id] ?? 0;
    this.baseY = rig.hips.position.y + this.lift;
    this.object.add(bake(rig.root));
  }

  /** Altura da cabeça, sem o chapéu. */
  get height() {
    return (this.baseY + 0.88) * this.rig.m.height;
  }

  /** Liberta a geometria e os materiais. As texturas dos padrões são de todos. */
  dispose() {
    this.object.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
  }

  /** `mimo`, `apanhar`, `acenar`, `vaidade`, ou `pescar`, que dura até `stop()`. */
  play(name) {
    this.gesture = { name, t: 0 };
  }

  /** Fica sentado a `height` metros do chão até `stop()`. */
  sit(height) {
    this.gesture = { name: 'sentar', t: 0, height };
  }

  stop() {
    this.gesture = null;
  }

  animate(dt) {
    this.time += dt;
    const { hips, spine, head, legs, arms, swing, wings } = this.rig;
    const t = this.time;
    const run = smoothstep(this.speed, 3.4, 5.6);
    const go = Math.min(1, this.speed / 1.3);
    this.phase += dt * (3.4 + this.speed * 1.75) * go;
    const s = Math.sin(this.phase);

    legs.forEach((leg, i) => {
      const k = i ? -1 : 1;
      const stride = s * k;
      const lifting = Math.max(0, Math.cos(this.phase) * k); // o pé que vai no ar dobra o joelho
      leg.hip.rotation.set(-stride * go * (0.5 + run * 0.32), 0, 0);
      leg.knee.rotation.x = go * (0.12 + lifting * (0.75 + run * 0.65));
      leg.foot.rotation.x = -go * lifting * 0.15;
    });
    arms.forEach((arm, i) => {
      const k = i ? 1 : -1;
      arm.shoulder.rotation.set(-s * k * go * (0.5 + run * 0.35), 0, arm.side * (0.13 + run * 0.07 + Math.sin(t * 1.7) * 0.012));
      arm.elbow.rotation.x = -0.16 - go * 0.22 - run * 1.0;
      arm.hand.rotation.set(0, 0, 0);
    });
    hips.position.y = this.baseY - go * 0.012 + Math.abs(Math.cos(this.phase)) * go * (0.022 + run * 0.03);
    hips.position.x = go ? 0 : Math.sin(t * 0.7) * 0.004;
    hips.rotation.set(run * 0.13, s * go * 0.08, 0);
    spine.rotation.set(Math.sin(t * 1.7) * 0.008, -s * go * 0.15, 0);
    head.rotation.set(-run * 0.09, s * go * 0.07, Math.sin(t * 0.8) * 0.022 * (1 - go));
    const lag = -go * 0.18 - run * 0.5;
    for (const { part, amount } of swing) part.rotation.set(-lag * amount * 2 + Math.sin(this.phase * 2) * go * amount * 0.35, 0, s * go * amount * 0.5 + Math.sin(t * 1.3) * amount * 0.08);
    for (const { part, side } of wings) part.rotation.y = side * (0.45 + Math.sin(t * (3 + go * 9)) * (0.12 + go * 0.2));
    const blink = t % 3.9 < 0.12 ? 0.1 : 1;
    for (const eye of this.eyes) eye.scale.y = blink;
    if (this.gesture) this.act(dt);
  }

  act(dt) {
    const { hips, spine, head, legs, arms } = this.rig;
    const g = this.gesture;
    const [left, right] = arms;
    g.t += dt;
    if (g.name === 'pescar') {
      right.shoulder.rotation.x = -0.95 + Math.sin(this.time * 1.5) * 0.03;
      right.elbow.rotation.x = -0.5;
      left.shoulder.rotation.set(-0.85, 0, 0.25);
      left.elbow.rotation.x = -0.8;
      return;
    }
    if (g.name === 'sentar') {
      const k = Math.min(1, g.t * 4);
      hips.position.y = THREE.MathUtils.lerp(this.baseY, g.height / this.rig.m.height + 0.085, k);
      legs.forEach((leg, i) => {
        leg.hip.rotation.set(-1.45 * k, 0, leg.side * 0.06);
        leg.knee.rotation.x = (1.35 + Math.sin(this.time * 1.4 + i * 2) * 0.06) * k;
      });
      for (const arm of arms) {
        arm.shoulder.rotation.set(-0.5 * k, 0, arm.side * 0.1);
        arm.elbow.rotation.x = -0.65 * k;
      }
      // A saia acompanha as pernas em vez de atravessar o assento
      for (const { part } of this.rig.swing) if (part.parent === hips) part.rotation.x = -1.05 * k;
      return;
    }
    const length = GESTURES[g.name];
    if (g.t > length) return this.stop();
    const k = Math.min(1, Math.sin((g.t / length) * Math.PI) * 1.6);
    if (g.name === 'acenar') {
      right.shoulder.rotation.z = 0.13 + k * 2.3;
      right.elbow.rotation.set(0, 0, k * (0.45 + Math.sin(g.t * 13) * 0.35));
      head.rotation.z = -k * 0.1;
      return;
    }
    if (g.name === 'vaidade') {
      // Mãos na cintura e um meneio, para se ver a roupa
      for (const arm of arms) {
        arm.shoulder.rotation.set(0, 0, arm.side * (0.13 + k * 0.72));
        arm.elbow.rotation.set(0, 0, -arm.side * k * 1.5);
      }
      spine.rotation.y = Math.sin(g.t * 3) * 0.3 * k;
      head.rotation.z = Math.sin(g.t * 3) * 0.1 * k;
      return;
    }
    // Agachar
    hips.position.y -= 0.24 * k;
    hips.rotation.x = 0.35 * k;
    legs.forEach((leg, i) => {
      leg.hip.rotation.x = -(i ? 1.15 : 1.5) * k;
      leg.knee.rotation.x = (i ? 1.75 : 1.65) * k;
      leg.foot.rotation.x = (i ? -0.55 : -0.3) * k;
    });
    head.rotation.x = -0.15 * k;
    right.shoulder.rotation.x = -k * (0.95 + (g.name === 'mimo' ? Math.sin(g.t * 10) * 0.18 : 0));
    right.elbow.rotation.x = -0.25;
    left.shoulder.rotation.x = -0.6 * k;
    left.elbow.rotation.x = -0.9 * k;
  }
}
