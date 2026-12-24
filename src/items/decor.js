import * as THREE from 'three';
import { bake } from '../player/bake.js';
import { APPLIANCES, REFIT, BUILD_APPLIANCES } from './appliances.js';
import { BUILD_FURNITURE, FURNITURE } from './furniture.js';
import { missing } from './ladders.js';
import { THICK, cell } from '../build/plan.js';
import { createPetHome } from '../world/village.js';
import { makeYarnBall } from '../quests/YarnTrail.js';

/** Coisas que se constroem e se põem onde se quiser. `r` é o raio que ocupam, ou `w` × `d` se forem retangulares, `wall` o que se encosta à parede e `special` o que só se faz na bancada do Xavier. */
export const DECOR = {
  caminha: { name: 'Caminha fofa', icon: '🛏️', cost: { madeira: 3, flor: 3 }, r: 0.6, text: 'Para uma sesta ao sol' },
  arranhador: { name: 'Arranhador', icon: '🐾', cost: { madeira: 4 }, r: 0.45, text: 'As unhas agradecem' },
  casota: { name: 'Casota', icon: '🏡', special: true, cost: { madeira: 8, concha: 2 }, r: 0.95, text: 'Um telhado só para bichos' },
  banco: { name: 'Banco', icon: '🪑', cost: { madeira: 4 }, r: 0.75, seat: { y: 0.5, z: 0 }, text: 'Para ver o mar' },
  lanterna: { name: 'Lanterna', icon: '🏮', special: true, cost: { madeira: 2, concha: 3 }, r: 0.3, text: 'Acende-se ao anoitecer' },
  vaso: { name: 'Vaso de flores', icon: '🪴', cost: { flor: 5 }, r: 0.35, text: 'Cor à porta de casa' },
  novelao: { name: 'Novelo gigante', icon: '🧶', special: true, cost: { novelo: 2, madeira: 2 }, r: 0.8, text: 'O orgulho da ilha' },
  ...FURNITURE,
};
for (const [type, d] of Object.entries(APPLIANCES)) DECOR[type] = { home: true, r: Math.hypot(d.w, d.d) / 2, ...d };
for (const [type, d] of Object.entries(REFIT)) DECOR[type] = { ...DECOR[type], ...d };

/** As casinhas dos bichos não se compram: chegam com eles. */
const PET_HOMES = { gatinho: ['gatinho', '🐱'], coelho: ['coelho', '🐰'], pato: ['pato', '🦆'], ourico: ['ouriço', '🦔'], cachorro: ['cachorro', '🐶'], ovelha: ['ovelha', '🐑'], lontra: ['lontra', '🦦'], coruja: ['coruja', '🦉'], raposa: ['raposa', '🦊'], tartaruga: ['tartaruga', '🐢'] };
for (const [id, [name, icon]] of Object.entries(PET_HOMES)) DECOR[`casinha:${id}`] = { name: `Casinha de ${name}`, icon, gift: true, cost: {}, r: 1.15, text: 'Um cantinho próprio, para o jardim' };

const mat = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });

