import * as THREE from 'three';
import { Animal } from './Animal.js';
import { setBodyDetail } from './rig.js';
import { SPECIES } from './species/index.js';
import { Critter } from './life/Critter.js';
import { createEffects, createThought } from './life/effects.js';
import { createBowl, createYarn } from './life/props.js';
import { WARDROBE, findOption, wool } from './wardrobe.js';
import * as life from './life/needs.js';
import { KNOWN_AT, findGift, natureOf } from './life/nature.js';
import * as family from './life/family.js';
import * as story from './life/story.js';
import * as school from './life/tricks.js';

const MAX_PER_SPECIES = 3;
/** Caminhas do canto dos bichos, dentro de casa. */
const PET_BEDS = [{ x: 1004.25, z: 1.9 }, { x: 1002.7, z: 3.6 }, { x: 1004.3, z: 0.95 }];
const YARN_COLORS = ['#e4572e', '#3d8bd4', '#8a5cc7', '#e0a526'];
const STAGES = { cria: 'Cria', jovem: 'Jovem', adulto: 'Adulto' };
const FOOD_ICONS = { racao: '🥣', cenoura: '🥕', milho: '🌽', maca: '🍎', peixe: '🐟', biscoito: '🍪', concha: '🐚', baga: '🫐', flor: '🌼', cogumelo: '🍄' };
const GIFT_ICONS = { madeira: '🪵', novelo: '🧶' };
const FOOD_NAMES = { racao: 'ração', cenoura: 'cenouras', milho: 'milho', maca: 'maçãs', flor: 'flores', peixe: 'peixe', baga: 'bagas', cogumelo: 'cogumelos' };

/** Onde se arranja cada comida. */
const WHERE = { ...Object.fromEntries(['racao', 'maca', 'milho', 'biscoito'].map((k) => [k, ' Há na banca da praça.'])), cenoura: ' Cresce na horta.', peixe: ' Pesca-se na lagoa ou no cais.', baga: ' Apanha-se nos arbustos da ilha.', flor: ' Apanha-se nos prados.' };

/** O que se faz pela ilha e sabe melhor com companhia. */
const ADVENTURES = ['missao:passo', 'segredo', 'horta:colheu', 'peixe:apanhado', 'receita:feita', 'obra', 'balao', 'barco', 'fogueira', 'filme', 'estrelas', 'lanterna', 'danca', 'foto'];

/** Todos os bichos da ilha: os que vivem contigo e os que ainda andam à solta. */
export function createAnimals(game) {
  setBodyDetail(game.quality === 'baixa' ? 1.45 : 1);
  return new Herd(game);
}

class Herd {
  constructor(game) {
    this.game = game;
    this.group = new THREE.Group();
    this.effects = createEffects();
    this.group.add(this.effects.group);
    this.saved = game.save.animals = life.normalise(game.save.animals, SPECIES);
    // De visita a outra ilha vem só o teu bicho; os de lá são de quem lá vive.
    if (game.visit) this.saved.list = this.saved.list.filter((a) => a.adopted);
    this.list = [];
    this.unborn = [];
    this.bowls = [];
    this.yarns = [];
    this.face = new THREE.Vector3();
    this.heading = 0;
    this.last = new THREE.Vector3().copy(game.player.position);
    this.speed = 0;
    const box = game.world.places.caixa;
    // O cesto tem fundo: o gatinho senta-se à altura que o mundo indicar.
    this.boxLift = Math.max(0, (box.y ?? 0) - game.world.heightAt(box.x, box.z)) + 0.22;

    const away = game.save.lastSeen ? (Date.now() - game.save.lastSeen) / 3.6e6 : 0;
    for (const state of this.saved.list) {
      if (state.adopted && away > 0.02) life.drainAway(state, away);
      // Quem ainda anda à solta nasce a seguir, um de cada vez, para o jogo abrir depressa.
      if (state.adopted || state.species === 'gatinho') this.spawn(state);
      else this.unborn.push(state);
    }
    for (const habitat of this.habitats()) this.populate(habitat);
    this.away = away;
    this.latest = [];
    this.thought = createThought();
    this.group.add(this.thought.sprite);
    for (const name of ['animal:brincou', 'animal:comeu', 'animal:truque', 'animal:aula', 'animal:vestiu', 'animal:jogo']) {
      game.events.on(name, (e) => e.animal && this.answered(name, e));
    }
    for (const name of ADVENTURES) game.events.on(name, () => this.shared());

    game.events.on('dormiu', () => this.slept());
  }

  habitats() { return this.game.visit ? [] : this.game.world.habitats.filter((h) => SPECIES[h.species]); }

  // ---- quem vive onde --------------------------------------------------------

  spawn(state) {
    const { world, player } = this.game;
    const body = new Animal(SPECIES[state.species], { look: state.look, seed: hash(state.id), growth: state.growth });
    state.look ??= Object.keys(body.species.looks)[0];
    const habitat = this.habitats().find((h) => h.species === state.species);
    const box = world.places.caixa;
    const home = state.adopted || !habitat ? { ...(world.places.casa ?? box), r: 6 } : habitat;
    const animal = new Critter(this, state, body, home);
    if (!state.adopted && state.species === 'gatinho') {
      animal.boxed = true;
      animal.yaw = box.yaw ?? 0;
      body.group.rotation.y = animal.yaw;
      animal.place(box.x, box.z);
      animal.position.y += this.boxLift;
    } else if (state.adopted && state.follow) this.fetch(animal, 1.2 + this.list.length * 0.4);
    else if (state.x !== null && this.room(state) === null && !world.isWater(state.x, state.z)) animal.place(state.x, state.z);
    else this.dropNear(animal, home, home.r * 0.6);
    // Quem anda à solta traz um pedacinho do fio perdido; em casa fica com um laço dessa cor.
    state.wear ??= { pescoco: { id: state.adopted ? 'laco' : 'fio', color: wool(state.species) } };
    for (const [slot, piece] of Object.entries(state.wear)) if (piece) body.wear(slot, piece.id, piece.color);
    this.group.add(body.group);
    this.list.push(animal);
    return animal;
  }

