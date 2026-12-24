import * as THREE from 'three';
import { Animal } from './Animal.js';
import { SPECIES } from './species/index.js';
import { Critter } from './life/Critter.js';
import { createEffects } from './life/effects.js';
import { createBowl, createYarn } from './life/props.js';
import { WARDROBE, findOption, wool } from './wardrobe.js';
import * as life from './life/needs.js';
import { KNOWN_AT, natureOf } from './life/nature.js';
import * as school from './life/tricks.js';

const MAX_PER_SPECIES = 3;
/** Caminhas do canto dos bichos, dentro de casa. */
const PET_BEDS = [{ x: 1004.25, z: 1.9 }, { x: 1002.7, z: 3.6 }, { x: 1004.3, z: 0.95 }];
const YARN_COLORS = ['#e4572e', '#3d8bd4', '#8a5cc7', '#e0a526'];
const STAGES = { cria: 'Cria', jovem: 'Jovem', adulto: 'Adulto' };
const FOOD_ICONS = { racao: '🥣', cenoura: '🥕', milho: '🌽', maca: '🍎', peixe: '🐟', biscoito: '🍪', concha: '🐚', baga: '🫐', flor: '🌼', cogumelo: '🍄' };
const GIFT_ICONS = { madeira: '🪵', novelo: '🧶' };
const FOOD_NAMES = { racao: 'ração', cenoura: 'cenouras', milho: 'milho', maca: 'maçãs', flor: 'flores', peixe: 'peixe', baga: 'bagas', cogumelo: 'cogumelos' };

/** Todos os bichos da ilha: os que vivem contigo e os que ainda andam à solta. */
export function createAnimals(game) {
  return new Herd(game);
}

class Herd {
  constructor(game) {
    this.game = game;
    this.group = new THREE.Group();
    this.effects = createEffects();
    this.group.add(this.effects.group);
    this.saved = game.save.animals = life.normalise(game.save.animals, SPECIES);
    this.list = [];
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
      this.spawn(state);
    }
    for (const habitat of this.habitats()) this.populate(habitat);
    if (away > 1) this.list.filter((a) => a.adopted && a.state.follow).forEach((a, i) => this.welcome(a, i));

