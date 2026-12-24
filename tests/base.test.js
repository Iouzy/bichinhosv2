import { daysUntil, monthDay } from '../src/quests/dates.js';
import { createPace } from '../src/core/pace.js';
import { readdirSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createEvents } from '../src/core/events.js';
import { createClock } from '../src/core/clock.js';
import { newest, openCloud } from '../src/core/cloud.js';
import { newSave, parseSave } from '../src/core/save.js';
import { createBag } from '../src/items/items.js';
import { FISH, bites, pickFish, recordFish } from '../src/items/fish.js';
import { GROW_SECONDS, cleanGarden, plotStage } from '../src/items/garden.js';
import { DEFAULT_LOOK, STYLES, normalizeLook, randomLook } from '../src/player/look.js';
import { WOOL } from '../src/quests/story.js';
import { TRACKS, playStep } from '../src/audio/music.js';

import { fitScreen, startPath } from '../src/core/homeCinema.js';
import { clearFraction } from '../src/core/FollowCamera.js';
import { DECOR } from '../src/items/decor.js';
import { packSave, unpackSave } from '../src/core/luggage.js';
import { cleanCode, cleanIsland, cleanPerson, cleanSpot, newCode } from '../src/net/protocol.js';
import { bringHome, visitSave } from '../src/net/visits.js';
import { EPISODES, TASKS, createDuo } from '../src/net/duo.js';
import { LETTERS } from '../src/quests/letters.js';
import { createDays } from '../src/quests/days.js';
import { CHAPTERS, createQuests } from '../src/quests/quests.js';

function fakeGame() {
  const save = newSave();
  const events = createEvents();
  const game = { world: { places: {} }, save, events, clock: createClock(save.clock), bag: createBag(save.bag, events), animals: { list: [] }, notify() {}, addCoins: (n) => (save.coins += n) };
  game.quests = createQuests(game);
  return game;
}

test('uma gravação estragada dá um jogo novo', () => {
  assert.deepEqual(parseSave('{nada'), newSave());
  assert.deepEqual(parseSave('{"version":99}'), newSave());
});

test('entre duas gravações ganha a mais recente', () => {
  const old = { lastSeen: 1 };
  const recent = { lastSeen: 2 };
  assert.equal(newest(old, recent), recent);
  assert.equal(newest(recent, old), recent);
  assert.equal(newest(recent, {}), recent);
});

test('sem conta, ou com a conta a falhar, joga-se só com o browser', async () => {
  assert.equal(await openCloud(undefined), null);
  assert.equal(await openCloud({ use: async () => null }), null);
  assert.equal(await openCloud({ use: async () => { throw new Error('não'); } }), null);
});

test('a gravação na conta lê o que lá está e guarda o que muda', async () => {
  let stored = '{"version":1}';
  const doc = { get: async () => ({ exists: true, data: () => ({ save: stored }) }), set: async (d) => (stored = d.save) };
  const cloud = await openCloud({ use: async (n) => (n === 'db' ? { doc: () => doc } : { id: async () => 'eu' }) });
  assert.equal(cloud.text, '{"version":1}');
  await cloud.store({ coins: 3 });
  assert.equal(stored, '{"coins":3}');
});

test('há sempre um peixe para morder, em todo o lado e a qualquer hora', () => {
  for (const where of ['mar', 'lago']) {
    for (let hour = 0; hour < 24; hour++) {
      for (const r of [0, 0.5, 0.9999]) {
        const { id, cm } = pickFish(where, hour, () => r);
        assert.ok(bites(FISH[id], where, hour));
        assert.ok(cm >= FISH[id].size[0] && cm <= FISH[id].size[1]);
      }
    }
  }
});

test('o diário guarda a primeira vez e o maior peixe', () => {
  const log = {};
  assert.deepEqual(recordFish(log, { id: 'avo', cm: 70 }), { fresh: true, record: false });
  assert.deepEqual(recordFish(log, { id: 'avo', cm: 80 }), { fresh: false, record: true });
  assert.deepEqual(log.avo, { n: 2, best: 80 });
});

