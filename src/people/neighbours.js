import * as THREE from 'three';
import { Person } from '../player/Person.js';
import { ITEMS } from '../items/items.js';
import { CHAPTERS } from '../quests/story.js';
import { TALES } from './tales.js';

/** Quem vive na ilha, onde está e o que diz. */
export const NEIGHBOURS = [
  {
    id: 'benedita', room: 'vizinho1', name: 'Benedita', role: 'padeira', place: 'vizinho1',
    look: {
      skin: '#84543a', hair: '#1f1715', hairStyle: 'afro', fringe: 'nenhuma', eyes: 'felizes', mouth: 'riso', build: 0.8, hips: 0.8, bust: 0.7, height: 0.4, lipstick: true, lips: '#c8323c',
      dress: { id: 'rodado', color: '#e4572e', color2: '#fff4e2', pattern: 'bolinhas' }, shoes: { id: 'sapatos', color: '#6b3f2a' }, neck: { id: 'lenco', color: '#ffb627' }, ears: { id: 'argolas', color: '#ffc94d' },
    },
    wants: ['baga', 'cenoura', 'cogumelo'],
    lines: [
      'Cheira a pão? É o forno. Nunca se apaga nesta casa.',
      'Os coelhos aparecem quando se anda devagar. Quem corre só vê caudas.',
      'Um gatinho ao colo é meio caminho andado para um bom dia.',
    ],
  },
  {
    id: 'xavier', room: 'vizinho2', name: 'Xavier', role: 'inventor', place: 'vizinho2',
    look: {
      skin: '#f3c6a2', hair: '#cfcac4', hairStyle: 'espetado', fringe: 'nenhuma', eyes: 'grandes', eyeColor: '#3f7d58', brows: 'grossas', mouth: 'maroto', beard: 'bigode', build: 0.15, shoulders: 0.5, hips: 0.1, bust: 0, height: 0.95,
      top: { id: 'camisa', color: '#fff4e2' }, bottom: { id: 'calcas', color: '#8a5a3a', color2: '#ffb627', pattern: 'xadrez' }, coat: { id: 'colete', color: '#4b8f6b' }, shoes: { id: 'botas', color: '#6b3f2a' }, glasses: { id: 'redondos', color: '#c98a2b' }, neck: { id: 'laco', color: '#d8454c' },
    },
    wants: ['madeira', 'concha', 'flor'],
    lines: [
      'Estou a construir uma máquina de desenrolar novelos. Falta-me só que funcione.',
      'A madeira que o mar traz é a melhor. Já vem temperada com sal.',
      'Os bichos percebem tudo. Fingem que não para não terem de ajudar.',
    ],
  },
  {
    id: 'tome', room: 'farol', name: 'Tomé', role: 'faroleiro', place: 'vizinho3',
    look: {
      skin: '#c98d63', hair: '#a9552b', hairStyle: 'ondas', fringe: 'nenhuma', eyes: 'sono', brows: 'grossas', mouth: 'calma', beard: 'cheia', build: 0.85, shoulders: 0.95, hips: 0.3, bust: 0, height: 0.8,
      top: { id: 'gola', color: '#fff4e2', color2: '#27476e', pattern: 'riscas' }, bottom: { id: 'calcas', color: '#24262e' }, coat: { id: 'casaco', color: '#27476e', color2: '#ffb627' }, shoes: { id: 'galochas', color: '#ffb627', color2: '#fff4e2' }, hat: { id: 'gorro', color: '#d8454c', color2: '#fff4e2' },
    },
    wants: ['peixe', 'concha', 'madeira'],
    lines: [
      'Ao fim da tarde os peixes mordem mais. Ou então tenho eu mais paciência.',
      'Quando a boia se afunda, puxa logo. Não esperes por mim para te avisar.',
      'Do farol vê-se a ilha toda. Parece mesmo um novelo, com os caminhos enrolados.',
    ],
  },
  {
    id: 'iris', room: 'loja', name: 'Íris', role: 'costureira', place: 'loja',
    look: {
      skin: '#fbdcc4', hair: '#3b231b', hairStyle: 'colmeia', fringe: 'reta', eyes: 'amendoa', eyeColor: '#3b78b0', brows: 'atrevidas', mouth: 'sorriso', lashes: true, lipstick: true, lips: '#a8324f', build: 0.45, hips: 0.75, bust: 0.6, shoulders: 0.3, height: 0.55,
      dress: { id: 'cha', color: '#2aa1a8', color2: '#fff4e2', pattern: 'cerejas' }, shoes: { id: 'boneca', color: '#d8454c', color2: '#24262e' }, glasses: { id: 'gato', color: '#24262e' }, neck: { id: 'perolas', color: '#fff4e2' }, ears: { id: 'perolas', color: '#fff4e2' }, hat: { id: 'nenhum', color2: '#d8454c' },
    },
    wants: ['flor', 'novelo', 'concha'],
    lines: [
      'Cada vestido daqui já dançou nalgum lado. Vê-se pela bainha.',
      'À noite há cinema aqui ao lado. Eu vou sempre com os óculos bons.',
      'Roupa velha não existe. Existe roupa à espera da pessoa certa.',
      'Põe um disco. As costuras ficam mais direitas com música.',
    ],
  },
  {
    id: 'aurora', room: 'toco', name: 'Aurora', role: 'tricotadeira', place: 'toco',
    /** Só chega no fim do terceiro arco. */
    away: (save) => (save.quests?.chapter ?? 0) < CHAPTERS.length,
    look: {
      skin: '#f3c6a2', hair: '#cfcac4', hairStyle: 'carrapito', fringe: 'madeixas', eyes: 'felizes', brows: 'suaves', mouth: 'sorriso', cheeks: true, freckles: true, build: 0.55, hips: 0.6, bust: 0.4, shoulders: 0.25, height: 0.15,
      dress: { id: 'cha', color: '#7b5ea7', color2: '#fff4e2', pattern: 'flores' }, coat: { id: 'casaco', color: '#fff4e2', color2: '#d8454c', pattern: 'riscas' }, shoes: { id: 'botas', color: '#6b3f2a' }, glasses: { id: 'redondos', color: '#c98a2b' }, neck: { id: 'cachecol', color: '#f2545b' },
    },
    wants: ['novelo', 'flor', 'baga'],
    lines: [
      'Senta-te um bocadinho. Os bichos não fogem. Agora já não.',
      'O moinho continua torto. Fico tão contente.',
      'Todos os dias dás três nós e nem reparas. É assim que se faz uma ilha.',
      'Trouxe lã de sete ilhas. Cheira cada uma ao seu mar.',
    ],
  },
];

