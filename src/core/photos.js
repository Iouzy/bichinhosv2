import * as THREE from 'three';
import { localDay } from '../quests/days.js';
import { clearFraction } from './FollowCamera.js';

const KEY = 'ilha-do-novelo-fotos';
const SIDE = 420; // píxeis de lado
const POSE = 1.15; // segundos para todos se arrumarem
const BOND = 1;
const COINS = 5;
const ALBUM_COINS = 200;
const TOGETHER = 'juntos:'; // seguido do dia real: uma fotografia com visitas por dia
const KEEP = 12; // quantas dessas se guardam

/** Os sítios que têm lugar no álbum, pela ordem das páginas. */
export const SIGHTS = ['praca', 'roseiral', 'lago', 'baloico', 'praia', 'cafe', 'lanternas', 'aldeia', 'pista', 'balao', 'barco', 'cinema', 'cascata', 'moinho', 'vizinho3', 'bosque', 'arvore', 'pedras', 'termas', 'outono', 'cais'];

/** As imagens ficam neste aparelho, à parte da gravação, para ela continuar leve. */
export function createShoebox(storage = globalThis.localStorage) {
  let images = {};
  try {
    images = JSON.parse(storage.getItem(KEY)) ?? {};
  } catch {
    // sem armazenamento, as fotografias duram enquanto o jogo estiver aberto
  }
  return {
    get: (id) => images[id] ?? null,
    clear() {
      images = {};
      try {
        storage.removeItem(KEY);
      } catch {
        // sem armazenamento não há nada para apagar
      }
    },
    set(id, image) {
      if (image) images[id] = image;
      else delete images[id];
      try {
        storage.setItem(KEY, JSON.stringify(images));
      } catch {
        // cheio ou bloqueado: a fotografia vê-se na mesma até fechar o jogo
      }
    },
  };
}

/** Passa o quadrado do meio da imagem para tons de fotografia antiga. */
function develop(source) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIDE;
  const c = canvas.getContext('2d');
  const side = Math.min(source.width, source.height);
  c.drawImage(source, (source.width - side) / 2, (source.height - side) / 2, side, side, 0, 0, SIDE, SIDE);
  const wash = (mode, style) => {
    c.globalCompositeOperation = mode;
    c.fillStyle = style;
    c.fillRect(0, 0, SIDE, SIDE);
  };
  wash('soft-light', 'rgba(255, 196, 120, 0.45)');
  wash('screen', 'rgba(70, 40, 60, 0.28)');
  const edge = c.createRadialGradient(SIDE / 2, SIDE / 2, SIDE * 0.38, SIDE / 2, SIDE / 2, SIDE * 0.74);
  edge.addColorStop(0, 'rgba(60, 30, 20, 0)');
  edge.addColorStop(1, 'rgba(60, 30, 20, 0.42)');
  wash('multiply', edge);
  return canvas.toDataURL('image/jpeg', 0.72);
}