test('o relógio passa da meia-noite para o dia seguinte', () => {
  const clock = createClock({ hour: 23, day: 1 });
  clock.skip(2);
  assert.equal(clock.day, 2);
  assert.equal(clock.label(), '01:00');
});

test('a mochila não deixa tirar o que não há', () => {
  const bag = createBag({}, createEvents());
  bag.add('baga', 2);
  assert.equal(bag.take('baga', 3), false);
  assert.equal(bag.take('baga', 2), true);
  assert.equal(bag.count('baga'), 0);
});

test('um canteiro só cresce depois de regado', () => {
  assert.equal(plotStage({ planted: false, watered: false, t: 0 }), 'vazio');
  assert.equal(plotStage({ planted: true, watered: false, t: 0 }), 'seco');
  assert.equal(plotStage({ planted: true, watered: true, t: GROW_SECONDS }), 'pronto');
});

test('a história faz-se do princípio ao fim só com eventos do jogo', () => {
  const game = fakeGame();
  game.save.days = { letters: LETTERS.length };
  for (let guard = 0; game.quests.now() && guard < 200; guard++) {
    const { chapter, step } = game.quests.now();
    const s = CHAPTERS[chapter - 1].steps[step];
    if (s.event === 'animal:adotado') game.animals.list.push({ adopted: true, species: s.species });
    if (s.event === 'animal:nome') game.save.seen.nome = true;
    game.events.emit(s.event, { ...s.match, animal: { species: s.species } });
  }
  assert.equal(game.quests.now(), null);
  assert.equal(game.quests.chapters().every((c) => c.done), true);
});

test('o terceiro arco espera pelas cartas', () => {
  const game = fakeGame();
  const i = CHAPTERS.findIndex((c) => c.letters);
  Object.assign(game.save.quests, { chapter: i, step: 0, told: i });
  game.save.days = { letters: CHAPTERS[i].letters - 1 };
  assert.equal(game.quests.now(), null);
  assert.equal(game.quests.nextPages(), null);
  assert.equal(game.quests.missing(), 1);
  game.save.days.letters++;
  assert.equal(game.quests.now().title, CHAPTERS[i].title);
  assert.ok(CHAPTERS.every((c) => (c.letters ?? 0) <= LETTERS.length));
});

test('adotar tudo cedo não deixa a história presa', () => {
  const game = fakeGame();
  game.animals.list.push(...Object.keys(WOOL).map((species) => ({ adopted: true, species })));
  game.events.emit('animal:adotado', {});
  assert.equal(game.quests.now().text, CHAPTERS[0].steps[2].text);
});

test('cada capítulo conta-se uma vez, com o nome do gatinho', () => {
  const game = fakeGame();
  assert.equal(game.quests.nextPages().title, CHAPTERS[0].title);
  assert.equal(game.quests.nextPages(), null);
  game.animals.list.push({ adopted: true, species: 'gatinho', name: 'Pipoca' });
  assert.match(game.quests.pagesOf(1).pages[0], /^Pipoca/);
});

test('a câmara para antes de uma parede e passa por cima do que é baixo', () => {
  const from = { x: 0, y: 1, z: 0 };
  const to = { x: 0, y: 3, z: 10 };
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);
  near(clearFraction(from, to, [{ x: 0, z: 6, r: 2, top: 5 }]), 0.355);
  near(clearFraction(from, to, [{ x: 0, z: 6, hw: 3, hd: 2, yaw: 0, top: 5 }]), 0.355);
  assert.equal(clearFraction(from, to, [{ x: 0, z: 6, r: 2, top: 1.5 }]), 1);
  assert.equal(clearFraction(from, to, [{ x: 9, z: 6, r: 2, top: 5 }]), 1);
});

