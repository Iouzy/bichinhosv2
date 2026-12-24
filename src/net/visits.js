import { newSave } from '../core/save.js';
import { DECOR } from '../items/decor.js';
import { GROW_SECONDS } from '../items/garden.js';
import { ITEMS } from '../items/items.js';
import { localDay } from '../quests/days.js';
import { SPECIES, createPuppets } from './puppets.js';
import { createDuo } from './duo.js';
import { cleanCode, cleanDecor, cleanIsland, cleanName, cleanPerson, cleanSpot, cleanText, newCode } from './protocol.js';
import { CLOSED, connect } from './transport.js';

const EVERY = 0.12; // segundos entre posições
const CLOCK_EVERY = 8;
const RETRY = [1, 2, 4, 8, 15]; // segundos até voltar a tentar
const GESTURES = { acenar: 'Acenar', mimo: 'Abraçar', vaidade: 'Dar uma voltinha', apanhar: 'Fazer uma vénia' };
export { GESTURES };

const round = (v) => Math.round(v * 100) / 100;
const petInfo = ({ id, species, look, name, growth, wear }) => ({ id, species, look, name, growth, wear });

/** Bate à porta de uma ilha e espera que ela se mostre: `{ line, id, island }`. */
export function knock(code) {
  return new Promise((yes, no) => {
    const line = connect({ code });
    const timer = setTimeout(() => (line.close(), no(new Error('A ilha não respondeu. Experimenta outra vez.'))), 12000);
    let id = null;
    line.onclose = (why) => (clearTimeout(timer), no(new Error(CLOSED[why] ?? 'Não consegui chegar a essa ilha.')));
    line.onmessage = (m) => {
      if (m.t === 'ola') id = m.id;
      if (m.t !== 'ilha') return;
      clearTimeout(timer);
      // O que chegar enquanto a ilha se monta fica à espera
      const early = [];
      line.onmessage = (later) => early.push(later);
      line.onclose = (why) => early.push({ fechou: why });
      yes({ code, line, id, host: m.de, early, island: cleanIsland(m.ilha, DECOR), owner: cleanName(m.nome) });
    };
  });
}

/** O jogo de quem visita: a ilha é da outra pessoa, a mochila e o aspeto são os teus. */
export function visitSave(own, { island }) {
  const pet = own.animals?.list?.find((a) => a.adopted && a.follow);
  return {
    ...newSave(), ...structuredClone({ coins: own.coins, bag: own.bag, fish: own.fish, look: own.look, name: own.name, track: own.track, muted: own.muted, quality: own.quality, visitDay: own.visitDay, outfits: own.outfits, photos: own.photos ?? {}, gifts: own.gifts ?? {}, duo: own.duo }),
    seen: { ajuda: true, aspeto: true, nome: true }, lastSeen: Date.now(),
    animals: { list: pet ? [structuredClone(pet)] : [], next: 1 },
    decor: island.decor, build: island.build, garden: island.garden, clock: island.clock, guesthouse: island.guesthouse, spots: { ...structuredClone(own.spots ?? {}), homes: island.homes }, secrets: island.found, party: island.party, candles: own.candles,
    quests: { chapter: island.chapter, step: 0, n: 0, told: 999 },
  };
}

/** O que se traz de uma visita volta à tua gravação; a tua ilha fica como estava. */
export function bringHome(own, save) {
  for (const k of ['coins', 'bag', 'fish', 'look', 'track', 'muted', 'quality', 'visitDay', 'photos', 'gifts', 'duo', 'outfits', 'candles']) if (save[k] !== undefined) own[k] = save[k];
  const pet = save.animals.list.find((a) => a.adopted);
  const mine = pet && own.animals.list.find((a) => a.id === pet.id);
  if (mine) Object.assign(mine, { bond: pet.bond, needs: pet.needs });
  return own;
}