function part(parent, geo, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

const BUILD = {
  ...BUILD_FURNITURE,
  ...BUILD_APPLIANCES,
  caminha(g) {
    part(g, new THREE.TorusGeometry(0.42, 0.15, 14, 32).rotateX(Math.PI / 2), mat('#2aa1a8'), 0, 0.15);
    part(g, new THREE.SphereGeometry(0.42, 24, 12).scale(1, 0.3, 1), mat('#fff1d6'), 0, 0.12);
  },
  arranhador(g) {
    part(g, new THREE.CylinderGeometry(0.4, 0.42, 0.08, 28), mat('#c98a4b'), 0, 0.04);
    const rope = mat('#e8cf9a', { roughness: 1 });
    for (let i = 0; i < 13; i++) part(g, new THREE.TorusGeometry(0.095, 0.036, 8, 20).rotateX(Math.PI / 2), rope, 0, 0.12 + i * 0.065);
    part(g, new THREE.CylinderGeometry(0.3, 0.27, 0.09, 28), mat('#f2545b'), 0, 0.98);
  },
  casota(g) {
    const wall = mat('#ffb627');
    part(g, new THREE.BoxGeometry(1.15, 0.8, 1.15), wall, 0, 0.4);
    const gable = new THREE.Shape([new THREE.Vector2(-0.575, 0), new THREE.Vector2(0.575, 0), new THREE.Vector2(0, 0.45)]);
    part(g, new THREE.ExtrudeGeometry(gable, { depth: 1.15, bevelEnabled: false }).translate(0, 0, -0.575), wall, 0, 0.8);
    for (const s of [-1, 1]) part(g, new THREE.BoxGeometry(0.9, 0.09, 1.4), mat('#27476e'), s * 0.33, 1.05, 0).rotation.z = -s * 0.665;
    part(g, new THREE.CylinderGeometry(0.27, 0.27, 0.02, 28).rotateX(Math.PI / 2), mat('#3a2416'), 0, 0.42, 0.575);
    part(g, new THREE.BoxGeometry(0.54, 0.4, 0.02), mat('#3a2416'), 0, 0.21, 0.575);
  },
  banco(g) {
    const wood = mat('#c98a4b');
    for (const z of [-0.12, 0.12]) part(g, new THREE.CapsuleGeometry(0.075, 1.2, 6, 12).rotateZ(Math.PI / 2), wood, 0, 0.42, z);
    part(g, new THREE.CapsuleGeometry(0.075, 1.2, 6, 12).rotateZ(Math.PI / 2), wood, 0, 0.78, -0.26);
    for (const x of [-0.5, 0.5]) {
      part(g, new THREE.CylinderGeometry(0.06, 0.07, 0.42, 12), mat('#2aa1a8'), x, 0.2, 0.08);
      part(g, new THREE.CylinderGeometry(0.05, 0.06, 0.82, 12), mat('#2aa1a8'), x, 0.4, -0.24);
    }
  },
  lanterna(g) {
    part(g, new THREE.CylinderGeometry(0.05, 0.07, 1.25, 12), mat('#6b4a35'), 0, 0.62);
    const glow = part(g, new THREE.SphereGeometry(0.2, 24, 16).scale(1, 1.15, 1), mat('#ffd98a', { emissive: '#ff9d2e', emissiveIntensity: 0 }), 0, 1.42);
    part(g, new THREE.ConeGeometry(0.24, 0.16, 24), mat('#f2545b'), 0, 1.7);
    g.userData.glow = glow.material;
  },
  vaso(g) {
    part(g, new THREE.CylinderGeometry(0.27, 0.19, 0.36, 24), mat('#e4572e'), 0, 0.18);
    part(g, new THREE.TorusGeometry(0.27, 0.035, 8, 28).rotateX(Math.PI / 2), mat('#e4572e'), 0, 0.36);
    const petals = ['#f28fa5', '#ffb627', '#fff4e2'];
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05;
      const x = Math.sin(a) * 0.15;
      const z = Math.cos(a) * 0.15;
      part(g, new THREE.CylinderGeometry(0.014, 0.014, 0.3, 6), mat('#4fa64a'), x, 0.48, z);
      for (let k = 0; k < 5; k++) part(g, new THREE.SphereGeometry(0.045, 10, 8), mat(petals[i % 3]), x + Math.sin(k * 1.257) * 0.06, 0.65, z + Math.cos(k * 1.257) * 0.06);
      part(g, new THREE.SphereGeometry(0.035, 10, 8), mat('#c8553d'), x, 0.665, z);
    }
  },
  novelao(g) {
    const ball = makeYarnBall(0.75, '#f2545b');
    ball.position.y = 0.72;
    g.add(ball);
  },
};

export function buildDecor(type) {
  const g = new THREE.Group();
  if (type.startsWith('casinha:')) return createPetHome(type.slice(8));
  BUILD[type](g);
  // Um móvel são dezenas de peças: junta-se tudo, menos o que se acende.
  return FURNITURE[type] || APPLIANCES[type] ? bake(g) : g;
}

/** Distância de um ponto à borda de um móvel retangular; negativa lá dentro. */
function boxDistance(pos, item, { w, d }) {
  const [sin, cos] = [Math.sin(item.yaw), Math.cos(item.yaw)];
  const [dx, dz] = [pos.x - item.x, pos.z - item.z];
  const a = Math.abs(dx * cos - dz * sin) - w / 2;
  const b = Math.abs(dx * sin + dz * cos) - d / 2;
  return a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b);
}