test('qualquer aspeto guardado fica completo e válido', () => {
  assert.deepEqual(normalizeLook(null), DEFAULT_LOOK);
  const odd = normalizeLook({ skin: 'azul', height: 9, hairStyle: 'toString', hat: { id: 'cartola', color: 7 }, top: 'camisa' });
  assert.equal(odd.skin, DEFAULT_LOOK.skin);
  assert.equal(odd.height, 1);
  assert.equal(odd.hairStyle, DEFAULT_LOOK.hairStyle);
  assert.equal(odd.hat.id, 'cartola');
  assert.equal(odd.hat.color, DEFAULT_LOOK.hat.color);
});

test('a surpresa dá sempre um aspeto que se aguenta tal e qual', () => {
  for (let i = 0; i < 300; i++) {
    const look = randomLook();
    assert.deepEqual(normalizeLook(look), look);
  }
});

test('os três nós de um dia dão uma carta e uma prenda, uma só vez', () => {
  const game = fakeGame();
  game.save.quests.chapter = 1;
  const days = createDays(game, { today: () => '2026-03-01' });
  for (const k of days.plan()) for (let i = 0; i < k.n; i++) game.events.emit(k.event, {});
  assert.ok(days.plan().every((k) => k.done));
  const letter = days.takeLetter();
  assert.equal(letter.title, LETTERS[0].title);
  assert.equal(game.save.gifts[LETTERS[0].gift], 1);
  for (const k of days.plan()) for (let i = 0; i < k.n; i++) game.events.emit(k.event, {});
  assert.equal(days.takeLetter(), null);
  game.clock.skip(24);
  assert.ok(days.plan().every((k) => !k.done));
  // No mesmo dia real já não vem outra carta, vem um postal
  for (const k of days.plan()) for (let i = 0; i < k.n; i++) game.events.emit(k.event, {});
  assert.ok(days.takeLetter().coins);
  assert.equal(days.letters().length, 1);
});

test('a caixa do dia abre uma vez por dia real e faltar não estraga nada', () => {
  const game = fakeGame();
  let day = '2026-12-24';
  const days = createDays(game, { today: () => day });
  assert.equal(days.greet(), null); // ainda sem gatinho
  game.save.quests.chapter = 1;
  const first = days.greet();
  assert.ok(first.first && first.gifts.some((g) => g.type === 'pinheiro'));
  assert.equal(days.greet(), null);
  day = '2027-02-10';
  const later = days.greet();
  assert.equal(later.stamps, 2);
  assert.ok(!later.gifts.some((g) => g.type));
});

test('todas as prendas das cartas existem', () => {
  for (const l of LETTERS) assert.ok(DECOR[l.gift], l.gift);
});

const KITS = new Set(readdirSync('src/audio/sons').map((f) => /^nota-(\w+)-/.exec(f)?.[1]).filter(Boolean));

test('os discos têm sempre compassos certos e notas que se ouvem', () => {
  for (const [id, t] of Object.entries(TRACKS)) {
    if (!t.chords) continue;
    const steps = t.steps ?? 8;
    assert.equal(t.melody.length, t.chords.length, id);
    assert.ok(t.melody.every((bar) => bar.length === steps), id);
    for (let i = 0; i < steps * t.chords.length * 4; i++) for (const n of playStep(t, i).notes) assert.ok(Number.isFinite(n.n) && n.length > 0 && n.gain < 0.35 && KITS.has(n.kit), `${id} ${n.kit}`);
  }
});

test('uma horta antiga ou estragada não entra no jogo', () => {
  assert.deepEqual(cleanGarden([{ planted: true, watered: true, t: 5 }]), {});
  assert.deepEqual(cleanGarden({ '3,-4': { planted: true, watered: true, t: 1e9 }, 'x': { planted: 'milho' }, '1,1': { planted: 'constructor' }, '2,2': { planted: false } }), {
    '3,-4': { planted: 'cenoura', watered: true, t: GROW_SECONDS }, '1,1': { planted: 'cenoura', watered: false, t: 0 },
  });
});

test('os conjuntos vintage só usam peças que existem', () => {
  for (const { look } of Object.values(STYLES)) {
    const worn = normalizeLook(look);
    for (const [k, v] of Object.entries(look)) assert.deepEqual(worn[k], v, k);
  }
});