/** Fotografias instantâneas com os bichos, uma por sítio bonito da ilha. */
export function createPhotos(game, shoebox = createShoebox()) {
  const { save, world, animals, events } = game;
  const taken = (save.photos ??= {}); // { sítio: { day, names, again } }
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 900);
  let posing = null;

  const together = () => Object.keys(taken).filter((id) => id.startsWith(TOGETHER)).sort();

  /** Quem está de visita aqui mesmo ao lado. */
  const beside = (pos) => (game.visits?.people() ?? []).filter(({ person: { object } }) => object.visible && Math.hypot(object.position.x - pos.x, object.position.z - pos.z) < 4);

  const company = () => animals.list.filter((a) => a.adopted && a.state.follow);

  function begin(id) {
    const { player, cam } = game;
    player.yaw = cam.yaw; // de frente para a câmara
    player.play('acenar');
    const friends = company().slice(0, 6);
    friends.forEach((a, i) => {
      // Em leque, um de cada lado, à frente de quem joga.
      const side = (i % 2 ? 1 : -1) * (0.62 + Math.floor(i / 2) * 0.55);
      const front = 0.45 + (i % 3) * 0.12;
      const x = player.position.x + Math.cos(cam.yaw) * side + Math.sin(cam.yaw) * front;
      const z = player.position.z - Math.sin(cam.yaw) * side + Math.cos(cam.yaw) * front;
      a.quit();
      a.stop();
      if (!world.isWater(x, z)) a.place(x, z);
      a.yaw = cam.yaw;
      a.wait = 4;
      a.body.setMood('feliz');
    });
    posing = { id, friends, t: 0 };
  }

  function snap({ id, friends }) {
    const { player, cam, renderer, scene, canvas } = game;
    const { x, y, z } = player.position;
    const aspect = canvas.width / canvas.height;
    // Conta só o quadrado do meio, seja o ecrã ao alto ou ao baixo.
    camera.aspect = aspect;
    camera.fov = aspect >= 1 ? 38 : THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(19)) / aspect));
    camera.updateProjectionMatrix();
    const from = { x, y: y + 1.2, z };
    const to = { x: x + Math.sin(cam.yaw) * 4.3, y: y + 1.5, z: z + Math.cos(cam.yaw) * 4.3 };
    // Chega-se mais perto se houver uma parede ou uma árvore pelo meio.
    const back = 4.3 * Math.max(0.5, clearFraction(from, to, cam.blocks ?? []));
    camera.position.set(x + Math.sin(cam.yaw) * back, 0, z + Math.cos(cam.yaw) * back);
    camera.position.y = Math.max(y + 1.5, world.heightAt(camera.position.x, camera.position.z) + 0.5);
    camera.lookAt(x, y + 0.95, z);
    if (id.startsWith(TOGETHER)) for (const p of beside(player.position)) p.person.object.rotation.y = cam.yaw; // também olham para a câmara
    renderer.render(scene, camera);
    const image = develop(canvas); // no mesmo instante, antes de o desenho se perder
    renderer.render(scene, game.camera);
    const fresh = !taken[id];
    const guests = id.startsWith(TOGETHER) ? beside(player.position).map((p) => p.name) : [];
    taken[id] = { day: game.clock.day, names: [...guests, ...friends.map((a) => a.name)] };
    shoebox.set(id, image);
    for (const old of together().slice(0, -KEEP)) {
      delete taken[old];
      shoebox.set(old, null);
    }
    if (fresh) {
      for (const a of friends) a.state.bond = Math.min(100, a.state.bond + BOND);
      const all = SIGHTS.every((s) => taken[s]);
      game.addCoins(all ? ALBUM_COINS : COINS);
      if (all) game.notify(`O álbum está completo! +${ALBUM_COINS} 🪙`);
    }
    events.emit('foto', { id, friends: friends.length });
    game.hud.openPanel('foto', id);
  }

  return {
    forget: () => shoebox.clear(),
    update(dt) {
      if (!posing || (posing.t += dt) < POSE) return;
      const now = posing;
      posing = null;
      snap(now);
    },
    actions(pos) {
      if (posing) return [];
      // Onde dois sítios se sobrepõem, conta o mais pequeno.
      const [id] = SIGHTS.filter((s) => Math.hypot(world.places[s].x - pos.x, world.places[s].z - pos.z) < world.places[s].r + 1.5).sort((a, b) => world.places[a].r - world.places[b].r);
      const { arvore } = world.places;
      const day = TOGETHER + localDay();
      const pair = beside(pos).length > 0 && (!taken[day] || taken[day].again || game.visits.duo.wants('foto'));
      const out = pair ? [{ id: 'foto', label: 'Tirar uma fotografia juntos', icon: '📷', run: () => begin(day) }] : id && (!taken[id] || taken[id].again) ? [{ id: 'foto', label: 'Tirar uma fotografia', icon: '📷', run: () => begin(id) }] : [];
      if (Math.hypot(arvore.x - pos.x, arvore.z - pos.z) < arvore.r + 1) out.push({ id: 'abrir-album', label: 'Ver o álbum', icon: '📔', run: () => game.hud.openPanel('album') });
      return out;
    },
    /** As páginas do álbum: sítio, e a fotografia se já a tiraste. */
    pages: () => SIGHTS.map((id) => ({ id, name: world.places[id].name, ...taken[id], taken: !!taken[id], image: taken[id] ? shoebox.get(id) : null })),
    /** As fotografias com visitas, da mais nova para a mais antiga. */
    together: () => together().reverse().map((id) => ({ id, name: id.slice(TOGETHER.length).split('-').reverse().join('/'), ...taken[id], taken: true, image: shoebox.get(id) })),
    /** Deixa tirar outra no mesmo sítio; até lá fica a que já há. */
    again: (id) => (taken[id].again = true),
  };
}
