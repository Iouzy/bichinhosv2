import * as THREE from 'three';
import { merge, paint } from './builder.js';
import { BIOMES, FRESH_LEVEL, PLACES } from './layout.js';
import { plantMaterial, solidMaterial } from './materials.js';

const palette = (...list) => list.map((hex) => new THREE.Color(hex));
const SIGHT = 38; // mais longe do que isto, os animais pequenos nem se veem
const spring = (s) => 1 - s.summer - s.autumn - s.winter;

function fern() {
  const parts = [];
  for (let n = 0; n < 8; n++) {
    const width = 0.17;
    const frond = new THREE.PlaneGeometry(width, 0.95, 2, 4).translate(0, 0.475, 0);
    const position = frond.attributes.position;
    for (let i = 0; i < position.count; i++) {
      const t = position.getY(i) / 0.95;
      const side = position.getX(i) / (width / 2);
      // Folha em arco: larga a meio, em bico na ponta e dobrada pela nervura.
      position.setXYZ(i, side * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.15)) * width, Math.sin(t * 2.1) * 0.5 - Math.abs(side) * 0.03, t * 0.72);
    }
    frond.computeVertexNormals();
    parts.push(paint(frond.rotateY(n * 0.785 + (n % 2) * 0.2), '#2f7a45', '#8ccf5e'));
  }
  const geometry = merge(parts);
  // Normais viradas para cima e para fora, para o tufo apanhar luz por igual.
  const { position, normal } = geometry.attributes;
  const v = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) normal.setXYZ(i, ...v.set(position.getX(i), 0.7, position.getZ(i)).normalize());
  return geometry;
}

function glowcaps() {
  const parts = [];
  for (const [x, z, h, r] of [[0, 0, 0.3, 0.15], [0.17, 0.08, 0.2, 0.1], [-0.12, 0.14, 0.15, 0.08], [0.03, -0.17, 0.12, 0.07]]) {
    parts.push(paint(new THREE.CylinderGeometry(r * 0.16, r * 0.24, h, 6, 1, true).translate(x, h / 2, z), '#d9f7f0'));
    parts.push(paint(new THREE.SphereGeometry(r, 10, 5, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(1, 0.85, 1).translate(x, h - r * 0.1, z), '#8ff5e0', '#3bb7c9'));
  }
  return merge(parts);
}

/** Pétalas ou folhas caídas, em roda de uma árvore. */
function litter(rng, count, size) {
  const parts = [];
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const r = 0.5 + Math.sqrt(rng()) * 2;
    const leaf = new THREE.CircleGeometry(size * (0.7 + rng() * 0.6), 5).scale(0.6, 1, 1).rotateX(-Math.PI / 2 + (rng() - 0.5) * 0.7);
    const shade = new THREE.Color().setScalar(0.72 + rng() * 0.28);
    parts.push(paint(leaf.rotateY(rng() * 6).translate(Math.cos(a) * r, 0.12 + rng() * 0.16, Math.sin(a) * r), shade));
  }
  const geometry = merge(parts);
  const { normal } = geometry.attributes;
  for (let i = 0; i < normal.count; i++) normal.setXYZ(i, 0, 1, 0);
  return geometry;
}

function cup(height, petals, open, stem) {
  const parts = [paint(new THREE.CylinderGeometry(0.014, 0.018, height, 4, 1, true).translate(0, height / 2, 0), stem)];
  for (let i = 0; i < petals; i++) {
    const petal = new THREE.CircleGeometry(0.085, 6).scale(0.68, 1.15, 1).translate(0, 0.08, 0).rotateX(open).translate(0, 0, 0.045);
    parts.push(paint(petal.rotateY((i / petals) * Math.PI * 2).translate(0, height, 0), '#d8d8d8', '#ffffff'));
  }
  for (const side of [-1, 1]) {
    const leaf = new THREE.CircleGeometry(0.13, 6).scale(0.24, 1.2, 1).translate(0, 0.14, 0).rotateX(0.4).rotateY(side * 1.4);
    parts.push(paint(leaf, stem, '#8cc65c'));
  }
  return merge(parts);
}

function sunflower() {
  const parts = [paint(new THREE.CylinderGeometry(0.025, 0.035, 1.45, 5, 1, true).translate(0, 0.72, 0), '#5c9440', '#7db551')];
  const head = [];
  for (let i = 0; i < 26; i++) {
    const inner = i % 2;
    const petal = new THREE.CircleGeometry(0.11, 5).scale(0.42, 1.1, 1).translate(0, 0.25 - inner * 0.02, inner * 0.015);
    head.push(paint(petal.rotateZ((i / 26) * Math.PI * 2), inner ? '#ffb52e' : '#ffd23e'));
  }
  head.push(paint(new THREE.SphereGeometry(0.17, 12, 6).scale(1, 1, 0.35), '#6b4128', '#8a5a34'));
  for (const part of head) parts.push(part.rotateX(-0.25).translate(0, 1.48, 0.06));
  for (const [y, turn] of [[0.45, 0.4], [0.72, 2.7], [0.95, 4.6]]) {
    parts.push(paint(new THREE.CircleGeometry(0.17, 6).scale(0.6, 1, 1).translate(0, 0.17, 0).rotateX(1.1).rotateY(turn).translate(0, y, 0), '#5c9440', '#86c157'));
  }
  return merge(parts);
}