function pushFromBox(pos, radius, item, { w, d }) {
  const [sin, cos] = [Math.sin(item.yaw), Math.cos(item.yaw)];
  const [dx, dz] = [pos.x - item.x, pos.z - item.z];
  let a = dx * cos - dz * sin;
  let b = dx * sin + dz * cos;
  const over = [w / 2 + radius - Math.abs(a), d / 2 + radius - Math.abs(b)];
  if (over[0] <= 0 || over[1] <= 0) return;
  if (over[0] < over[1]) a += (Math.sign(a) || 1) * over[0];
  else b += (Math.sign(b) || 1) * over[1];
  pos.x = item.x + a * cos + b * sin;
  pos.z = item.z - a * sin + b * cos;
}

export function createDecor(game) {
  const group = new THREE.Group();
  const saved = (game.save.decor ??= []);
  const list = [];
  const { world } = game;
  let ghost = null; // { type, object, yaw, moving }

  function spawn(item) {
    const object = buildDecor(item.type);
    object.position.set(item.x, world.heightAt(item.x, item.z), item.z);
    object.rotation.y = item.yaw;
    group.add(object);
    list.push({ item, object, r: DECOR[item.type].r });
  }
  // Tudo se põe na ilha de quem joga: o que estava na ilha comum volta para a arrecadação.
  const { minha } = world.islands;
  if (!game.visit) for (const item of saved.filter((d) => Math.abs(d.x - minha.x) > minha.size / 2)) {
    saved.splice(saved.indexOf(item), 1);
    if (DECOR[item.type]) game.save.gifts[item.type] = (game.save.gifts[item.type] ?? 0) + 1;
  }
  for (const item of saved.filter((d) => DECOR[d.type])) spawn(item);

  // O que se constrói também é obstáculo para toda a gente.
  const resolveWorld = world.resolve;
  world.resolve = (pos, radius) => {
    resolveWorld(pos, radius);
    for (const { item, r } of list) {
      if (DECOR[item.type].flat) continue;
      if (DECOR[item.type].w) {
        pushFromBox(pos, radius, item, DECOR[item.type]);
        continue;
      }
      const dx = pos.x - item.x;
      const dz = pos.z - item.z;
      const d = Math.hypot(dx, dz);
      const min = r * 0.85 + radius;
      if (d >= min || d === 0) continue;
      pos.x = item.x + (dx / d) * min;
      pos.z = item.z + (dz / d) * min;
    }
    return pos;
  };

  const soil = (x, z) => !!game.build.plan.plots[cell(Math.floor(x), Math.floor(z))];
  const probe = new THREE.Vector3();
  /** Um móvel retangular cabe se nenhum ponto dele tocar em nada. */
  function boxFits({ x, z }, yaw, { w, d, flat }) {
    const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
    const [nx, nz] = [Math.ceil(w / 0.25), Math.ceil(d / 0.25)];
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
      const a = (i / nx - 0.5) * (w - 0.03);
      const b = (j / nz - 0.5) * (d - 0.03);
      const px = x + a * cos + b * sin;
      const pz = z - a * sin + b * cos;
      if (world.isWater(px, pz) || soil(px, pz)) return false;
      if (flat) continue;
      world.resolve(probe.set(px, 0, pz), 0.005);
      if (Math.hypot(probe.x - px, probe.z - pz) > 0.004) return false;
    }
    return true;
  }

  /** Encosta à parede mais próxima, de costas para ela. */
  function hug(ghost) {
    const { wall, d } = DECOR[ghost.type];
    if (!wall) return;
    let best = null;
    for (const it of game.build.house.walls) {
      if (!it.spec.high || it.spec.gap) continue;
      const along = it.dir === 'h' ? ghost.x - it.x : ghost.z - it.z;
      const away = it.dir === 'h' ? ghost.z - it.z : ghost.x - it.x;
      if (along < -0.01 || along > 1.01 || Math.abs(away) > d / 2 + 0.55) continue;
      if (!best || Math.abs(away) < Math.abs(best.away)) best = { it, away };
    }
    if (!best) return;
    const { it, away } = best;
    const s = Math.sign(away) || 1;
    const at = s * (d / 2 + THICK / 2 + 0.006);
    if (it.dir === 'h') Object.assign(ghost, { z: it.z + at, yaw: s > 0 ? 0 : Math.PI });
    else Object.assign(ghost, { x: it.x + at, yaw: (s * Math.PI) / 2 });
  }

  const snap = (v) => Math.round(v * 8) / 8;

  function fits(x, z, r, flat) {
    if (world.isWater(x, z) || soil(x, z)) return false;
    if (flat) return true;
    world.resolve(probe.set(x, 0, z), r * 0.8);
    return Math.hypot(probe.x - x, probe.z - z) < 0.02;
  }

  const canPay = (type) => !missing(game.save, type) && Object.entries(DECOR[type].cost).every(([k, n]) => (k === 'moedas' ? game.save.coins : game.bag.count(k)) >= n);

  function clearGhost() {
    if (ghost) group.remove(ghost.object);
    ghost = null;
  }

  /** `gift` põe uma peça oferecida, que já não se paga. */
  function begin(type, yaw = 0, moving = false, gift = false) {
    clearGhost();
    if (game.visit) return game.notify(`Esta ilha é de ${game.visit.owner}. Guarda as ideias para a tua!`);
    if (world.islandAt(game.player.position.x).id !== 'minha') return game.notify('As tuas coisas põem-se na tua ilha. O barco está no cais. ⛵');
    game.fishing?.stop(); // com a cana na mão não se constrói
    const object = buildDecor(type);
    object.traverse((o) => {
      if (!o.material) return;
      o.material = o.material.clone();
      o.material.transparent = true;
      o.material.opacity = 0.6;
      o.castShadow = false;
    });
    group.add(object);
    // A construir, começa no meio do que se vê; a pé, anda à frente de quem o leva.
    const aim = game.builder.active ? { x: snap(game.builder.focus.x), z: snap(game.builder.focus.z) } : null;
    ghost = { type, object, yaw, moving, gift, aim, ...aim };
    if (aim) hug(ghost);
  }

  function confirm() {
    const { type, object, moving, gift } = ghost;
    const yaw = object.rotation.y;
    if (!ghost.ok) return game.notify('Aqui não cabe. Experimenta um pouco mais ao lado.');
    if (gift) {
      game.save.gifts[type]--;
      if (!game.save.gifts[type]) delete game.save.gifts[type];
    } else if (!moving) for (const [k, n] of Object.entries(DECOR[type].cost)) k === 'moedas' ? game.addCoins(-n) : game.bag.take(k, n);
    const item = { type, x: object.position.x, z: object.position.z, yaw };
    clearGhost();
    saved.push(item);
    spawn(item);
    game.player.play('apanhar');
    game.events.emit('decor:pos', { type });
  }

  function cancel() {
    const { type, moving, back } = ghost;
    clearGhost();
    if (!moving) return;
    saved.push(back);
    spawn(back);
    game.notify(`${DECOR[type].name} voltou para o sítio.`);
  }

  function move(entry, aim = null) {
    list.splice(list.indexOf(entry), 1);
    saved.splice(saved.indexOf(entry.item), 1);
    group.remove(entry.object);
    begin(entry.item.type, entry.item.yaw, true);
    if (aim) Object.assign(ghost, { aim: { x: entry.item.x, z: entry.item.z }, x: entry.item.x, z: entry.item.z });
    ghost.back = entry.item;
  }

  return {
    group,
    list,
    canPay,
    begin,
    get placing() {
      return !!ghost;
    },
    /** Esconde o que tapava a personagem quando se escolhe a roupa. `null` volta a mostrar. */
    clearAround(pos) {
      for (const { item, object } of list) object.visible = !pos || Math.hypot(item.x - pos.x, item.z - pos.z) > 3;
    },
    /** O que está na mão, para os botões de quem constrói. */
    get held() {
      return ghost && { type: ghost.type, name: DECOR[ghost.type].name, ok: ghost.ok, moving: ghost.moving };
    },
    confirm,
    cancel,
    /** Guarda de volta o que se estava a mudar de sítio. Não se perde: pode voltar a pôr-se de graça. */
    store() {
      const { type } = ghost;
      if (!ghost.moving) return cancel();
      clearGhost();
      game.save.gifts[type] = (game.save.gifts[type] ?? 0) + 1;
      game.notify(`${DECOR[type].name} ficou guardado. Está em Mobília.`);
    },
    turn() {
      ghost.yaw += DECOR[ghost.type].w ? Math.PI / 2 : Math.PI / 4;
      ghost.turned = true;
    },
    /** Dedo no chão: agarra a peça que lá está, ou traz a que se tem na mão. */
    grab(p) {
      if (!ghost) {
        const hit = list.filter(({ item, r }) => Math.hypot(item.x - p.x, item.z - p.z) < r).sort((a, b) => !!DECOR[a.item.type].flat - !!DECOR[b.item.type].flat || Math.hypot(a.item.x - p.x, a.item.z - p.z) - Math.hypot(b.item.x - p.x, b.item.z - p.z))[0];
        if (!hit) return;
        move(hit, p);
      }
      const held = Math.hypot(ghost.x - p.x, ghost.z - p.z) < 1.2;
      ghost.off = held ? { x: ghost.x - p.x, z: ghost.z - p.z } : { x: 0, z: 0 };
      this.drag(p);
    },
    drag(p) {
      if (!ghost?.off) return;
      Object.assign(ghost, { x: snap(p.x + ghost.off.x), z: snap(p.z + ghost.off.z) });
      hug(ghost);
    },
    /** Larga o que estiver na mão: o que era novo volta à lista. */
    drop() {
      if (ghost) cancel();
    },
    /** O chão mudou: as peças assentam na altura nova. */
    settle() {
      for (const { item, object } of list) object.position.y = world.heightAt(item.x, item.z);
    },
    /** Numa visita, troca tudo pelo que a outra pessoa tem agora. */
    sync(items) {
      group.remove(...list.map((d) => d.object));
      list.length = 0;
      saved.splice(0, saved.length, ...items);
      for (const item of saved) spawn(item);
    },
    /** Antes de gravar: o que está na mão a mudar de sítio não se pode perder. */
    flush() {
      if (ghost?.moving) cancel();
    },
    actions(pos) {
      if (ghost) {
        return [
          { id: 'por', label: 'Pôr aqui', icon: '📍', run: confirm },
          { id: 'rodar', label: 'Rodar', icon: '🔄', run: () => this.turn() },
          { id: 'cancelar', label: 'Cancelar', icon: '✖️', run: cancel },
        ];
      }
      const far = (d) => (DECOR[d.item.type].w ? boxDistance(pos, d.item, DECOR[d.item.type]) : Math.hypot(d.item.x - pos.x, d.item.z - pos.z) - d.r);
      const entry = list.filter((d) => far(d) < (DECOR[d.item.type].flat ? 0 : 0.8)).sort((a, b) => !!DECOR[a.item.type].flat - !!DECOR[b.item.type].flat || far(a) - far(b))[0];
      if (!entry) return [];
      const out = [];
      const { seat, name, use } = DECOR[entry.item.type];
      if (use) out.push({ id: `usar-${use}`, label: `Usar ${name.toLowerCase()}`, icon: DECOR[entry.item.type].icon, run: () => game.hud.openPanel(use) });
      out.push(...game.household.actions(entry.item));
      if (seat) out.push({ id: 'sentar', label: 'Sentar', icon: '🪑', run: () => {
        game.player.sit({ ...entry.item, seat });
        if (DECOR[entry.item.type].does === 'descansar') game.household.rest(entry.item.type);
      } });
      if (!game.visit) out.push({ id: 'mudar', label: `Mudar ${name.toLowerCase()}`, icon: '✋', run: () => move(entry) });
      return out;
    },
    update() {
      const dark = game.clock.hour < 6.5 || game.clock.hour > 18.5;
      for (const { object } of list) if (object.userData.glow) object.userData.glow.emissiveIntensity = dark ? 1.4 : 0.15;
      if (!ghost) return;
      const { r } = DECOR[ghost.type];
      const spec = DECOR[ghost.type];
      const paint = () => ghost.object.traverse((o) => o.material?.emissive?.set(ghost.ok ? '#000000' : '#b00020'));
      if (ghost.aim) {
        ghost.object.position.set(ghost.x, world.heightAt(ghost.x, ghost.z), ghost.z);
        ghost.object.rotation.y = ghost.yaw;
        ghost.ok = spec.w ? boxFits(ghost, ghost.yaw, spec) : fits(ghost.x, ghost.z, r * 0.8, spec.flat);
        return paint();
      }
      const p = game.player.position;
      ghost.x = p.x + Math.sin(game.player.yaw) * (r + 0.9);
      ghost.z = p.z + Math.cos(game.player.yaw) * (r + 0.9);
      if (!ghost.turned) hug(ghost);
      const { x, z } = ghost;
      ghost.object.position.set(x, world.heightAt(x, z), z);
      ghost.object.rotation.y = ghost.yaw;
      ghost.ok = spec.w ? boxFits(ghost, ghost.yaw, spec) : fits(x, z, DECOR[ghost.type].home ? r * 0.8 : r, DECOR[ghost.type].flat);
      paint();
    },
  };
}