test('o cinema em casa abre a última sala, e só salas da Partilha', () => {
  assert.equal(startPath('/r/abcd1234/biblioteca'), '/r/abcd1234');
  for (const bad of [null, '/', '//mau.pt/r/abcd', 'https://mau.pt', '/r/AB', '/ilha/']) assert.equal(startPath(bad), '/');
});

test('o vídeo cabe no ecrã sem ficar esticado', () => {
  assert.deepEqual(fitScreen(1920, 1080), [1, 1]);
  assert.deepEqual(fitScreen(900, 1600).map((n) => +n.toFixed(3)), [0.316, 1]);
  assert.deepEqual(fitScreen(3200, 900), [1, 0.5]);
});

test('a mala leva o jogo inteiro e recusa códigos estragados', async () => {
  const save = { ...newSave(), coins: 77, animals: { list: [{ name: 'Açúcar 🍬', adopted: true }] } };
  const code = await packSave(save);
  assert.deepEqual(await unpackSave(` ${code.slice(0, 40)}\n${code.slice(40)} `), save);
  assert.equal(await unpackSave(code.slice(0, -20)), null);
  assert.equal(await unpackSave('olá'), null);
});

test('o que chega de outra ilha é limpo antes de entrar no jogo', () => {
  assert.equal(cleanCode(' ab-cd 23 '), 'ABCD23');
  assert.equal(cleanCode('ABC'), null);
  assert.equal(cleanCode('ABCD10'), null); // 1 e 0 não se usam
  assert.match(newCode(), /^[A-Z2-9]{6}$/);
  const island = cleanIsland({ decor: [{ type: 'fonte', x: 1, z: 2 }, { type: 'constructor', x: 1, z: 2 }, { type: 'fonte', x: 'a' }, null], clock: { day: -5, hour: 99 }, build: { floors: { '1,2': { p: 'x', c: 'url(x)', y: 3 }, 'a': {} }, walls: { '1,2,h': { k: '__proto__' } }, plots: { '4,4': 7 } }, garden: { '4,4': { planted: 'milho' } }, chapter: '9' }, DECOR);
  assert.deepEqual(island.decor, [{ type: 'fonte', x: 1, z: 2, yaw: 0 }]);
  assert.deepEqual([island.clock, island.chapter], [{ day: 1, hour: 23.99 }, 0]);
  assert.deepEqual(island.build, { floors: { '1,2': { p: 'soalho', c: '#c98a4b', y: 3 } }, walls: {}, roofs: {}, plots: { '4,4': {} }, hearths: {} });
  assert.equal(island.garden['4,4'].planted, 'milho');
  const SPECIES = { gatinho: { name: 'Gatinho', looks: { alperce: { base: '#ffaa00' } } } };
  const who = cleanPerson({ name: '  Ana   Maria comprida demais ', pets: [{ species: '__proto__' }, { species: 'gatinho', look: { base: 'url(x)' }, growth: 9 }] }, SPECIES);
  assert.equal(who.name.length, 16);
  assert.equal(who.pets.length, 1);
  assert.deepEqual([who.pets[0].look.base, who.pets[0].growth], ['#ffaa00', 1]);
  assert.deepEqual(cleanSpot({ x: NaN, z: 1e9 }), { x: 0, y: 0, z: 2000, yaw: 0, speed: 0 });
});

test('de uma visita só se traz o que é teu', () => {
  const own = { ...newSave(), coins: 5, decor: [{ type: 'banco' }], animals: { list: [{ id: 'g', species: 'gatinho', adopted: true, follow: true, bond: 10, needs: { fome: 1 } }] } };
  const save = visitSave(own, { island: cleanIsland({ decor: [{ type: 'fonte', x: 0, z: 0 }] }, DECOR) });
  save.coins = 20;
  save.animals.list[0].bond = 12;
  assert.equal(own.animals.list[0].bond, 10);
  bringHome(own, save);
  assert.deepEqual([own.coins, own.decor.length, own.decor[0].type, own.animals.list[0].bond, own.quests], [20, 1, 'banco', 12, null]);
});

