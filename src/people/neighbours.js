import * as THREE from 'three';
import { Person } from '../player/Person.js';
import { ITEMS } from '../items/items.js';

/** Quem vive na ilha, onde está e o que diz. */
export const NEIGHBOURS = [
  {
    id: 'benedita', name: 'Benedita', role: 'padeira', place: 'vizinho1',
    look: { skin: '#8d5a3b', hair: '#2a1b1a', hairStyle: 'caracois', coat: '#e4572e', trousers: '#f1e3c6', boots: '#3d6b6b' },
    wants: ['baga', 'cenoura', 'cogumelo'],
    lines: [
      'Cheira a pão? É o forno. Nunca se apaga nesta casa.',
      'Os coelhos aparecem quando se anda devagar. Quem corre só vê caudas.',
      'Um gatinho ao colo é meio caminho andado para um bom dia.',
    ],
  },
  {
    id: 'xavier', name: 'Xavier', role: 'inventor', place: 'vizinho2',
    look: { skin: '#f0c7a4', hair: '#d9d4cc', hairStyle: 'curto', coat: '#4b8f6b', trousers: '#4a4157', boots: '#e0a526', hat: 'gorro', hatColor: '#e0a526' },
    wants: ['madeira', 'concha', 'flor'],
    lines: [
      'Estou a construir uma máquina de desenrolar novelos. Falta-me só que funcione.',
      'A madeira que o mar traz é a melhor. Já vem temperada com sal.',
      'Os bichos percebem tudo. Fingem que não para não terem de ajudar.',
    ],
  },
  {
    id: 'tome', name: 'Tomé', role: 'faroleiro', place: 'vizinho3',
    look: { skin: '#c98d63', hair: '#7a3b1e', hairStyle: 'curto', coat: '#27476e', trousers: '#c8553d', boots: '#1f2a38', hat: 'palha', hatColor: '#27476e' },
    wants: ['peixe', 'concha', 'madeira'],
    lines: [
      'Ao fim da tarde os peixes mordem mais. Ou então tenho eu mais paciência.',
      'Quando a boia se afunda, puxa logo. Não esperes por mim para te avisar.',
      'Do farol vê-se a ilha toda. Parece mesmo um novelo, com os caminhos enrolados.',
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

export function createNeighbours(game) {
  const group = new THREE.Group();
  const friends = game.save.friends;
  const list = NEIGHBOURS.map((data) => {
    const place = game.world.places[data.place];
    const yaw = place.yaw ?? 0;
    const person = new Person(data.look);
    const pos = person.object.position;
    const home = { x: place.x + Math.sin(yaw) * (place.r + 1), z: place.z + Math.cos(yaw) * (place.r + 1) };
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

  return {
    group,
    list,
    nearest: (pos, r) => list.find((n) => n.position.distanceTo(pos) < r) ?? null,
    friendship: (id) => friends[id].points,
    request(n) {
      return friends[n.id].doneDay === game.clock.day ? null : requestFor(n.data, game.clock.day);
    },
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
      for (const n of list) {
        const d = n.position.distanceTo(game.player.position);
        if (d < 5) {
          n.person.speed = 0;
          n.yaw = Math.atan2(game.player.position.x - n.position.x, game.player.position.z - n.position.z);
          if (!n.greeted) n.person.play('acenar');
          n.greeted = true;
        } else {
          n.person.speed = wander(n, dt);
          if (d > 14) n.greeted = false;
        }
        n.position.y = game.world.heightAt(n.position.x, n.position.z);
        const o = n.person.object;
        const turn = Math.atan2(Math.sin(n.yaw - o.rotation.y), Math.cos(n.yaw - o.rotation.y));
        o.rotation.y += turn * (1 - Math.exp(-dt * 6));
        o.visible = d < 120;
        if (d < 60) n.person.animate(dt);
      }
    },
  };
}
