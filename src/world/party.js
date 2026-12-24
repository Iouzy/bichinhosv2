import * as THREE from 'three';
import { Builder } from './builder.js';
import { PLACES } from './layout.js';
import { solidMaterial } from './materials.js';

const COLORS = ['#f2545b', '#ffc53d', '#3f8fd6', '#46a758', '#f06aa8'];
const CANDLES = 7;

/** A mesa dos dias especiais, na praça: bolo com velas, balões e prendas. Só aparece quando há festa. */
export function createParty(terrain, colliders) {
  const x = PLACES.praca.x - 1.4;
  const z = PLACES.praca.z + 5.1;
  const y = terrain.groundHeightAt(x, z);
  const group = new THREE.Group();
  group.name = 'dia-especial';
  group.position.set(x, y, z);
  group.visible = false;
  const solid = solidMaterial({ snowy: false });
  solid.side = THREE.DoubleSide;

  const b = new Builder();
  b.cylinder(0.92, 0.92, 0.07, '#fff4e2', { y: 0.72, sides: 36 });
  // A toalha cai em pregas até quase ao chão.
  b.lathe([[0.92, 0.75], [0.97, 0.6], [1.0, 0.3], [1.06, 0.1]], '#f7c9d2', { top: '#fff4e2' });
  b.cylinder(0.5, 0.52, 0.05, '#e8f1f0', { y: 0.78, sides: 32 });
  b.cylinder(0.42, 0.42, 0.24, '#8a5a3a', { y: 0.92, sides: 32, top: '#a56d48' });
  b.cylinder(0.44, 0.44, 0.09, '#fff4e2', { y: 1.07, sides: 32 });
  b.cylinder(0.27, 0.27, 0.2, '#8a5a3a', { y: 1.21, sides: 28, top: '#a56d48' });
  b.cylinder(0.29, 0.29, 0.07, '#f7a8b8', { y: 1.33, sides: 28 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    b.ball(0.05, '#fff9ee', { x: Math.cos(a) * 0.42, y: 1.03, z: Math.sin(a) * 0.42, sides: 10 });
    b.ball(0.045, '#e8506a', { x: Math.cos(a) * 0.36, y: 1.14, z: Math.sin(a) * 0.36, sides: 10 });
  }
  const wicks = [];
  for (let i = 0; i < CANDLES; i++) {
    const a = (i / (CANDLES - 1)) * Math.PI * 2;
    const r = i === CANDLES - 1 ? 0 : 0.19;
    const at = [Math.cos(a) * r, Math.sin(a) * r];
    b.cylinder(0.018, 0.018, 0.17, COLORS[i % COLORS.length], { x: at[0], y: 1.44, z: at[1], sides: 10 });
    wicks.push(at);
  }
  for (const [px, pz, s, color, tie] of [[1.35, 0.35, 0.44, '#3f8fd6', '#fff4e2'], [1.15, 0.95, 0.3, '#ffc53d', '#e8506a'], [-1.3, 0.75, 0.36, '#46a758', '#ffe58a']]) {
    b.box(s, s, s, color, { x: px, y: s / 2, z: pz, ry: px });
    b.box(s * 1.03, s * 1.03, s * 0.2, tie, { x: px, y: s / 2, z: pz, ry: px });
    b.box(s * 0.2, s * 1.03, s * 1.03, tie, { x: px, y: s / 2, z: pz, ry: px });
  }
  group.add(b.build(solid));

  const flame = new THREE.SphereGeometry(0.03, 10, 8).scale(1, 1.9, 1);
  const fire = new THREE.InstancedMesh(flame, new THREE.MeshBasicMaterial({ color: '#ffd98a', toneMapped: false }), CANDLES);
  const dummy = new THREE.Object3D();
  wicks.forEach(([px, pz], i) => {
    dummy.position.set(px, 1.575, pz);
    dummy.updateMatrix();
    fire.setMatrixAt(i, dummy.matrix);
  });
  group.add(fire);

  // Dois molhos de balões, presos às prendas, que balançam ao vento.
  const bunches = [[1.35, 0.35], [-1.3, 0.75]].map(([px, pz], k) => {
    const c = new Builder();
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26 + k;
      const top = [Math.cos(a) * 0.42, 2.35 + (i % 3) * 0.28, Math.sin(a) * 0.42];
      c.add(new THREE.SphereGeometry(0.25, 22, 16).scale(1, 1.2, 1), COLORS[(i + k * 2) % COLORS.length], { x: top[0], y: top[1], z: top[2] });
      c.add(new THREE.ConeGeometry(0.04, 0.06, 10), COLORS[(i + k * 2) % COLORS.length], { x: top[0], y: top[1] - 0.32, z: top[2] });
      c.tube([[0, 0.4, 0], [top[0] * 0.5, 1.3, top[2] * 0.5], [top[0], top[1] - 0.33, top[2]]], 0.007, '#fff4e2');
    }
    const part = c.build(solid);
    part.position.set(px, 0, pz);
    group.add(part);
    return part;
  });

  const collider = { x, z, r: 1.05, off: true };
  colliders.push(collider);
  return {
    group,
    cake: { x, y, z },
    get shown() { return group.visible; },
    show(on, lit) {
      group.visible = on;
      collider.off = !on;
      fire.visible = lit;
    },
    blow: () => (fire.visible = false),
    update(time) {
      if (!group.visible) return;
      bunches.forEach((part, i) => part.rotation.set(Math.sin(time * 0.9 + i * 2) * 0.05, 0, Math.sin(time * 1.2 + i) * 0.06));
      fire.scale.y = 1 + Math.sin(time * 11) * 0.012;
    },
  };
}