test('um capítulo a dois acaba nas duas ilhas e só há um por dia', () => {
  const pair = [null, { host: 'casa' }].map((visit) => {
    const game = { ...fakeGame(), visit, player: { position: {}, seat: null } };
    game.puppets = { people: new Map([['x', {}]]), nearest: () => ({ act: '' }) };
    return game;
  });
  const wire = [];
  const [host, guest] = pair.map((game, i) => createDuo(game, { puppets: game.puppets, say: (m) => wire.push([1 - i, m]) }));
  const flow = () => {
    while (wire.length) {
      const [to, m] = wire.shift();
      [host, guest][to].hear[m.t](m);
    }
  };
  host.begin();
  host.tell();
  flow();
  assert.equal(guest.now().title, EPISODES[0].title);
  guest.hear.par({ e: 99, f: [] }); // capítulo que não existe
  pair[1].events.emit('visita:festas', {});
  flow();
  assert.deepEqual(host.now().tasks.map((t) => t.done), [true, false, false]);
  for (const id of EPISODES[0].tasks) host.hear.feito({ i: id });
  flow();
  for (const [i, duo] of [host, guest].entries()) {
    assert.equal(duo.told().length, 1);
    assert.equal(duo.takePage().title, EPISODES[0].title);
    assert.equal(pair[i].bag.count('novelo'), 1);
    assert.equal(duo.now(), null);
  }
  host.begin();
  assert.equal(host.now(), null);
  for (const e of EPISODES) assert.ok(e.tasks.every((t) => TASKS[t]) && (!e.gift || DECOR[e.gift]), e.title);
});

test('a resolução baixa só quando adianta', () => {
  const run = (pace, dt, seconds) => { for (let t = 0; t < seconds; t += dt()) pace.frame(dt()); };
  const fast = createPace();
  run(fast, () => 1 / 60, 20);
  assert.equal(fast.scale, 1);
  const heavy = createPace(); // o tempo de cada imagem acompanha os píxeis
  run(heavy, () => 0.035 * heavy.scale ** 2, 20);
  assert.ok(heavy.scale < 1 && 0.035 * heavy.scale ** 2 <= 1 / 42);
  const capped = createPace(); // ecrã preso a 30 imagens por segundo
  run(capped, () => 1 / 30, 20);
  assert.equal(capped.scale, 1);
});

test('os conjuntos guardados numa visita juntam-se aos que já havia', () => {
  const own = newSave();
  own.outfits = [{ from: 'Ana' }];
  const save = visitSave(own, { island: { decor: [], home: {}, clock: { day: 1, hour: 9 }, guesthouse: {}, chapter: 1, found: [] } });
  save.outfits.push({ from: 'Rui' });
  bringHome(own, save);
  assert.deepEqual(own.outfits.map((o) => o.from), ['Ana', 'Rui']);
});

test('os dias especiais contam até à próxima vez, mesmo a 29 de fevereiro', () => {
  assert.deepEqual([monthDay('1999-02-29'), monthDay('02-29'), monthDay('2026-13-01'), monthDay('2026-04-31'), monthDay('')], ['02-29', '02-29', null, null, null]);
  assert.deepEqual([daysUntil('12-24', '2026-12-24'), daysUntil('12-23', '2026-12-24'), daysUntil('01-01', '2026-12-31'), daysUntil('02-29', '2027-02-28')], [0, 364, 1, 1]);
});

test('ao sair, a gravação na conta espera pela que ainda vai a meio e fica a última', async () => {
  const { openCloud } = await import('../src/core/cloud.js');
  const written = [];
  const doc = { get: async () => ({ exists: false }), set: (d) => new Promise((yes) => setTimeout(() => (written.push(JSON.parse(d.save).n), yes()), 20)) };
  const cloud = await openCloud({ use: async (what) => (what === 'db' ? { doc: () => doc } : { id: async () => 'eu' }) });
  cloud.store({ n: 1 });
  await cloud.store({ n: 2 }, true);
  assert.deepEqual(written, [1, 2]);
});
