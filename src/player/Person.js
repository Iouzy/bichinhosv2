import * as THREE from 'three';

export const HAIR_STYLES = { curto: 'Curto', carrapito: 'Carrapito', trancas: 'Tranças', caracois: 'Caracóis' };
export const HATS = { nenhum: 'Sem chapéu', palha: 'Chapéu de palha', gorro: 'Gorro' };
export const DEFAULT_LOOK = { skin: '#e8b48c', hair: '#5a2e23', hairStyle: 'carrapito', coat: '#ffb627', trousers: '#2b5a72', boots: '#d8454c', hat: 'nenhum', hatColor: '#d8454c' };

const mat = (color, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness });
const ball = (r, w = 20, h = 14) => new THREE.SphereGeometry(r, w, h);

function mesh(geo, material, parent, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  parent.add(m);
  return m;
}

/** Sólido de revolução a partir de pares [raio, altura]. */
const lathe = (pts) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(24), 28);

function limb(parent, x, y, length, radius, material) {
  const joint = new THREE.Group();
  joint.position.set(x, y, 0);
  parent.add(joint);
  mesh(new THREE.CapsuleGeometry(radius, length - radius, 6, 14), material, joint, 0, -length / 2, 0);
  return joint;
}

function buildHair(head, look, hair) {
  const cap = mesh(new THREE.SphereGeometry(0.285, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.56), hair, head, 0, 0.03, -0.025);
  cap.rotation.x = -0.32;
  for (const [x, s] of [[-0.13, 1], [0.02, 1.15], [0.15, 0.9]]) {
    const lock = mesh(ball(0.095 * s), hair, head, x, 0.205, 0.185);
    lock.scale.set(1.2, 0.62, 0.6);
    lock.rotation.z = -x * 2;
  }
  const tails = [];
  if (look.hairStyle === 'carrapito') mesh(ball(0.125), hair, head, 0, 0.33, -0.1);
  if (look.hairStyle === 'caracois') {
    for (let i = 0; i < 15; i++) {
      const a = (i / 15) * Math.PI * 2;
      const low = i % 2;
      if (Math.cos(a) > 0.45 && low) continue; // deixa a cara livre
      mesh(ball(0.1), hair, head, Math.sin(a) * 0.235, low ? 0.02 : 0.19, Math.cos(a) * 0.2 - 0.05);
    }
    mesh(ball(0.14), hair, head, 0, 0.27, -0.03);
  }
  if (look.hairStyle === 'trancas') {
    for (const side of [-1, 1]) {
      const tail = new THREE.Group();
      tail.position.set(side * 0.25, -0.04, -0.05);
      head.add(tail);
      for (let i = 0; i < 4; i++) mesh(ball(0.066 - i * 0.008), hair, tail, side * i * 0.012, -i * 0.085, 0);
      tails.push(tail);
    }
  }
  return tails;
}

function buildHat(head, look) {
  if (look.hat === 'palha') {
    const straw = mat('#e9c46a');
    mesh(lathe([[0.001, 0.2], [0.16, 0.19], [0.215, 0.1], [0.23, 0.0], [0.42, -0.035], [0.43, -0.05], [0.22, -0.02]]), straw, head, 0, 0.17, -0.02).rotation.x = -0.12;
    mesh(new THREE.TorusGeometry(0.227, 0.022, 8, 32).rotateX(Math.PI / 2), mat(look.hatColor), head, 0, 0.2, -0.025).rotation.x = -0.12;
  } else if (look.hat === 'gorro') {
    const wool = mat(look.hatColor, 1);
    mesh(new THREE.SphereGeometry(0.31, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), wool, head, 0, 0.08, -0.03).rotation.x = -0.2;
    mesh(new THREE.TorusGeometry(0.29, 0.045, 10, 32).rotateX(Math.PI / 2), wool, head, 0, 0.09, -0.03).rotation.x = -0.2;
    mesh(ball(0.075), mat('#fff4e2', 1), head, 0, 0.4, -0.09);
  }
}