function frog() {
  const parts = [paint(new THREE.SphereGeometry(0.15, 14, 9).scale(1, 0.72, 1.15).translate(0, 0.11, 0), '#eef7b0', '#7fd348')];
  for (const side of [-1, 1]) {
    parts.push(paint(new THREE.SphereGeometry(0.052, 10, 7).translate(side * 0.075, 0.225, 0.07), '#7fd348'));
    parts.push(paint(new THREE.SphereGeometry(0.034, 8, 6).translate(side * 0.085, 0.235, 0.105), '#2b2326'));
    parts.push(paint(new THREE.SphereGeometry(0.012, 6, 4).translate(side * 0.078, 0.25, 0.134), '#ffffff'));
    parts.push(paint(new THREE.SphereGeometry(0.085, 10, 6).scale(0.75, 0.6, 1.3).translate(side * 0.14, 0.055, -0.05), '#62b83d'));
    parts.push(paint(new THREE.SphereGeometry(0.04, 8, 5).scale(1, 0.45, 1.5).translate(side * 0.1, 0.02, 0.15), '#6cc257'));
    parts.push(paint(new THREE.SphereGeometry(0.022, 6, 4).scale(1, 0.6, 0.5).translate(side * 0.1, 0.13, 0.145), '#ff9fae'));
  }
  return merge(parts);
}

function fish() {
  const body = paint(new THREE.SphereGeometry(0.13, 12, 8).scale(0.6, 0.9, 1.7), '#fff0d8', '#ff8a4c');
  const tail = paint(new THREE.CircleGeometry(0.12, 3, Math.PI / 2 - 0.7, 1.4).rotateY(Math.PI / 2).rotateX(-Math.PI / 2).translate(0, 0, -0.17), '#ffb27a');
  const fin = paint(new THREE.CircleGeometry(0.09, 4, 0.3, 1.9).rotateY(Math.PI / 2).translate(0, 0.08, 0), '#ffb27a');
  const eyes = [-1, 1].map((side) => paint(new THREE.SphereGeometry(0.02, 6, 5).translate(side * 0.055, 0.03, 0.14), '#2b2326'));
  return merge([body, tail, fin, ...eyes]);
}

function squirrel() {
  const fur = '#b5562c';
  const parts = [
    paint(new THREE.SphereGeometry(0.13, 12, 8).scale(0.85, 0.95, 1.25).translate(0, 0.15, 0), '#f3dcc0', fur),
    paint(new THREE.SphereGeometry(0.1, 12, 8).translate(0, 0.29, 0.13), '#f0cfae', fur),
    paint(new THREE.SphereGeometry(0.018, 6, 4).translate(0, 0.275, 0.228), '#3a2a2a'),
    // A cauda sobe pelas costas e enrola na ponta.
    ...[[0.14, -0.17, 0.07], [0.24, -0.24, 0.09], [0.36, -0.26, 0.105], [0.48, -0.22, 0.1], [0.55, -0.13, 0.075]].map(([y, z, r], i) =>
      paint(new THREE.SphereGeometry(r, 10, 7).translate(0, y, z), i > 2 ? '#e08a4e' : '#c96a38'),
    ),
  ];
  for (const side of [-1, 1]) {
    parts.push(paint(new THREE.ConeGeometry(0.032, 0.1, 6).translate(side * 0.055, 0.4, 0.11), fur));
    parts.push(paint(new THREE.SphereGeometry(0.02, 8, 5).translate(side * 0.06, 0.31, 0.2), '#2b2326'));
    parts.push(paint(new THREE.SphereGeometry(0.03, 8, 5).scale(1, 0.7, 1.4).translate(side * 0.065, 0.02, 0.09), '#8f4324'));
    parts.push(paint(new THREE.SphereGeometry(0.055, 8, 5).scale(0.8, 0.9, 1.3).translate(side * 0.09, 0.06, -0.06), fur));
  }
  return merge(parts);
}