  dropNear(animal, { x, z }, r) {
    const { world } = this.game;
    for (let i = 0; i < 30; i++) {
      const a = Math.random() * Math.PI * 2, k = r * Math.sqrt(Math.random());
      const at = new THREE.Vector3(x + Math.sin(a) * k, 0, z + Math.cos(a) * k);
      if (world.isWater(at.x, at.z)) continue;
      world.resolve(at, animal.body.radius + 0.1);
      if (world.isWater(at.x, at.z)) continue;
      return animal.place(at.x, at.z);
    }
    const dry = this.shore(x, z, animal.body.radius) ?? this.game.player.position;
    animal.place(dry.x, dry.z);
  }

  /** O sítio seco mais perto, com uma folga para as patas não ficarem à beirinha. */
  shore(x, z, margin = 0.2) {
    const { world } = this.game;
    const dry = (a, b) => !world.isWater(a, b);
    const at = new THREE.Vector3();
    for (let r = 0; r < 14; r += 0.4) {
      const n = r ? Math.max(8, Math.ceil(r * 5)) : 1;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        at.set(x + Math.sin(a) * r, 0, z + Math.cos(a) * r);
        world.resolve(at, margin);
        if (dry(at.x, at.z) && dry(at.x + margin, at.z) && dry(at.x - margin, at.z) && dry(at.x, at.z + margin) && dry(at.x, at.z - margin)) return { x: at.x, z: at.z };
      }
    }
    return null;
  }

  /** Há sempre um bicho por conhecer em cada habitat, até haver três de cada espécie. */
  populate({ species }) {
    // As crias nascidas na ilha não tiram lugar a quem ainda está por conhecer.
    const same = this.saved.list.filter((a) => a.species === species && !a.parents);
    if (same.some((a) => !a.adopted) || same.length >= MAX_PER_SPECIES) return;
    if ((this.saved.arrivals[species] ?? 0) > this.game.clock.day) return;
    const looks = Object.keys(SPECIES[species].looks);
    const free = looks.filter((l) => !same.some((a) => a.look === l));
    const pool = free.length ? free : looks;
    const state = life.newAnimal(species, `${species}-${this.saved.next++}`, pool[Math.floor(Math.random() * pool.length)]);
    this.saved.list.push(state);
    this.unborn.push(state);
  }

  /** Quando o teu gatinho já é de casa, aparece outro na caixa, e mais tarde ainda outro. */
  newKitten() {
    if (this.game.visit) return;
    const cats = this.saved.list.filter((a) => a.species === 'gatinho');
    const born = cats.filter((a) => a.parents).length;
    if (cats.some((a) => !a.adopted || (!a.parents && a.bond < family.FAMILY_BOND)) || cats.length - born >= MAX_PER_SPECIES) return;
    if ((this.saved.arrivals.gatinho ?? 0) > this.game.clock.day) return;
    const free = Object.keys(SPECIES.gatinho.looks).filter((l) => !cats.some((a) => a.look === l));
    const state = life.newAnimal('gatinho', `gatinho-${this.saved.next++}`, free[Math.floor(Math.random() * free.length)]);
    state.trust = 100;
    this.saved.list.push(state);
    this.spawn(state);
    this.game.notify('Ouve-se um miau à porta de casa. Está alguém na caixa! 📦');
  }

  /** De manhã pode haver uma surpresa: uma cria que sai aos pais. */
  litter() {
    if (this.game.visit) return;
    const { day } = this.game.clock;
    const pair = family.readyPair(this.saved.list, this.saved.litters, day);
    if (!pair) return;
    const looks = SPECIES[pair[0].species].looks;
    const child = family.birth(...pair, `${pair[0].species}-${this.saved.next++}`, (s) => (typeof s.look === 'object' ? s.look : looks[s.look] ?? Object.values(looks)[0]));
    this.saved.litters.push({ parents: pair.map((p) => p.id), child: child.id, day });
    this.saved.list.push(child);
    const baby = this.spawn(child);
    const parents = pair.map((p) => this.list.find((a) => a.id === p.id));
    // Nasce ao pé de quem estiver contigo; se nenhum estiver, vem logo ter contigo.
    const near = parents.find((p) => p.state.follow);
    if (near) this.dropNear(baby, near.position, 0.7);
    this.effects.burst('coracao', baby.body.above(), 12, { spread: 0.4, life: 2 });
    baby.begin('regresso', { delay: 0.5 });
    const names = parents.map((p) => p.name).join(' e ');
    this.remember(baby, 'nasceu', names);
    this.game.notify(`Nasceu uma cria! É da família de ${names} 🐣`);
    this.game.events.emit('animal:nasceu', { animal: baby, parents });
  }

  /** Traz para perto quem ficou longe, por trás de ti para não se ver aparecer. */
  fetch(animal, r = 5) {
    const { player, cam } = this.game;
    const a = cam ? cam.yaw + (Math.random() - 0.5) * 0.8 : this.heading + Math.PI;
    // Dentro de casa há pouco espaço: aparece logo ao teu lado.
    const k = this.room(player.position) ? 1.3 : r;
    this.dropNear(animal, { x: player.position.x + Math.sin(a) * k, z: player.position.z + Math.cos(a) * k }, 0.8);
    animal.body.group.rotation.y = animal.yaw = a + Math.PI;
    animal.stop();
  }

  room(at) { return this.game.world.roomAt?.(at.x, at.z) ?? null; }

  /** Quem anda contigo muda de sala ao mesmo tempo que tu. */
  crossDoor() {
    const now = this.room(this.game.player.position);
    if (now === this.where) return;
    const first = this.where === undefined;
    this.where = now;
    if (first && now === null) return;
    const { rooms, places } = this.game.world;
    for (const a of this.list) {
      if (!a.adopted) continue;
      // Quem não anda contigo está na sua casinha da aldeia, ou lá dentro de casa quando tu lá estás.
      if (!a.state.follow && now !== null && now !== 'casa') continue;
      a.quit();
      if (a.state.follow) { this.fetch(a, 1.6); continue; }
      const at = rooms.casa.spots.bichos;
      a.home = now === 'casa' ? { x: at.x, z: at.z, r: 1.2 } : this.game.spots?.homeOf?.(a) ?? { x: places.casa.x, z: places.casa.z, r: 6 };
      this.dropNear(a, a.home, a.home.r * 0.6);
      a.stop();
    }
  }

  /** Um amigo livre por perto, para brincar. */
  palFor(animal) {
    const free = this.list.filter((o) => o !== animal && o.adopted && !o.task && !o.asleep && !o.goal && !o.onWater() && o.body.action === o.body.resting && o.position.distanceTo(animal.position) < 5);
    // Quase sempre escolhe o melhor amigo.
    const best = free.find((o) => o.id === this.friendOf(animal)?.id);
    return best && Math.random() < 0.7 ? best : free[Math.floor(Math.random() * free.length)] ?? null;
  }

  friendOf(animal) {
    const id = life.bestFriend(animal.state, this.saved.list);
    return id ? this.list.find((o) => o.id === id) ?? null : null;
  }

  befriend(a, b) {
    if (!life.befriend(a.state, b.state)) return;
    this.effects.burst('coracao', a.body.above(), 6, { spread: 0.3 });
    this.effects.burst('coracao', b.body.above(), 6, { spread: 0.3 });
    this.game.notify(`${a.name} e ${b.name} são grandes amigos! 💕${a.species === b.species ? ' Quem sabe um dia tenham uma cria…' : ''}`);
    this.remember(a, 'amigo', b.name);
    this.remember(b, 'amigo', a.name);
    this.game.events.emit('animal:amigos', { animal: a, other: b });
  }

  /** Um lugar encostado ao melhor amigo, se ele já estiver a dormir por perto. */
  besideFriend(animal) {
    const friend = this.friendOf(animal);
    if (!friend?.asleep || friend.position.distanceTo(animal.position) > 9) return null;
    const { x, z } = friend.position, r = (animal.body.radius + friend.body.radius) * 0.95;
    const a = Math.atan2(animal.position.x - x, animal.position.z - z);
    const at = { x: x + Math.sin(a) * r, z: z + Math.cos(a) * r, near: 0.3 };
    return this.game.world.isWater(at.x, at.z) || friend.bed?.item ? null : at;
  }

  toyFor(animal) {
    const near = (this.game.decor?.list ?? []).filter(({ item }) => (item.type === 'arranhador' || item.type === 'novelao') && Math.hypot(item.x - animal.position.x, item.z - animal.position.z) < 9);
    const pick = near[Math.floor(Math.random() * near.length)];
    return pick ? { ...pick.item, r: pick.r } : null;
  }

  chaseGame(a, b) {
    const at = a.position.clone().lerp(b.position, 0.5), angle = Math.random() * 6;
    a.begin('apanhada', { pal: b, lead: true, at, angle });
    b.begin('apanhada', { pal: a, lead: false, at, angle: angle + 3 });
  }

  greet(a, b) {
    a.begin('ola', { pal: b, lead: true });
    b.begin('ola', { pal: a, lead: false });
  }

  bedFor(animal) {
    const mine = this.list.filter((a) => a.adopted && (this.where === 'casa' || !a.state.follow)).indexOf(animal);
    if (this.where === 'casa') return PET_BEDS[mine] ? { ...PET_BEDS[mine], lift: 0.1 } : null;
    // Caminhas e casotas que construíste: fica com a mais perto que ainda esteja livre.
    const reach = animal.state.follow ? 9 : 40;
    const free = (this.game.decor?.list ?? []).map((d) => d.item).filter((i) => (i.type === 'caminha' || i.type === 'casota')
      && Math.hypot(i.x - animal.position.x, i.z - animal.position.z) < reach
      && !this.list.some((o) => o !== animal && o.booked?.item === i));
    free.sort((a, b) => Math.hypot(a.x - animal.position.x, a.z - animal.position.z) - Math.hypot(b.x - animal.position.x, b.z - animal.position.z));
    const [item] = free;
    if (item?.type === 'caminha') return { item, x: item.x, z: item.z, near: 0.65 + animal.body.radius, lift: 0.18 };
    // Na casota dorme com o focinho à porta.
    if (item) return { item, x: item.x + Math.sin(item.yaw) * 0.66, z: item.z + Math.cos(item.yaw) * 0.66, door: { x: item.x + Math.sin(item.yaw) * 1.5, z: item.z + Math.cos(item.yaw) * 1.5 }, yaw: item.yaw, near: 0.35, lift: 0.02 };
    const own = !animal.state.follow && this.game.spots?.bedOf?.(animal);
    if (own && Math.hypot(own.x - animal.position.x, own.z - animal.position.z) < 12) return own;
    const beside = this.besideFriend(animal);
    if (beside) return beside;
    if (animal.state.follow) return null;
    const bed = this.game.world.places.cama;
    return bed && { x: bed.x + Math.sin(mine * 1.3 + 0.6) * 1.1, z: bed.z + Math.cos(mine * 1.3 + 0.6) * 1.1 };
  }

  // ---- interface para o jogo -------------------------------------------------

  nearest(pos, r) {
    // Durante os truques, os outros bichos à volta não te roubam a atenção.
    const pupil = this.menu?.animal;
    if (pupil && Math.hypot(pupil.position.x - pos.x, pupil.position.z - pos.z) < r) return pupil;
    let best = null, score = r;
    for (const a of this.list) {
      const d = Math.hypot(a.position.x - pos.x, a.position.z - pos.z);
      // Quem ainda não vive contigo tem prioridade sobre quem te segue sempre.
      const s = a.adopted ? d : d * (a.state.trust >= 100 ? 0.1 : 0.2);
      if (d < r && s < score) { best = a; score = s; }
    }
    return best;
  }

  foodFor(animal) {
    const { species } = animal.body;
    return [species.food, ...species.treats].find((kind) => this.game.bag.count(kind) > 0) ?? null;
  }

  actions(animal) {
    if (animal.boxed || (!animal.adopted && animal.state.trust >= 100)) return [{ id: 'adotar', label: animal.boxed ? 'Adotar o gatinho' : 'Convidar para viver contigo', icon: '🐾' }];
    if (['comer', 'novelo', 'fugir'].includes(animal.task?.kind)) return [];
    if (animal.curled) return [{ id: 'esperar', label: 'Esperar quietinho', icon: '🤫' }];
    if (animal.task?.kind === 'esconder') return [];
    if (this.menu?.animal === animal) return this.menu.games ? this.gameMenu() : this.trickMenu(animal);
    const food = this.foodFor(animal);
    const eat = { id: 'comer', label: food ? 'Dar de comer' : 'Tem fome?', icon: FOOD_ICONS[food ?? animal.body.species.food] };
    if (!animal.adopted) {
      const wild = animal.species === 'cachorro' ? [{ id: 'brincar', label: 'Atirar um novelo', icon: '🧶' }, eat] : [eat];
      if (animal.state.trust >= 45) wild.unshift({ id: 'festas', label: 'Fazer festas', icon: '💛' });
      return wild;
    }
    const hug = animal.state.bond >= 45;
    const out = [{ id: 'festas', label: hug ? 'Dar um abraço' : 'Fazer festas', icon: hug ? '🤗' : '💛' }, eat, { id: 'brincar', label: 'Brincar', icon: '🧶' }];
    if (animal.state.needs.fome < 45 && food) out.unshift(...out.splice(1, 1));
    out.push({ id: 'truques', label: 'Truques', icon: '🎓' });
    out.push(animal.state.follow ? { id: 'ficar', label: this.game.spots?.homeOf?.(animal) ? 'Vai para a casinha' : 'Fica em casa', icon: '🏡' } : { id: 'seguir', label: 'Vem comigo', icon: '👣' });
    return out;
  }

  gameMenu() {
    return [
      { id: 'jogo:novelo', label: 'Atirar um novelo', icon: '🧶' },
      { id: 'jogo:escondidas', label: 'Jogar às escondidas', icon: '🙈' },
      { id: 'voltar', label: 'Voltar', icon: '↩️' },
    ];
  }

  /** O bicho vai esconder-se atrás de uma árvore ou de um muro ali perto, e tu procuras. */
  hideAndSeek(animal) {
    const { player, world } = this.game, p = player.position;
    if (this.list.some((a) => a.task?.kind === 'esconder')) return this.game.notify('Ainda há alguém escondido. Encontra-o primeiro!');
    if (this.room(p)) return this.game.notify('Aqui dentro não há onde esconder. Vamos lá para fora?');
    if (animal.state.needs.sono < 12) return this.game.notify(`${animal.name} está com muito sono para brincar.`);
    let best = null;
    const at = new THREE.Vector3();
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * Math.PI * 2, r = 9 + Math.random() * 8;
      const x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r;
      world.resolve(at.set(x, 0, z), animal.body.radius + 0.25);
      const moved = Math.hypot(at.x - x, at.z - z);
      if (world.isWater(at.x, at.z) || this.room(at)) continue;
      // Encostado a um obstáculo e do lado de lá é onde melhor se esconde.
      const behind = moved > 0.02 ? 1 + ((at.x - x) * Math.sin(a) + (at.z - z) * Math.cos(a)) / moved : 0;
      if (!best || behind > best.score) best = { score: behind, x: at.x, z: at.z };
    }
    if (!best) return this.game.notify('Aqui não há onde esconder. Tenta noutro sítio.');
    animal.begin('esconder', { at: best });
    animal.body.setMood('feliz');
    this.game.notify(`${animal.name} foi esconder-se. Conta até cinco e vai à procura! 🙈`);
    return true;
  }

  /** Acabou o jogo: encontraste-o ou cansou-se de esperar. */
  found(animal, seconds) {
    const { state, body } = animal;
    life.fill(state, 'diversao', 45);
    if (seconds === null) {
      this.game.notify(`${animal.name} cansou-se de esperar e vem ter contigo. Escondeu-se mesmo bem!`);
      return;
    }
    state.bond = Math.min(100, state.bond + 2);
    this.effects.burst('estrela', body.above(), 8, { spread: 0.4, life: 1.6 });
    this.effects.burst('coracao', body.above(), 5, { spread: 0.3 });
    const time = Math.max(1, Math.round(seconds)), record = state.record && time < state.record;
    state.record = Math.min(state.record ?? Infinity, time);
    this.game.notify(`Encontraste ${animal.name} em ${time} segundos!${record ? ' É o teu recorde 🏆' : ''}`);
    this.remember(animal, 'escondidas');
    this.game.events.emit('animal:jogo', { animal, game: 'escondidas', seconds: time });
  }

  /** Viveu-se qualquer coisa juntos: quem veio contigo fica mais chegado, até um tanto por dia. */
  shared() {
    const { player, clock } = this.game;
    for (const a of this.list) {
      if (!a.adopted || !a.state.follow || a.asleep || a.position.distanceTo(player.position) > 14) continue;
      if (a.together?.day !== clock.day) a.together = { day: clock.day, bond: 0 };
      if (a.together.bond >= 9) continue;
      a.together.bond += 1.5;
      a.state.bond = Math.min(100, a.state.bond + 1.5);
      a.body.setMood('feliz');
      this.effects.burst('coracao', a.body.above(), 3);
    }
  }

  /** Repetir logo a seguir pouco adianta, e convém dizê-lo. */
  tooSoon(animal) {
    if (animal.toldSoon && performance.now() - animal.toldSoon < 15000) return;
    animal.toldSoon = performance.now();
    this.game.notify(`${animal.body.species.name}: já teve disto há pouco. Dá-lhe um bocadinho ou experimenta outra coisa.`);
  }

  /** Botões dos truques: a lição seguinte, os que já sabe e a saída, sempre cinco no máximo. */
  trickMenu(animal) {
    const lesson = school.nextLesson(animal.state);
    const items = [
      ...(lesson ? [{ id: `truque:${lesson.id}`, label: `Ensinar ${lesson.lesson}`, icon: lesson.icon }] : []),
      ...school.TRICKS.filter((t) => school.knows(animal.state, t.id)).map((t) => ({ id: `truque:${t.id}`, label: t.name, icon: t.icon })),
    ];
    const back = { id: 'voltar', label: 'Voltar', icon: '↩️' };
    if (items.length <= 4) return [...items, back];
    const pages = Math.ceil(items.length / 3), page = this.menu.page % pages;
    return [...items.slice(page * 3, page * 3 + 3), { id: 'mais', label: 'Mais truques', icon: '➡️' }, back];
  }

  /** Tudo o que o bicho sabe ou pode aprender: [{ id, name, icon, bond, progress, known, ready }]. */
  tricks(animal) {
    return school.TRICKS.map((t) => ({
      id: t.id, name: t.name, icon: t.icon, bond: t.bond, talent: school.TALENT[animal.species] === t.id,
      progress: school.progress(animal.state, t.id), known: school.knows(animal.state, t.id), ready: school.ready(animal.state, t),
    }));
  }

  /** Pede ou ensina um truque. Quem estiver por perto e também o souber faz ao mesmo tempo. */
  trick(animal, id) {
    const { state, body } = animal;
    const trick = school.findTrick(id);
    if (!trick || !state.adopted || animal.task?.kind === 'truque') return false;
    if (!school.knows(state, id) && !school.ready(state, trick)) return false;
    if (state.needs.sono < 12) { this.game.notify(`${animal.name} está com muito sono para truques.`); return false; }
    if (animal.onWater()) { this.game.notify(`${animal.name} só faz truques em terra.`); return false; }
    const { ok, learned } = school.practise(state, id);
    animal.begin('truque', { trick, ok, done: () => {
      if (!ok) { this.emote(animal, 'espanto'); return; }
      this.effects.burst(learned ? 'estrela' : 'coracao', body.above(), learned ? 10 : 3, { spread: 0.35, life: 1.6 });
      if (learned) {
        this.remember(animal, 'truque', id);
        if (school.TRICKS.every((t) => school.knows(state, t.id))) this.remember(animal, 'artista');
      }
      if (learned) this.game.notify(`${animal.name} aprendeu ${trick.lesson}!`);
      this.pleased(animal, 'truque');
      this.game.events.emit('animal:truque', { animal, trick: id, learned });
    } });
    const wasKnown = !learned && school.knows(state, id);
    if (!wasKnown) this.game.events.emit('animal:aula', { animal, trick: id });
    body.setMood('feliz');
    life.fill(state, 'diversao', 8);
    state.needs.sono = Math.max(8, state.needs.sono - 1.5);
    if (!ok || learned) return true;
    const chorus = this.list.filter((o) => o !== animal && o.adopted && !o.task && !o.asleep && !o.onWater()
      && school.knows(o.state, id) && o.position.distanceTo(animal.position) < 5);
    chorus.forEach((o, i) => { o.begin('truque', { trick, ok: true }); o.task.t = -0.18 * (i + 1); o.body.setMood('feliz'); });
    return true;
  }

  act(animal, id) {
    if (id.startsWith('truque:')) { this.menu && (this.menu.idle = 0); this.trick(animal, id.slice(7)); return; }
    const { state, body } = animal;
    const { events, player } = this.game;
    switch (id) {
      case 'adotar': {
        const wasWild = !animal.boxed;
        state.adopted = true; state.follow = true; animal.boxed = false; state.bond = Math.max(state.bond, 10);
        animal.home = { ...this.game.world.places.casa, r: 6 };
        if (wasWild) this.saved.arrivals[state.species] = this.game.clock.day + 1;
        else {
          // Salta do cesto para o teu lado.
          const out = animal.position.clone().sub(player.position).setY(0).normalize();
          animal.position.x = player.position.x + out.x * 0.75;
          animal.position.z = player.position.z + out.z * 0.75;
        }
        this.dressed(animal, 'pescoco', 'laco', wool(state.species));
        this.remember(animal, 'adotado');
        animal.begin('festas');
        body.setMood('apaixonado');
        body.play('saltar');
        this.effects.burst('coracao', body.above(), 9, { spread: 0.35, life: 1.8 });
        events.emit('animal:adotado', { animal });
        break;
      }
      case 'festas': {
        const hug = state.adopted && state.bond >= 45;
        if (!animal.asleep) { animal.begin('festas', { hug }); body.setMood('apaixonado'); body.play('festas'); }
        this.effects.burst('coracao', body.above(), hug ? 9 : 4);
        if (state.adopted) { life.fill(state, 'carinho', hug ? 36 : 24); this.pleased(animal, 'festas'); }
        else {
          const soon = animal.lastPet && performance.now() - animal.lastPet < 8000;
          this.addTrust(animal, soon ? 2 : 12);
          if (soon && state.trust < 100) this.tooSoon(animal);
        }
        animal.lastPet = performance.now();
        events.emit('animal:festas', { animal });
        break;
      }
      case 'comer': this.feed(animal); break;
      case 'jogo:escondidas': this.menu = null; this.hideAndSeek(animal); break;
      case 'jogo:novelo':
      case 'brincar': {
        // Os teus bichos sabem mais do que uma brincadeira: escolhe-se qual.
        if (state.adopted && id === 'brincar') { this.menu = { animal, games: true, page: 0, idle: 0 }; animal.wakeUp(); animal.stop(); break; }
        this.menu = null;
        if (state.needs.sono < 12) { this.game.notify(`${animal.name} está com muito sono para brincar.`); break; }
        const yarn = this.freeYarn();
        const from = player.position.clone().setY(player.position.y + 0.9);
        const dir = animal.position.clone().sub(player.position);
        yarn.throw(from, dir, 2.6);
        animal.begin('novelo', { yarn, count: 0 });
        body.setMood('feliz');
        if (state.adopted) { life.fill(state, 'diversao', this.game.bag.count('novelo') ? 45 : 32); this.pleased(animal, 'brincar'); }
        else {
          const soon = animal.lastPlay && performance.now() - animal.lastPlay < 20000;
          this.addTrust(animal, soon ? 4 : 26);
          if (soon && state.trust < 100) this.tooSoon(animal);
        }
        animal.lastPlay = performance.now();
        events.emit('animal:brincou', { animal });
        break;
      }
      case 'esperar':
        this.game.notify('Chiu… se ficares parado, o ouriço espreita.');
        break;
      case 'truques': this.menu = { animal, page: 0, idle: 0 }; animal.wakeUp(); animal.stop(); break;
      case 'mais': this.menu.page++; this.menu.idle = 0; break;
      case 'voltar': this.menu = null; break;
      case 'ficar':
        state.follow = false;
        animal.stop();
        this.game.notify(this.game.spots?.homeOf?.(animal) ? `${animal.name} vai para a sua casinha da aldeia. 🏡` : `${animal.name} fica por casa.`);
        break;
      case 'seguir':
        state.follow = true;
        animal.wakeUp();
        this.speak(animal);
        break;
      default:
    }
  }

  feed(animal) {
    const { state, body } = animal;
    const { bag, events, world, player } = this.game;
    const kind = this.foodFor(animal);
    if (!kind) {
      const wanted = body.species.food;
      this.game.notify(`${animal.adopted ? animal.name : `O ${body.species.name.toLowerCase()}`} gosta de ${FOOD_NAMES[wanted]} ${FOOD_ICONS[wanted]}, mas não tens na mochila.${WHERE[wanted] ?? ''}`);
      return;
    }
    bag.take(kind, 1);
    const treat = kind !== body.species.food;
    const bowl = this.freeBowl();
    const dir = animal.position.clone().sub(player.position).setY(0);
    const d = dir.length() || 1;
    // Pousas a tigela à tua frente e o bicho vem até ela (o pato sai da água).
    const reach = body.radius + 0.17 * body.group.scale.y;
    const at = player.position.clone().addScaledVector(dir.divideScalar(d), Math.min(0.75, d * 0.5));
    if (world.isWater(at.x, at.z)) at.copy(player.position).addScaledVector(dir, 0.3);
    bowl.serve(kind, at, world.heightAt(at.x, at.z));
    animal.begin('comer', { at, bowl, reach, done: () => {
      this.effects.burst('coracao', body.above(), treat ? 6 : 3);
      if (state.adopted) life.fill(state, 'fome', treat ? 32 : 48);
      else this.addTrust(animal, treat ? 24 : 34);
      this.pleased(animal, 'comer');
      if (state.adopted && treat) life.fill(state, 'carinho', 8);
      events.emit('animal:comeu', { animal, kind });
    } });
    body.setMood('feliz');
  }

  /** Vens acompanhado? */
  company() {
    const p = this.game.player.position;
    return this.list.some((a) => a.adopted && Math.hypot(a.position.x - p.x, a.position.z - p.z) < 5);
  }

  /** O cuidado de que mais gosta vale mais, mas só de vez em quando. */
  pleased(animal, care) {
    const { state, body } = animal;
    if (!state.adopted || natureOf(state).likes !== care) return;
    const now = performance.now();
    if (now - (animal.lastTreat ?? -1e9) < 20000) return;
    animal.lastTreat = now;
    state.bond = Math.min(100, state.bond + 2);
    this.effects.burst('coracao', body.above(), 5, { spread: 0.3 });
  }

  /** Recebes a prenda que o bicho te trouxe. */
  receive(animal, kind) {
    const { bag, events } = this.game;
    bag.add(kind, 1);
    animal.body.play('festas');
    animal.body.setMood('apaixonado');
    this.effects.burst('coracao', animal.body.above(), 5, { spread: 0.3 });
    life.fill(animal.state, 'carinho', 6);
    this.game.notify(`${animal.name} encontrou uma prenda para ti: ${FOOD_ICONS[kind] ?? GIFT_ICONS[kind]} +1`);
    events.emit('item:apanhado', { kind, n: 1 });
    this.remember(animal, 'prenda', kind);
    events.emit('animal:prenda', { animal, kind });
  }

  /** Ao fim de algum tempo juntos, descobres como ele é. */
  discover(animal) {
    const { state } = animal;
    if (!state.adopted || state.known || state.bond < KNOWN_AT) return;
    state.known = true;
    const nature = natureOf(state);
    this.game.notify(`Já conheces bem ${animal.name}: ${nature.name.toLowerCase()} ${nature.icon}`);
    this.game.events.emit('animal:feitio', { animal, nature: state.nature });
  }

  addTrust(animal, amount) {
    const before = animal.state.trust;
    if (life.trust(animal.state, amount) <= 0) return;
    this.game.events.emit('animal:confianca', { animal });
    if (before < 100 && animal.state.trust >= 100) {
      this.effects.burst('estrela', animal.body.above(), 8, { spread: 0.35, life: 1.6 });
      this.game.notify(`Já confia em ti! Podes convidar o ${animal.body.species.name.toLowerCase()} para viver contigo.`);
    }
  }

  view(animal) {
    const { state, body } = animal;
    return {
      name: animal.name,
      speciesName: body.species.name,
      stage: STAGES[life.stage(state)],
      bond: Math.round(state.bond),
      trust: Math.round(state.trust),
      parents: (state.parents ?? []).map((id) => this.list.find((a) => a.id === id)?.name).filter(Boolean),
      nature: state.known ? { id: state.nature, name: natureOf(state).name, icon: natureOf(state).icon } : null,
      level: { index: story.levelOf(state), name: story.LEVELS[story.levelOf(state)].name },
      request: this.saved.request?.animal === animal.id ? story.describeRequest(this.saved.request) : null,
      friend: this.friendOf(animal)?.name ?? null,
      boxed: !!animal.boxed,
      wish: state.adopted ? null : animal.boxed ? 'Está sozinho e quer ir contigo.' : life.WISHES[state.species] ?? null,
      needs: Object.entries(life.NEEDS).map(([id, n]) => ({ id, label: n.label, icon: n.icon, value: Math.round(state.needs[id]) })),
    };
  }

  /** Tudo o que há para vestir: [{ slot, name, options: [{ id, name, icon, tintable, color }] }]. */
  wardrobe() { return WARDROBE; }

  /** O que o bicho traz vestido: { cabeca, pescoco, corpo }, cada um com o id ou null. */
  wearing(animal) { return Object.fromEntries(WARDROBE.map(({ slot }) => [slot, animal.state.wear?.[slot]?.id ?? null])); }

  /** Cor escolhida para a peça vestida nesse sítio, ou null se for a de origem. */
  wornColor(animal, slot) { return animal.state.wear?.[slot]?.color ?? null; }

  wear(animal, slot, id = null, color = null) {
    const option = id && findOption(slot, id);
    if (id && !option) return false;
    if (option?.bond > animal.state.bond) {
      this.game.notify(`${option.name}: só para quando forem inseparáveis.`);
      return false;
    }
    this.dressed(animal, slot, id, color);
    if (id) { this.pleased(animal, 'vestir'); this.remember(animal, 'vestido'); }
    this.game.events.emit('animal:vestiu', { animal, slot, id });
    return true;
  }

  dressed(animal, slot, id, color) {
    (animal.state.wear ??= {})[slot] = id ? { id, color } : null;
    animal.body.wear(slot, id, color);
  }

  rename(animal, name) {
    const { state } = animal, first = !state.name;
    state.name = String(name).trim().slice(0, 16) || state.name;
    // Os pais lembram-se da cria pelo nome que lhe deres.
    if (first && state.name) for (const id of state.parents ?? []) {
      const parent = this.list.find((a) => a.id === id);
      if (parent) this.remember(parent, 'cria', state.name);
    }
  }

  /** O que cada dia novo pode trazer. */
  sunrise() {
    this.newKitten();
    this.litter();
  }

  // ---- sentimentos -----------------------------------------------------------

  emote(animal, kind) {
    this.effects.emit(kind, animal.body.above(), kind === 'zzz' ? { size: 0.2, life: 2.2, up: 0.25, spread: 0.06 } : { size: kind === 'espanto' ? 0.32 : 0.2, spread: 0.05 });
  }

  speak(animal) {
    animal.body.play('falar');
    this.effects.emit('nota', animal.body.above(), { size: 0.24, spread: 0.08 });
    this.game.events.emit('animal:falou', { animal, species: animal.species, text: animal.body.species.sound });
  }

  scare(animal) {
    const p = this.game.player.position;
    const dir = animal.position.clone().sub(p).setY(0).normalize();
    animal.body.play('assustar');
    animal.body.setMood('assustado');
    this.emote(animal, 'espanto');
    life.trust(animal.state, -4);
    animal.begin('fugir');
    // Foge de ti, mas sem sair do sítio onde vive.
    const h = animal.home;
    const x = animal.position.x + dir.x * 4, z = animal.position.z + dir.z * 4;
    const out = Math.hypot(x - h.x, z - h.z), k = out > h.r ? h.r / out : 1;
    animal.go(h.x + (x - h.x) * k, h.z + (z - h.z) * k, { run: true, near: 0.4 });
  }

  // ---- a vossa história --------------------------------------------------------

  remember(animal, kind, what = null) {
    if (story.remember(animal.state, kind, this.game.clock.day, what)) this.game.events.emit('animal:memoria', { animal, kind });
  }

  /** O que este bicho já viveu contigo: [{ id, day, icon, text }], do mais antigo para o mais recente. */
  memories(animal) { return story.memoriesOf(animal.state); }

  /** O que se passou enquanto estiveste fora: [{ animal, icon, text, gift: { kind, n } | null }]. Lê-se uma só vez. */
  news() {
    const { latest } = this;
    this.latest = [];
    return latest;
  }

  /** Ao voltares, vêm todos a correr e contam o que fizeram. Nunca há zangas por teres estado fora. */
  welcome() {
    const { away } = this;
    this.away = 0;
    if (away < 1) return;
    const { bag, events } = this.game;
    const { yaw } = this.game.player, p = this.game.player.position;
    const find = (id) => this.list.find((a) => a.id === id);
    this.latest = story.newsWhileAway(this.saved.list, away, { name: (state) => find(state.id)?.name ?? '' })
      .map((line) => ({ ...line, animal: find(line.animal), gift: line.gift && { kind: line.gift, n: 1 } }));
    if (!this.latest.length) return;
    for (const { gift } of this.latest) if (gift) bag.add(gift.kind, gift.n);
    const pets = this.list.filter((a) => a.adopted && a.state.follow);
    pets.forEach((a, i) => {
      if (!this.room(p)) {
        // Chegam da frente, abertos em leque, para os veres correr para ti.
        const angle = yaw + (i - (pets.length - 1) / 2) * 0.35;
        this.dropNear(a, { x: p.x + Math.sin(angle) * 7, z: p.z + Math.cos(angle) * 7 }, 0.8);
      }
      a.begin('regresso', { delay: i * 0.2 });
      this.remember(a, 'regresso');
    });
    // Se nenhum ecrã as ler agora, as notícias contam-se em avisos.
    events.emit('animais:regresso', {});
    const left = this.news();
    if (!left.length) return;
    this.game.notify(`${left[0].text} ${left[0].icon}`);
    this.game.notify(`Guardaram isto para ti: ${left.filter((l) => l.gift).map((l) => FOOD_ICONS[l.gift.kind] ?? GIFT_ICONS[l.gift.kind]).join(' ')}`);
  }

  /** Uma vez por dia, um dos teus bichos quer uma coisa. Se não lha deres, não faz mal. */
  daily() {
    const { clock, world } = this.game;
    if (this.saved.request?.day === clock.day) return;
    // Ao princípio há muito que aprender: os pedidos só começam quando já há um amigo.
    if (!this.saved.list.some((a) => a.adopted && a.bond >= story.LEVELS[1].at)) return;
    this.saved.request = story.newRequest(this.saved.list, clock.day, {
      treatsOf: (state) => [SPECIES[state.species].food, ...SPECIES[state.species].treats],
      places: world.places,
    });
    const animal = this.asking();
    if (animal) this.game.notify(`${animal.name} tem um pedido. ${story.describeRequest(this.saved.request).text} ${story.describeRequest(this.saved.request).icon}`);
  }

  /** O bicho com um pedido por cumprir, ou null. */
  asking() {
    const { request } = this.saved;
    return request && !request.done ? this.list.find((a) => a.id === request.animal && a.adopted) ?? null : null;
  }

  answered(event, { animal, kind = null }) {
    if (story.fulfils(this.saved.request, event, { animal: animal.id, kind })) this.grant(animal);
  }

  grant(animal) {
    const { request } = this.saved, { state, body } = animal;
    request.done = true;
    state.bond = Math.min(100, state.bond + 6);
    body.setMood('apaixonado');
    this.effects.burst('coracao', body.above(), 8, { spread: 0.35, life: 1.8 });
    this.game.notify(`${animal.name} adorou! A vossa ligação ficou mais forte 💛`);
    this.remember(animal, 'pedido');
    if (request.id === 'mar') this.remember(animal, 'mar');
    this.game.events.emit('animal:pedido', { animal, id: request.id });
  }

  /** Repara nos momentos que valem a pena guardar. */
  notice(animal) {
    const { state } = animal;
    if (!state.adopted) return;
    const up = story.levelUp(state);
    if (up) {
      // A primeira prenda não se faz esperar.
      if (up.index === 1) animal.gift = Math.min(animal.gift, 12);
      this.effects.burst('estrela', animal.body.above(), 10, { spread: 0.4, life: 1.8 });
      this.game.notify(up.name === 'Inseparáveis' ? `Tu e ${animal.name} são inseparáveis! ${up.gain} ${up.icon}` : `Tu e ${animal.name}: ${up.name.toLowerCase()}! ${up.gain} ${up.icon}`);
      this.game.events.emit('animal:nivel', { animal, level: up.index, name: up.name });
      if (up.index === story.LEVELS.length - 1) this.remember(animal, 'inseparaveis');
    }
    if (life.stage(state) === 'adulto') this.remember(animal, 'adulto');
    if (this.game.world.weather?.snow > 0.5 && state.follow && !animal.room) this.remember(animal, 'neve');
    if (animal !== this.asking() || !state.follow) return;
    const place = this.game.world.places[story.describeRequest(this.saved.request).place];
    const p = this.game.player.position;
    if (place && Math.hypot(p.x - place.x, p.z - place.z) < place.r + 1 && animal.position.distanceTo(p) < 6) this.grant(animal);
  }

  grew(animal) {
    const stage = life.stage(animal.state);
    this.effects.burst('estrela', animal.body.above(), 10, { spread: 0.4, life: 1.8 });
    this.game.notify(stage === 'adulto' ? `${animal.name} já é adulto!` : `${animal.name} cresceu!`);
    this.game.events.emit('animal:cresceu', { animal, stage });
  }

  slept() {
    for (const a of this.list) if (a.adopted) { a.state.needs.sono = 100; a.wakeUp(); }
    // Um grande amigo acorda-te com uma prenda.
    const friends = this.list.filter((a) => a.adopted && a.state.follow && a.state.bond >= 70);
    const waker = friends[Math.floor(Math.random() * friends.length)];
    if (waker) waker.begin('regresso', { delay: 0.6, done: () => this.receive(waker, findGift()) });
    for (const h of this.habitats()) this.populate(h);
  }

  // ---- ciclo -----------------------------------------------------------------

  freeBowl() { return this.free(this.bowls, createBowl, (b) => b.group); }

  freeYarn() { return this.free(this.yarns, () => createYarn(YARN_COLORS[this.yarns.length % YARN_COLORS.length]), (y) => y.mesh); }

  free(pool, create, object) {
    let item = pool.find((i) => !object(i).visible);
    if (!item) {
      item = create();
      pool.push(item);
      this.group.add(object(item));
    }
    return item;
  }

  /** Afasta os bichos uns dos outros e de ti, sem empurrões bruscos. */
  spread(animal, dt) {
    const p = animal.position;
    const push = (o, r) => {
      const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz);
      if (d >= r || d < 1e-4) return;
      const k = ((r - d) / d) * Math.min(1, dt * 7);
      p.x += dx * k; p.z += dz * k;
    };
    for (const o of this.list) if (o !== animal && !o.boxed) push(o.position, animal.body.radius + o.body.radius);
    push(this.game.player.position, animal.body.radius + 0.28);
  }

  /** A lição acaba quando te afastas ou ficas muito tempo sem pedir nada. */
  lessons(dt) {
    if (!this.menu) return;
    const { animal } = this.menu, p = this.game.player.position;
    this.menu.idle += dt;
    if (this.menu.idle > 20 || Math.hypot(animal.position.x - p.x, animal.position.z - p.z) > 2.6) this.menu = null;
    else if (!animal.task) { animal.stop(); animal.wait = Math.max(animal.wait, 0.5); animal.turnTo(p, dt); }
  }

  update(dt) {
    const { player, clock } = this.game;
    const p = player.position;
    const vx = p.x - this.last.x, vz = p.z - this.last.z;
    const speed = dt ? Math.hypot(vx, vz) / dt : 0;
    this.speed += (Math.min(speed, 8) - this.speed) * (1 - Math.exp(-10 * dt));
    this.still = this.speed < 0.15 ? (this.still ?? 0) + dt : 0;
    if (this.speed > 0.6 && speed > 0.1) {
      const want = Math.atan2(vx, vz);
      this.heading += Math.atan2(Math.sin(want - this.heading), Math.cos(want - this.heading)) * (1 - Math.exp(-3 * dt));
    }
    this.last.copy(p);
    this.face.set(p.x, p.y + 1.05, p.z);

    if (this.unborn.length) this.spawn(this.unborn.shift());
    this.crossDoor();
    this.lessons(dt);
    if (!this.game.waiting) {
      if (this.away) this.welcome();
      this.daily();
    }

    const night = clock.hour < 6 || clock.hour >= 21.5;
    const followers = this.list.filter((a) => a.adopted && a.state.follow);
    for (const a of this.list) {
      const i = followers.indexOf(a), row = Math.floor(i / 3);
      const slot = { r: 1.7 + row * 1.1, angle: ((i % 3) - (Math.min(3, followers.length - row * 3) - 1) / 2) * 0.75 };
      this.discover(a);
      this.notice(a);
      a.update(dt, { night, player: p, playerSpeed: this.speed, slot });
    }
    for (const a of this.list) {
      // Longe da vista não é preciso mexer o esqueleto todo.
      const d = Math.hypot(a.position.x - p.x, a.position.z - p.z);
      a.body.group.visible = d < 90;
      if (d < 45) a.body.update(dt);
    }
    for (const y of this.yarns) y.update(dt, this.game.world);
    const asking = this.asking();
    // O balão não pode denunciar quem está escondido.
    const show = asking && !asking.asleep && asking.task?.kind !== 'esconder' && asking.position.distanceTo(p) < 14;
    this.thought.show(show ? story.describeRequest(this.saved.request).icon : null);
    if (show) {
      const { sprite } = this.thought;
      asking.body.above(sprite.position).y += 0.32 + 0.025 * Math.sin(performance.now() / 420);
      sprite.scale.setScalar(0.46);
    }
    this.effects.update(dt);
    if (this.day !== clock.day) {
      this.day = clock.day;
      for (const h of this.habitats()) this.populate(h);
      if (!this.game.waiting) this.sunrise();
    }
  }
}

function hash(text) {
  let h = 7;
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h || 1;
}
