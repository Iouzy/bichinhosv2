import * as THREE from 'three';
import { bake } from '../player/bake.js';
import { BUILD_FURNITURE, FURNITURE } from './furniture.js';
import { makeYarnBall } from '../quests/YarnTrail.js';

/** Coisas que se constroem e se põem onde se quiser. `r` é o raio que ocupam e `special` o que só se faz na bancada do Xavier. */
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
  BUILD[type](g);
  // Um móvel são dezenas de peças: junta-se tudo, menos o que se acende.
  return FURNITURE[type] ? bake(g) : g;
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
  for (const item of saved.filter((d) => DECOR[d.type])) spawn(item);

  // O que se constrói também é obstáculo para toda a gente.
  const resolveWorld = world.resolve.bind(world);
  world.resolve = (pos, radius) => {
    resolveWorld(pos, radius);
    for (const { item, r } of list) {
      if (DECOR[item.type].flat) continue;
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

  const probe = new THREE.Vector3();
  function fits(x, z, r, flat) {
    if (flat) return !world.isWater(x, z);
    if (world.isWater(x, z)) return false;
    world.resolve(probe.set(x, 0, z), r * 0.8);
    return Math.hypot(probe.x - x, probe.z - z) < 0.02;
  }

  const canPay = (type) => Object.entries(DECOR[type].cost).every(([k, n]) => (k === 'moedas' ? game.save.coins : game.bag.count(k)) >= n);

  function clearGhost() {
    if (ghost) group.remove(ghost.object);
    ghost = null;
  }

  /** `gift` põe uma peça oferecida, que já não se paga. */
  function begin(type, yaw = 0, moving = false, gift = false) {
    clearGhost();
    if (game.visit) return game.notify(`Esta ilha é de ${game.visit.owner}. Guarda as ideias para a tua!`);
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
    ghost = { type, object, yaw, moving, gift };
  }

  function confirm() {
    const { type, object, yaw, moving, gift } = ghost;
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

  function move(entry) {
    list.splice(list.indexOf(entry), 1);
    saved.splice(saved.indexOf(entry.item), 1);
    group.remove(entry.object);
    begin(entry.item.type, entry.item.yaw, true);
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
          { id: 'rodar', label: 'Rodar', icon: '🔄', run: () => (ghost.yaw += Math.PI / 4) },
          { id: 'cancelar', label: 'Cancelar', icon: '✖️', run: cancel },
        ];
      }
      const far = (d) => Math.hypot(d.item.x - pos.x, d.item.z - pos.z) - d.r;
      const entry = list.filter((d) => far(d) < (DECOR[d.item.type].flat ? 0 : 0.8)).sort((a, b) => !!DECOR[a.item.type].flat - !!DECOR[b.item.type].flat || far(a) - far(b))[0];
      if (!entry) return [];
      const out = [];
      const { seat, name, use } = DECOR[entry.item.type];
      if (use) out.push({ id: `usar-${use}`, label: `Usar ${name.toLowerCase()}`, icon: DECOR[entry.item.type].icon, run: () => game.hud.openPanel(use) });
      if (seat) out.push({ id: 'sentar', label: 'Sentar', icon: '🪑', run: () => game.player.sit({ ...entry.item, seat }) });
      if (!game.visit) out.push({ id: 'mudar', label: `Mudar ${name.toLowerCase()}`, icon: '✋', run: () => move(entry) });
      return out;
    },
    update() {
      const dark = game.clock.hour < 6.5 || game.clock.hour > 18.5;
      for (const { object } of list) if (object.userData.glow) object.userData.glow.emissiveIntensity = dark ? 1.4 : 0.15;
      if (!ghost) return;
      const { r } = DECOR[ghost.type];
      const p = game.player.position;
      const x = p.x + Math.sin(game.player.yaw) * (r + 1.1);
      const z = p.z + Math.cos(game.player.yaw) * (r + 1.1);
      ghost.object.position.set(x, world.heightAt(x, z), z);
      ghost.object.rotation.y = ghost.yaw;
      ghost.ok = fits(x, z, DECOR[ghost.type].home ? r * 0.8 : r, DECOR[ghost.type].flat);
      ghost.object.traverse((o) => o.material?.emissive?.set(ghost.ok ? '#000000' : '#b00020'));
    },
  };
}