/** O que cresce e mexe em cada bosque: fetos, cogumelos de luz, flores da época, rãs, peixes e esquilos. */
export function createWoodlife(terrain, flora, isWater, rng) {
  const group = new THREE.Group();
  group.name = 'bosques';
  const { scatter, free, plant, spots } = flora;
  const { biomeAt, slopeAt } = terrain;
  const petals = plantMaterial({ sway: 0.1, greenStems: true });
  const flat = plantMaterial({ sway: 0 });
  const fixed = { shadow: false, sink: 0.02 };
  const inside = (biome, margin = 0.1) => (s) => biomeAt(s.x, s.z) === biome && s.y > 1.8 && slopeAt(s.x, s.z) < 0.7 && free(s.x, s.z, margin);

  plant(fern(), petals, scatter(3.1, (s) => inside('pinhal', 0.5)(s) && rng() < 0.55, BIOMES.pinhal), {
    ...fixed, reach: 60, colors: palette('#ffffff', '#d9f2c8', '#c4e8d2'),
  });

  const glow = solidMaterial();
  glow.emissive.set('#3fe0d0');
  const caps = scatter(4.4, (s) => inside('pinhal', 0.2)(s) && rng() < 0.4, { ...PLACES.clareira, r: 24 });
  plant(glowcaps(), glow, caps, { ...fixed, reach: 60 });

  const under = (trees) => trees.map((s) => ({ ...s, turn: s.turn + 1 }));
  plant(litter(rng, 34, 0.09), flat, under(spots.cherries), { ...fixed, sink: 0, reach: 60, colors: palette('#ffb3cf', '#ffd2e2', '#ff9cc2'), when: (s) => s.winter < 0.4 });
  plant(litter(rng, 34, 0.15), flat, under(spots.maples), { ...fixed, sink: 0, reach: 60, colors: palette('#f08a2c', '#e2562b', '#f7b733'), when: (s) => s.winter < 0.4 });
  plant(litter(rng, 30, 0.15), flat, under(spots.oaks), { ...fixed, sink: 0, reach: 50, colors: palette('#e39a35', '#c9772b', '#f0bb4a'), when: (s) => s.autumn > 0.5 });

  // Flores que só se veem na sua estação, em manchas.
  const patch = (s, phase, dense) => Math.sin(s.x * 0.19 + phase) + Math.sin(s.z * 0.22 - phase) > dense;
  const field = (phase, dense, odds) => (s) => patch(s, phase, dense) && inside('prado', 0.4)(s) && s.y < 11 && rng() < odds;
  const cups = cup(0.36, 6, 0.18, '#5f9f45');
  plant(cups, petals, scatter(1.2, field(1.1, 1.35, 0.7)), {
    ...fixed, reach: 55, colors: palette('#ff5d73', '#ffd84a', '#ff9f43', '#c86fe0'), when: (s) => spring(s) > 0.5,
  });
  plant(sunflower(), petals, scatter(1.7, field(3.4, 1.5, 0.6)), { ...fixed, reach: 70, when: (s) => s.summer > 0.5 });
  plant(cup(0.13, 6, 0.45, '#5f9f45'), petals, scatter(1.1, field(5.2, 1.3, 0.6)), {
    ...fixed, reach: 45, colors: palette('#8b5cf0', '#b48cff', '#ffc933'), when: (s) => s.winter > 0.5,
  });

  const skin = solidMaterial({ snowy: false });
  skin.side = THREE.DoubleSide;
  const animals = (geometry, count) => {
    const mesh = new THREE.InstancedMesh(geometry, skin, count);
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    group.add(mesh);
    return mesh;
  };
  // Água à vista de uma ponta à outra do salto, para nenhuma rã atravessar o passadiço.
  const clear = (a, b) => [0, 0.2, 0.4, 0.6, 0.8, 1].every((t) => isWater(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t));
  const pads = spots.pads.filter((p) => clear(p, p));
  const dummy = new THREE.Object3D();
  dummy.rotation.order = 'YXZ';
  const place = (mesh, i, x, y, z, yaw, pitch, scale) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(pitch, yaw, 0);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.instanceMatrix.needsUpdate = true;
  };

  const frogMesh = animals(frog(), Math.min(6, pads.length >> 1));
  const frogs = Array.from({ length: frogMesh.count }, (_, i) => {
    const pad = pads[Math.floor((i / frogMesh.count) * pads.length)];
    return { from: pad, to: pad, t: 1, wait: rng() * 6, yaw: rng() * 6 };
  });
  const fishMesh = animals(fish(), 3);
  const school = Array.from({ length: 3 }, () => ({ t: 1, wait: 1 + rng() * 7, x: 0, z: 0, yaw: 0 }));
  const homes = [...spots.maples.slice(0, 40).filter((_, i) => i % 9 === 4), ...spots.oaks.filter((_, i) => i % 24 === 5)].slice(0, 9);
  const squirrelMesh = animals(squirrel(), homes.length);
  const squirrels = homes.map((tree) => ({ tree, angle: rng() * 6, up: 0, goal: 0, rest: rng() * 3, turn: 1 }));

  const lake = PLACES.lagoa;

  function updateFrogs(dt, player) {
    frogs.forEach((f, i) => {
      f.wait -= dt * (Math.hypot(f.to.x - player.x, f.to.z - player.z) < 4 ? 6 : 1);
      if (f.t >= 1 && f.wait < 0) {
        const near = pads.filter((p) => {
          const d = Math.hypot(p.x - f.to.x, p.z - f.to.z);
          return d > 0.5 && d < 3.6 && clear(p, f.to) && !frogs.some((other) => other !== f && other.to === p);
        });
        f.wait = 2 + rng() * 6;
        if (near.length) {
          f.from = f.to;
          f.to = near[Math.floor(rng() * near.length)];
          f.t = 0;
          f.yaw = Math.atan2(f.to.x - f.from.x, f.to.z - f.from.z);
        }
      }
      f.t = Math.min(1, f.t + dt * 1.9);
      const lift = Math.sin(f.t * Math.PI);
      const y = FRESH_LEVEL + 0.05 + lift * 0.75;
      place(frogMesh, i, f.from.x + (f.to.x - f.from.x) * f.t, y, f.from.z + (f.to.z - f.from.z) * f.t, f.yaw, f.t < 1 ? (f.t - 0.5) * 0.9 : 0, 1.15);
    });
  }

  function updateFish(dt) {
    school.forEach((f, i) => {
      f.wait -= dt;
      if (f.t >= 1 && f.wait < 0) {
        const a = rng() * Math.PI * 2;
        f.x = lake.x + Math.cos(a) * rng() * 5;
        f.z = lake.z + Math.sin(a) * rng() * 5;
        f.yaw = rng() * Math.PI * 2;
        f.t = 0;
        f.wait = 3 + rng() * 8;
      }
      f.t = Math.min(1, f.t + dt * 1.05);
      const along = (f.t - 0.5) * 1.8;
      const y = FRESH_LEVEL - 0.35 + Math.sin(f.t * Math.PI) * 1.35;
      place(fishMesh, i, f.x + Math.sin(f.yaw) * along, y, f.z + Math.cos(f.yaw) * along, f.yaw, (f.t - 0.5) * 2.3, f.t < 1 ? 1.4 : 0);
    });
  }

  function updateSquirrels(dt, player, time) {
    let drawn = 0;
    squirrels.forEach((q, i) => {
      const { tree } = q;
      const away = Math.hypot(tree.x - player.x, tree.z - player.z);
      if (away > SIGHT) return;
      const scared = away < 5.5;
      q.up = THREE.MathUtils.clamp(q.up + dt * (scared ? 1.1 : -0.45), 0, 1);
      q.rest -= dt;
      if (q.rest < 0) {
        q.rest = 1.2 + rng() * 3;
        q.goal = rng() < 0.6 ? 0.8 : 0;
        q.turn = rng() < 0.5 ? -1 : 1;
      }
      // Trepa em espiral quando alguém se chega; cá em baixo anda aos saltinhos à volta do tronco.
      const climbing = q.up > 0.02;
      const running = climbing ? (q.up < 1 ? 2.2 : 0) : q.goal;
      q.angle += dt * running * q.turn;
      const r = (climbing ? 0.3 : 1) * tree.s;
      const hop = !climbing && running ? Math.abs(Math.sin(time * 9 + i)) * 0.1 : 0;
      const x = tree.x + Math.cos(q.angle) * r;
      const z = tree.z + Math.sin(q.angle) * r;
      const y = climbing ? tree.y + 0.15 + q.up * 2.5 * tree.s : terrain.groundHeightAt(x, z) + hop;
      const yaw = climbing ? Math.atan2(tree.x - x, tree.z - z) : -q.angle + (q.turn > 0 ? 0 : Math.PI);
      place(squirrelMesh, drawn++, x, y, z, yaw, climbing ? (scared ? -1.5 : 1.5) : 0, 1.25);
    });
    squirrelMesh.count = drawn;
  }

  function update(dt, time, season, player, night, wet) {
    glow.emissiveIntensity = night * (0.75 + Math.sin(time * 1.4) * 0.15);
    const awake = season.winter < 0.5;
    const nearLake = Math.hypot(player.x - lake.x, player.z - lake.z) < SIGHT;
    frogMesh.visible = fishMesh.visible = awake && nearLake;
    squirrelMesh.visible = awake && night < 0.6 && wet < 0.4;
    if (frogMesh.visible) {
      updateFrogs(dt, player);
      updateFish(dt);
    }
    if (squirrelMesh.visible) updateSquirrels(dt, player, time);
  }

  function setShadows(on) {
    for (const mesh of [frogMesh, fishMesh, squirrelMesh]) mesh.castShadow = on;
  }

  return { group, update, setShadows };
}