export const FRIEND_MAX = 10;

/** O pedido de um vizinho num dia: sempre o mesmo para o mesmo dia. */
export function requestFor(neighbour, day) {
  const i = NEIGHBOURS.indexOf(neighbour);
  const kind = neighbour.wants[(day + i) % neighbour.wants.length];
  const n = 2 + ((day * 7 + i * 3) % 3);
  return { kind, n, coins: Math.round(n * ITEMS[kind].price * 1.8) + 3 };
}

const STROLL = 1.7; // passo de quem vai receber uma visita, em m/s

export function createNeighbours(game) {
  const group = new THREE.Group();
  const friends = game.save.friends;
  const tales = (game.save.tales ??= {}); // quantas histórias já contou cada um
  const list = NEIGHBOURS.map((data) => {
    const place = game.world.places[data.place];
    const yaw = place.yaw ?? 0;
    const person = new Person(data.look);
    const pos = person.object.position;
    // Ao lado da porta, para não tapar a passagem.
    const home = { x: place.x + Math.sin(yaw) * 0.6 + Math.cos(yaw) * 1.9, z: place.z + Math.cos(yaw) * 0.6 - Math.sin(yaw) * 1.9 };
    pos.set(home.x, 0, home.z);
    game.world.resolve(pos, 0.4);
    home.x = pos.x;
    home.z = pos.z;
    pos.y = game.world.heightAt(pos.x, pos.z);
    group.add(person.object);
    friends[data.id] ??= { points: 0, doneDay: 0, talks: 0 };
    return { ...data, data, person, position: pos, home, yaw, goal: null, wait: 2 + Math.random() * 6, greeted: false };
  });

  function wander(n, dt) {
    n.wait -= dt;
    if (!n.goal && n.wait <= 0) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * 3;
      n.goal = { x: n.home.x + Math.sin(a) * r, z: n.home.z + Math.cos(a) * r, left: 6 };
    }
    if (!n.goal) return 0;
    const dx = n.goal.x - n.position.x;
    const dz = n.goal.z - n.position.z;
    const d = Math.hypot(dx, dz);
    n.goal.left -= dt;
    if (d < 0.2 || n.goal.left <= 0 || game.world.isWater(n.goal.x, n.goal.z)) {
      n.goal = null;
      n.wait = 4 + Math.random() * 8;
      return 0;
    }
    n.yaw = Math.atan2(dx, dz);
    n.position.x += (dx / d) * dt * 1.1;
    n.position.z += (dz / d) * dt * 1.1;
    game.world.resolve(n.position, 0.35);
    return 1.1;
  }

  /** O caminho entre a rua e o sítio de cada um lá dentro, sempre pela porta. */
  function route(n, inside) {
    const { outside, owner, toWorld, south } = game.world.rooms[n.room];
    const hall = toWorld(0, south - 1);
    return inside ? [outside, hall, owner] : [hall, outside, n.home];
  }

  /** Segue o caminho; à chegada vira-se para onde deve. */
  function walk(n, dt) {
    const [next] = n.path;
    const dx = next.x - n.position.x;
    const dz = next.z - n.position.z;
    const d = Math.hypot(dx, dz);
    const step = Math.min(d, dt * STROLL);
    if (d > 0.01) {
      n.yaw = Math.atan2(dx, dz);
      n.position.x += (dx / d) * step;
      n.position.z += (dz / d) * step;
    }
    if (d - step < 0.05) {
      n.path.shift();
      if (!n.path.length && next.yaw !== undefined) n.yaw = next.yaw;
    }
    return STROLL;
  }

  return {
    group,
    list,
    nearest: (pos, r) => list.find((n) => !n.away?.(game.save) && n.position.distanceTo(pos) < r) ?? null,
    friendship: (id) => friends[id].points,
    request(n) {
      return friends[n.id].doneDay === game.clock.day ? null : requestFor(n.data, game.clock.day);
    },
    /** A história que alguém já tem confiança para contar, uma só vez. */
    nextTale() {
      if (game.visit) return null;
      for (const n of list) {
        const told = tales[n.id] ?? 0;
        const tale = TALES[n.id]?.[told];
        if (!tale || friends[n.id].points < tale.at) continue;
        tales[n.id] = told + 1;
        if (tale.gift) game.bag.add(tale.gift.kind, tale.gift.n);
        return { title: tale.title, pages: tale.gift ? [...tale.pages, `${n.name} deu-te ${tale.gift.n} × ${ITEMS[tale.gift.kind].name.toLowerCase()} ${ITEMS[tale.gift.kind].icon}`] : tale.pages };
      }
      return null;
    },
    /** As histórias já contadas, para reler. */
    tales: () => list.flatMap((n) => TALES[n.id].slice(0, tales[n.id] ?? 0).map((t) => ({ ...t, who: n.name }))),
    talk(n) {
      const f = friends[n.id];
      const step = game.quests.now();
      const story = step?.match?.id === n.id && step.says;
      const line = story || n.lines[f.talks % n.lines.length];
      if (!story) f.talks++;
      game.events.emit('conversa', { id: n.id });
      return line;
    },
    deliver(n) {
      const req = this.request(n);
      if (!req || !game.bag.take(req.kind, req.n)) return false;
      const f = friends[n.id];
      f.doneDay = game.clock.day;
      f.points = Math.min(FRIEND_MAX, f.points + 1);
      game.addCoins(req.coins);
      game.events.emit('pedido', { id: n.id });
      return true;
    },
    update(dt) {
      const room = game.rooms.id;
      for (const n of list) {
        if (n.away?.(game.save)) {
          n.person.object.visible = false;
          continue;
        }
        // Quem é visitado recebe-nos dentro de casa.
        const inside = room === n.room;
        if (inside !== !!n.inside) {
          n.inside = inside;
          n.goal = null;
          n.path = route(n, inside);
        }
        const d = n.position.distanceTo(game.player.position);
        if (n.path?.length) n.person.speed = walk(n, dt);
        else if (d < 5) {
          n.person.speed = 0;
          n.yaw = Math.atan2(game.player.position.x - n.position.x, game.player.position.z - n.position.z);
          if (!n.greeted) n.person.play('acenar');
          n.greeted = true;
        } else {
          n.person.speed = inside ? 0 : wander(n, dt);
          if (d > 14) n.greeted = false;
        }
        n.position.y = game.world.heightAt(n.position.x, n.position.z);
        const o = n.person.object;
        const turn = Math.atan2(Math.sin(n.yaw - o.rotation.y), Math.cos(n.yaw - o.rotation.y));
        o.rotation.y += turn * (1 - Math.exp(-dt * 6));
        o.visible = d < (game.quality === 'alta' ? 120 : 55);
        if (d < 60) n.person.animate(dt);
      }
    },
  };
}