    game.events.on('dormiu', () => this.slept());
  }

  habitats() { return this.game.world.habitats.filter((h) => SPECIES[h.species]); }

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
    const same = this.saved.list.filter((a) => a.species === species);
    if (same.some((a) => !a.adopted) || same.length >= MAX_PER_SPECIES) return;
    if ((this.saved.arrivals[species] ?? 0) > this.game.clock.day) return;
    const looks = Object.keys(SPECIES[species].looks);
    const free = looks.filter((l) => !same.some((a) => a.look === l));
    const pool = free.length ? free : looks;
    const state = life.newAnimal(species, `${species}-${this.saved.next++}`, pool[Math.floor(Math.random() * pool.length)]);
    this.saved.list.push(state);
    this.spawn(state);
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
      // Os que ficam em casa andam no alpendre ou lá dentro, conforme onde estiveres.
      if (!a.state.follow && now !== null && now !== 'casa') continue;
      a.task?.bowl?.hide();
      a.task?.yarn?.hide();
      a.dropGift();
      a.task = null; a.asleep = false; a.bed = a.booked = null;
      a.body.play('parado');
      if (a.state.follow) { this.fetch(a, 1.6); continue; }
      const at = now === 'casa' ? rooms.casa.spots.bichos : places.casa;
      a.home = { x: at.x, z: at.z, r: now === 'casa' ? 1.2 : 6 };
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
    this.game.notify(`${a.name} e ${b.name} são grandes amigos! 💕`);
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
      const s = a.adopted ? d : d * (a.state.trust >= 100 ? 0.15 : 0.45);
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
    if (this.menu?.animal === animal) return this.trickMenu(animal);
    const food = this.foodFor(animal);
    const eat = { id: 'comer', label: food ? 'Dar de comer' : 'Tem fome?', icon: FOOD_ICONS[food ?? animal.body.species.food] };
    if (!animal.adopted) {
      const wild = animal.species === 'cachorro' ? [{ id: 'brincar', label: 'Atirar um novelo', icon: '🧶' }, eat] : [eat];
      if (animal.state.trust >= 45) wild.unshift({ id: 'festas', label: 'Fazer festas', icon: '💛' });
      return wild;
    }
    const out = [{ id: 'festas', label: 'Fazer festas', icon: '💛' }, eat, { id: 'brincar', label: 'Brincar', icon: '🧶' }];
    if (animal.state.needs.fome < 45 && food) out.unshift(...out.splice(1, 1));
    out.push({ id: 'truques', label: 'Truques', icon: '🎓' });
    out.push(animal.state.follow ? { id: 'ficar', label: 'Fica em casa', icon: '🏡' } : { id: 'seguir', label: 'Vem comigo', icon: '👣' });
    return out;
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
      if (learned) this.game.notify(`${animal.name} aprendeu ${trick.lesson}!`);
      this.pleased(animal, 'truque');
      this.game.events.emit('animal:truque', { animal, trick: id, learned });
    } });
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
        this.wear(animal, 'pescoco', 'laco', wool(state.species));
        animal.begin('festas');
        body.setMood('apaixonado');
        body.play('saltar');
        this.effects.burst('coracao', body.above(), 9, { spread: 0.35, life: 1.8 });
        events.emit('animal:adotado', { animal });
        break;
      }
      case 'festas': {
        if (!animal.asleep) { animal.begin('festas'); body.setMood('apaixonado'); body.play('festas'); }
        this.effects.burst('coracao', body.above(), 4);
        if (state.adopted) { life.fill(state, 'carinho', 24); this.pleased(animal, 'festas'); }
        else this.addTrust(animal, animal.lastPet && performance.now() - animal.lastPet < 8000 ? 2 : 12);
        animal.lastPet = performance.now();
        events.emit('animal:festas', { animal });
        break;
      }
      case 'comer': this.feed(animal); break;
      case 'brincar': {
        if (state.needs.sono < 12) { this.game.notify(`${animal.name} está com muito sono para brincar.`); break; }
        const yarn = this.freeYarn();
        const from = player.position.clone().setY(player.position.y + 0.9);
        const dir = animal.position.clone().sub(player.position);
        yarn.throw(from, dir, 2.6);
        animal.begin('novelo', { yarn, count: 0 });
        body.setMood('feliz');
        if (state.adopted) { life.fill(state, 'diversao', this.game.bag.count('novelo') ? 45 : 32); this.pleased(animal, 'brincar'); }
        else this.addTrust(animal, animal.lastPlay && performance.now() - animal.lastPlay < 20000 ? 4 : 26);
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
        this.game.notify(`${animal.name} fica por casa.`);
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
      this.game.notify(`${animal.adopted ? animal.name : `O ${body.species.name.toLowerCase()}`} gosta de ${FOOD_NAMES[wanted]} ${FOOD_ICONS[wanted]}, mas não tens na mochila.`);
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
      events.emit('animal:comeu', { animal });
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
      nature: state.known ? { id: state.nature, name: natureOf(state).name, icon: natureOf(state).icon } : null,
      friend: this.friendOf(animal)?.name ?? null,
      wish: state.adopted ? null : life.WISHES[state.species] ?? null,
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
    if (id && !findOption(slot, id)) return false;
    (animal.state.wear ??= {})[slot] = id ? { id, color } : null;
    animal.body.wear(slot, id, color);
    if (id) this.pleased(animal, 'vestir');
    this.game.events.emit('animal:vestiu', { animal, slot, id });
    return true;
  }

  rename(animal, name) { animal.state.name = String(name).trim().slice(0, 16) || animal.state.name; }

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

  welcome(animal, i) {
    animal.begin('festas');
    animal.body.play('saltar');
    setTimeout(() => this.effects.burst('coracao', animal.body.above(), 6, { spread: 0.3 }), 600 + i * 250);
  }

  grew(animal) {
    const stage = life.stage(animal.state);
    this.effects.burst('estrela', animal.body.above(), 10, { spread: 0.4, life: 1.8 });
    this.game.notify(stage === 'adulto' ? `${animal.name} já é adulto!` : `${animal.name} cresceu!`);
    this.game.events.emit('animal:cresceu', { animal, stage });
  }

  slept() {
    for (const a of this.list) if (a.adopted) { a.state.needs.sono = 100; a.wakeUp(); }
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
    if (this.speed > 0.6 && speed > 0.1) {
      const want = Math.atan2(vx, vz);
      this.heading += Math.atan2(Math.sin(want - this.heading), Math.cos(want - this.heading)) * (1 - Math.exp(-3 * dt));
    }
    this.last.copy(p);
    this.face.set(p.x, p.y + 1.05, p.z);

    this.crossDoor();
    this.lessons(dt);

    const night = clock.hour < 6 || clock.hour >= 21.5;
    const followers = this.list.filter((a) => a.adopted && a.state.follow);
    for (const a of this.list) {
      const i = followers.indexOf(a), row = Math.floor(i / 3);
      const slot = { r: 1.7 + row * 1.1, angle: ((i % 3) - (Math.min(3, followers.length - row * 3) - 1) / 2) * 0.75 };
      this.discover(a);
      a.update(dt, { night, player: p, playerSpeed: this.speed, slot });
    }
    for (const a of this.list) {
      // Longe da vista não é preciso mexer o esqueleto todo.
      const d = Math.hypot(a.position.x - p.x, a.position.z - p.z);
      a.body.group.visible = d < 90;
      if (d < 45) a.body.update(dt);
    }
    for (const y of this.yarns) y.update(dt, this.game.world);
    this.effects.update(dt);
    if (this.day !== clock.day) {
      this.day = clock.day;
      for (const h of this.habitats()) this.populate(h);
    }
  }
}

function hash(text) {
  let h = 7;
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h || 1;
}
