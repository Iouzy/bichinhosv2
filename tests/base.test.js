import test from 'node:test';
import assert from 'node:assert/strict';
import { createEvents } from '../src/core/events.js';
import { createClock } from '../src/core/clock.js';
import { newest, openCloud } from '../src/core/cloud.js';
import { newSave, parseSave } from '../src/core/save.js';
import { createBag } from '../src/items/items.js';
import { FISH, bites, pickFish, recordFish } from '../src/items/fish.js';
import { GROW_SECONDS, plotStage } from '../src/items/garden.js';
import { CHAPTERS, createQuests, wishesFor } from '../src/quests/quests.js';

function fakeGame() {
  const save = newSave();
  const events = createEvents();
  const game = { save, events, clock: createClock(save.clock), bag: createBag(save.bag, events), animals: { list: [] }, notify() {}, addCoins: (n) => (save.coins += n) };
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
  for (let guard = 0; game.quests.now() && guard < 200; guard++) {
    const { chapter, step } = game.quests.now();
    const s = CHAPTERS[chapter - 1].steps[step];
    if (s.event === 'animal:adotado') game.animals.list.push({ adopted: true });
    if (s.event === 'animal:nome') game.save.seen.nome = true;
    game.events.emit(s.event, { ...s.match, animal: {} });
  }
  assert.equal(game.quests.now(), null);
});

test('adotar tudo cedo não deixa a história presa', () => {
  const game = fakeGame();
  game.animals.list.push(...Array.from({ length: 4 }, () => ({ adopted: true })));
  game.events.emit('animal:adotado', {});
  assert.equal(game.quests.now().text, CHAPTERS[0].steps[2].text);
});

test('há três desejos diferentes por dia', () => {
  for (let day = 1; day < 20; day++) assert.equal(new Set(wishesFor(day).map((w) => w.id)).size, 3);
});