export function createVisits(game) {
  const { visit, save, events } = game;
  const puppets = createPuppets(game.scene);
  let line = null;
  let state = 'fechada'; // fechada, a abrir, aberta, a voltar, visita
  let me = null;
  let tick = 0;
  let clockTick = 0;
  let tries = 0;
  let retry = 0;
  const sent = {}; // o que as visitas já sabem da ilha

  const pets = () => (visit ? game.animals.list.filter((a) => a.adopted) : game.animals.list.filter((a) => a.adopted).slice(0, 40));
  const self = () => ({ t: 'eu', nome: save.name, look: save.look, pets: pets().map((a) => petInfo(a.state)) });
  let selfKey = '';
  const say = (m) => line?.send(m);

  const duo = createDuo(game, { puppets, say });

  const island = () => ({ decor: save.decor, build: save.build, garden: save.garden, clock: { day: game.clock.day, hour: game.clock.hour }, guesthouse: save.guesthouse, chapter: save.quests.chapter, found: save.secrets, homes: save.spots?.homes ?? {}, party: game.dates?.now() ?? [] });

  const HEAR = {
    feito: duo.hear.feito,
    par: (m) => visit && m.de === visit.host && duo.hear.par(m),
    ola: ({ id }) => {
      me = id;
      tries = 0;
      if (visit) return;
      state = 'aberta';
      events.emit('visita:estado', {});
    },
    entrou: ({ id }) => {
      if (id === me) return;
      if (!visit) say({ t: 'ilha', para: id, nome: save.name, ilha: island() });
      say({ ...self(), para: id });
    },
    saiu: ({ id }) => {
      const p = puppets.people.get(id);
      if (p) game.notify(`${p.name} foi para casa.`);
      puppets.remove(id);
      events.emit('visita:estado', {});
    },
    eu: (m) => {
      const known = puppets.people.has(m.de);
      const info = cleanPerson({ name: m.nome, look: m.look, pets: m.pets }, SPECIES);
      puppets.set(m.de, info);
      if (known) return;
      game.notify(visit ? `${info.name} está aqui!` : `${info.name} chegou à tua ilha! 👋`);
      events.emit('visita:chegou', { name: info.name });
      duo.begin();
      duo.tell();
      if (visit && m.para) say(self()); // quem já cá estava ainda não me conhece
    },
    aqui: (m) => puppets.move(m.de, {
      spot: spotOf(m.p), seat: Math.min(2, Math.max(0, Number(m.s) || 0)),
      pets: (Array.isArray(m.b) ? m.b : []).slice(0, 40).map((b) => ({ spot: spotOf(b), action: typeof b?.[5] === 'string' ? b[5] : '' })),
    }),
    gesto: (m) => Object.hasOwn(GESTURES, m.g) && puppets.people.get(m.de)?.person.play(m.g),
    diz: (m) => {
      const p = puppets.people.get(m.de);
      const text = cleanText(m.x);
      if (p && text) hear(p, text);
    },
    hora: (m) => {
      if (!visit || m.de !== visit.host) return;
      const { clock } = cleanIsland({ clock: m.c }, DECOR);
      if (clock.day === game.clock.day && Math.abs(clock.hour - game.clock.hour) < 0.15) return;
      Object.assign(save.clock, clock);
    },
    decor: (m) => visit && m.de === visit.host && game.decor.sync(cleanDecor(m.d, DECOR)),
    casa: (m) => visit && m.de === visit.host && game.build.sync(m.b),
    horta: (m) => visit && m.de === visit.host && game.garden.sync(m.g),
    prenda: (m) => {
      const p = puppets.people.get(m.de);
      const n = Math.min(20, Math.max(1, Math.round(Number(m.n)) || 1));
      if (!p || !Object.hasOwn(ITEMS, m.k ?? '')) return;
      game.bag.add(m.k, n);
      game.notify(`${p.name} deu-te ${ITEMS[m.k].icon} ${n} × ${ITEMS[m.k].name.toLowerCase()}!`);
      events.emit('visita:prenda', { kind: m.k, n });
    },
    festas: (m) => {
      const p = puppets.people.get(m.de);
      const pet = game.animals.list.find((a) => a.id === m.b && a.adopted);
      if (!p || !pet) return;
      pet.state.bond = Math.min(100, pet.state.bond + 0.5);
      game.animals.effects.burst('coracao', pet.body.above(), 6, { spread: 0.3 });
      game.notify(`${p.name} fez festas a ${pet.name} ❤️`);
    },
  };

  const spotOf = (a) => cleanSpot({ x: a?.[0], y: a?.[1], z: a?.[2], yaw: a?.[3], speed: a?.[4] });

  function hear(p, text) {
    game.hud.say({ position: p.person.object.position, height: 1.9 }, text);
    events.emit('visita:disse', { name: p.name, text });
  }

  function listen(l) {
    line = l;
    l.onmessage = (m) => m && Object.hasOwn(HEAR, m.t ?? '') && HEAR[m.t](m);
    l.onclose = (why) => {
      line = null;
      if (visit) return game.goHome(CLOSED[why] ?? 'Perdeu-se a ligação à ilha.');
      puppets.clear();
      if (state === 'fechada') return;
      if (CLOSED[why] || tries >= RETRY.length) {
        state = 'fechada';
        game.notify(CLOSED[why] ?? 'Não consegui abrir a ilha às visitas. Vê se há internet.');
      } else {
        state = 'a voltar';
        retry = RETRY[tries++];
      }
      events.emit('visita:estado', {});
    };
  }

  const dial = () => listen(connect({ code: save.island.code, host: true, key: save.island.key }));

  if (visit) {
    state = 'visita';
    me = visit.id;
    listen(visit.line);
    say(self());
    queueMicrotask(() => {
      for (const m of visit.early.splice(0)) 'fechou' in m ? line?.onclose(m.fechou) : line?.onmessage(m);
    });
  }

  /** Uma vez por dia real, encontrarem-se dá um nó aos dois. */
  function meet() {
    const today = localDay();
    if (save.visitDay === today || !puppets.nearest(game.player.position, 2.5)) return;
    save.visitDay = today;
    game.bag.add('novelo', 1);
    game.addCoins(15);
    game.player.play('acenar');
    game.notify('Um nó a dois! +1 🧶 +15 🪙');
    events.emit('visita:no', {});
  }

  return {
    get state() {
      return state;
    },
    get code() {
      return visit ? visit.code : save.island?.code ?? null;
    },
    owner: visit?.owner ?? null,
    duo,
    people: () => [...puppets.people.values()],
    /** Abre a tua ilha: o código fica sempre o mesmo até pedires outro. */
    open(fresh = false) {
      if (visit) return;
      if (fresh || !cleanCode(save.island?.code)) save.island = { code: newCode(), key: crypto.randomUUID() };
      state = 'a abrir';
      tries = 0;
      dial();
    },
    close() {
      state = 'fechada';
      line?.close();
      line = null;
      puppets.clear();
      events.emit('visita:estado', {});
    },
    leave() {
      if (line) line.onclose = null;
      line?.close();
    },
    talk(text) {
      const clean = cleanText(text);
      if (!clean) return;
      say({ t: 'diz', x: clean });
      game.hud.say({ position: game.player.position, height: 1.9 }, clean);
    },
    gesture(g) {
      game.player.play(g);
      say({ t: 'gesto', g });
    },
    give(id, kind) {
      const p = puppets.people.get(id);
      if (!p || !line || !game.bag.take(kind, 1)) return;
      say({ t: 'prenda', para: id, k: kind, n: 1 });
      events.emit('visita:deu', { kind });
      game.player.play('apanhar');
      game.notify(`Deste ${ITEMS[kind].icon} a ${p.name}.`);
    },
    actions(pos) {
      const out = [];
      const p = puppets.nearest(pos, 2.4);
      if (p) out.push({ id: 'pessoa', label: `Estar com ${p.name}`, icon: '💞', run: () => game.hud.openPanel('pessoa', p.id) });
      const found = puppets.nearestPet(pos, 1.8);
      if (found) out.push({ id: 'festas-visita', label: `Fazer festas a ${found.pet.name}`, icon: '💛', run: () => {
        game.player.face(found.pet.body.group.position);
        game.player.play('mimo');
        found.pet.body.play('falar');
        game.animals.effects.burst('coracao', found.pet.body.above(), 6, { spread: 0.3 });
        events.emit('animal:falou', { animal: { position: found.pet.body.group.position }, species: found.pet.species, text: SPECIES[found.pet.species].sound });
        say({ t: 'festas', para: found.person.id, b: found.pet.id });
        events.emit('visita:festas', {});
      } });
      return out;
    },
    update(dt) {
      puppets.group.visible = !game.uiRoot.classList.contains('filme');
      puppets.update(dt);
      if (state === 'a voltar' && (retry -= dt) <= 0) {
        state = 'a abrir';
        dial();
      }
      if (!line || (!visit && state !== 'aberta')) return;
      meet();
      duo.update();
      if ((tick -= dt) > 0) return;
      tick = EVERY;
      if (!puppets.people.size) return;
      const { player } = game;
      const mine = pets();
      const key = JSON.stringify([save.name, save.look, mine.map((a) => petInfo(a.state)).map(({ growth, ...a }) => a)]);
      if (key !== selfKey) {
        selfKey = key;
        say(self());
      }
      const at = (o, yaw, speed) => [round(o.x), round(o.y), round(o.z), round(yaw), round(speed)];
      say({ t: 'aqui', p: at(player.position, player.object.rotation.y, player.person.speed), s: player.seat?.y ?? 0, b: mine.map((a) => [...at(a.position, a.body.group.rotation.y, a.body.speed), a.body.action]) });
      if (visit) return;
      if ((clockTick -= EVERY) <= 0) {
        clockTick = CLOCK_EVERY;
        say({ t: 'hora', c: { day: game.clock.day, hour: game.clock.hour } });
      }
      // Só vai o que mudou. A horta cresce sozinha: conta o que lá está, não o tamanho.
      const news = { decor: [save.decor, { d: save.decor }], casa: [save.build, { b: save.build }], horta: [Object.entries(save.garden).map(([k, p]) => [k, p.planted, p.watered, p.t >= GROW_SECONDS]), { g: save.garden }] };
      for (const [t, [what, message]] of Object.entries(news)) {
        const now = JSON.stringify(what);
        if (sent[t] !== undefined && sent[t] !== now) say({ t, ...message });
        sent[t] = now;
      }
    },
  };
}