/** Uma pessoa da ilha: cabeça grande, casaco comprido e galochas. Olha para +Z. */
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
    this.look = { ...DEFAULT_LOOK, ...look };
    this.dispose();
    this.object.clear();
    this.build();
  }

  dispose() {
    this.object.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
  }

  build() {
    const { look } = this;
    const skin = mat(look.skin, 0.7);
    const coat = mat(look.coat);
    const trousers = mat(look.trousers);
    const boots = mat(look.boots, 0.35);
    const trim = mat('#fff4e2');

    const body = (this.body = new THREE.Group());
    body.position.y = 0.42;
    this.object.add(body);

    this.legs = [-0.095, 0.095].map((x) => {
      const leg = limb(body, x, 0.02, 0.3, 0.068, trousers);
      mesh(new THREE.CapsuleGeometry(0.082, 0.1, 6, 14), boots, leg, 0, -0.27, 0);
      mesh(ball(0.088), boots, leg, 0, -0.355, 0.05).scale.set(0.95, 0.66, 1.4);
      return leg;
    });

    mesh(lathe([[0.001, -0.08], [0.2, -0.08], [0.225, -0.05], [0.19, 0.12], [0.145, 0.3], [0.085, 0.37], [0.001, 0.38]]), coat, body);
    mesh(new THREE.TorusGeometry(0.216, 0.016, 8, 32).rotateX(Math.PI / 2), trim, body, 0, -0.055, 0);
    for (const y of [0.05, 0.15, 0.25]) mesh(ball(0.018, 10, 8), trim, body, 0, y, 0.213 - y * 0.24);
    const scarf = mat(look.boots, 1);
    mesh(new THREE.TorusGeometry(0.095, 0.045, 10, 24).rotateX(Math.PI / 2), scarf, body, 0, 0.355, 0);

    this.arms = [-1, 1].map((side) => {
      const arm = limb(body, side * 0.15, 0.3, 0.27, 0.056, coat);
      mesh(ball(0.056), skin, arm, 0, -0.29, 0);
      arm.userData.side = side;
      return arm;
    });

    const head = (this.head = new THREE.Group());
    head.position.y = 0.62;
    body.add(head);
    mesh(ball(0.27, 32, 24), skin, head).scale.set(1.02, 0.94, 0.95);
    for (const side of [-1, 1]) mesh(ball(0.055), skin, head, side * 0.27, -0.03, 0);
    mesh(ball(0.026, 10, 8), skin, head, 0, -0.045, 0.262);

    const ink = mat('#23272f', 0.25);
    this.eyes = [-1, 1].map((side) => {
      const eye = new THREE.Group();
      eye.position.set(side * 0.095, 0.005, 0.238);
      eye.rotation.y = side * 0.36;
      head.add(eye);
      mesh(ball(0.034, 14, 10), ink, eye).scale.set(0.82, 1.2, 0.4);
      mesh(ball(0.011, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff' }), eye, 0.009, 0.016, 0.013);
      return eye;
    });
    const cheek = mat('#ef7d6c', 1);
    cheek.transparent = true;
    cheek.opacity = 0.45;
    for (const side of [-1, 1]) {
      const c = mesh(ball(0.042, 14, 10), cheek, head, side * 0.158, -0.072, 0.196);
      c.scale.set(1, 0.65, 0.25);
      c.rotation.y = side * 0.68;
      c.castShadow = false;
    }
    mesh(new THREE.TorusGeometry(0.04, 0.0085, 8, 16, Math.PI * 0.8), mat('#8a3b36'), head, 0, -0.082, 0.243).rotation.set(0.25, 0, Math.PI * 1.1);

    this.tails = buildHair(head, look, mat(look.hair));
    buildHat(head, look);
  }

  /** Gestos: `mimo`, `apanhar`, `acenar`, `pescar` (este fica até `stop()`). */
  play(name) {
    this.gesture = { name, t: 0 };
  }

  stop() {
    this.gesture = null;
  }

  animate(dt) {
    this.time += dt;
    const run = THREE.MathUtils.smoothstep(this.speed, 3, 5.5);
    const moving = Math.min(1, this.speed / 1.2);
    this.phase += dt * (4 + this.speed * 2.1) * moving;
    const swing = Math.sin(this.phase);
    const amp = moving * (0.55 + run * 0.45);

    this.legs[0].rotation.x = swing * amp;
    this.legs[1].rotation.x = -swing * amp;
    this.arms.forEach((arm, i) => {
      arm.rotation.x = (i ? swing : -swing) * amp * 0.9 - run * 0.35;
      arm.rotation.z = arm.userData.side * (0.2 + Math.sin(this.time * 1.8) * 0.03);
    });
    this.body.position.y = 0.42 + Math.abs(Math.cos(this.phase)) * 0.045 * moving;
    this.body.rotation.x = run * 0.16;
    this.body.scale.y = 1 + Math.sin(this.time * 2.2) * 0.008;
    this.head.rotation.set(-run * 0.1, 0, Math.sin(this.time * 0.9) * 0.03);
    for (const tail of this.tails) tail.rotation.x = -swing * 0.2 * moving - run * 0.6;
    const blink = this.time % 3.7 < 0.13 ? 0.1 : 1;
    for (const eye of this.eyes) eye.scale.y = blink;
    if (this.gesture) this.animateGesture(dt);
  }

  animateGesture(dt) {
    const g = this.gesture;
    g.t += dt;
    if (g.name === 'pescar') {
      this.arms[1].rotation.x = -1.25 + Math.sin(this.time * 1.5) * 0.04;
      this.arms[0].rotation.x = -0.9;
      this.arms[0].rotation.z = 0.35;
      return;
    }
    const length = g.name === 'mimo' ? 1.5 : g.name === 'acenar' ? 1.6 : 0.6;
    if (g.t > length) return this.stop();
    const k = Math.sin((g.t / length) * Math.PI) ** 0.6;
    if (g.name === 'acenar') {
      this.arms[1].rotation.z = k * (2.5 + Math.sin(g.t * 14) * 0.3);
      return;
    }
    // Agachar: dobra as pernas e inclina o corpo
    this.body.position.y -= 0.15 * k;
    this.body.rotation.x = 0.5 * k;
    this.legs[0].rotation.x = -1.1 * k;
    this.legs[1].rotation.x = 0.35 * k;
    this.head.rotation.x = -0.25 * k;
    this.arms[1].rotation.x = -k * (1.3 + (g.name === 'mimo' ? Math.sin(g.t * 11) * 0.22 : 0));
  }
}
