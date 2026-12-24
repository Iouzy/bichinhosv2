import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../src/animals/life/needs.js';
import { SPECIES } from '../src/animals/species/index.js';
import { WARDROBE, wool } from '../src/animals/wardrobe.js';
import { Critter } from '../src/animals/life/Critter.js';
import { Body } from '../src/animals/sdf.js';
import { expandBones } from '../src/animals/rig.js';
import { KNOWN_AT, NATURES, findGift, giftWait } from '../src/animals/life/nature.js';
import { Ring, Train, hasRoom } from '../src/animals/life/play.js';
import * as family from '../src/animals/life/family.js';
import * as story from '../src/animals/life/story.js';
import * as school from '../src/animals/life/tricks.js';
import { ACTIONS } from '../src/animals/poses.js';
import { ITEMS } from '../src/items/items.js';

test('estar fora nunca é castigo', () => {
  const a = life.newAnimal('gatinho', 'g', 'alperce');
  a.needs = { fome: 90, sono: 20, carinho: 30, diversao: 60 };
  life.drainAway(a, 500);
  assert.equal(a.needs.carinho, 30, 'o que já estava baixo não desce mais');
  assert.ok(a.needs.fome >= 40 && a.needs.diversao >= 40);
  assert.equal(a.needs.sono, 100);
});

test('as necessidades descem devagar e nunca chegam a zero', () => {
  const a = life.newAnimal('coelho', 'c', 'avela');
  life.drain(a, 60);
  assert.ok(a.needs.fome > 60);
  life.drain(a, 1e6);
  assert.ok(Object.values(a.needs).every((v) => v > 0));
});

test('estar perto dá confiança só até um limite', () => {
  const a = life.newAnimal('pato', 'p', 'amarelo');
  life.trust(a, 500, life.PRESENCE_TRUST);
  assert.equal(a.trust, life.PRESENCE_TRUST);
  life.trust(a, 34);
  assert.equal(life.trust(a, 5, life.PRESENCE_TRUST), 0, 'o limite não faz a confiança andar para trás');
  life.trust(a, 500);
  assert.equal(a.trust, 100);
});

test('cresce de cria a adulto e avisa nas mudanças de fase', () => {
  const a = Object.assign(life.newAnimal('gatinho', 'g', 'alperce'), { growth: 0 });
  a.needs = { fome: 90, sono: 90, carinho: 90, diversao: 90 };
  let changes = 0;
  for (let i = 0; i < 60; i++) if (life.grow(a, 60)) changes++;
  assert.equal(changes, 2);
  assert.equal(life.stage(a), 'adulto');
});

test('aproveita gravações antigas e ignora espécies desconhecidas', () => {
  const old = life.normalise({ adopted: true, name: 'Tufo', bond: 12, needs: { fome: 50, carinho: 40 } }, SPECIES);
  assert.equal(old.list[0].name, 'Tufo');
  assert.ok(old.list[0].adopted && old.list[0].needs.sono > 0);
  const odd = life.normalise({ list: [{ id: 'x', species: 'dragao' }] }, SPECIES);
  assert.deepEqual(odd.list.map((a) => a.species), ['gatinho']);
  assert.equal(life.normalise(null, SPECIES).list[0].trust, 100);
});

for (const [id, s] of Object.entries(SPECIES)) {
  test(`${id}: ossos, pele e gostos estão completos`, () => {
    const names = new Set(expandBones(s.bones).map((b) => b.name));
    for (const b of expandBones(s.bones)) assert.ok(!b.parent || names.has(b.parent), `${b.name} sem pai`);
    for (const shape of s.shapes) assert.ok(names.has(shape.bone), shape.bone);
    for (const kind of [s.food, ...s.treats]) assert.ok(ITEMS[kind], kind);
    const mesh = new Body(s.shapes).mesh(0.014);
    let floor = 1;
    for (let i = 1; i < mesh.positions.length; i += 3) floor = Math.min(floor, mesh.positions[i]);
    assert.ok(mesh.positions.every(Number.isFinite));
    assert.ok(Math.abs(floor) < 0.012, `os pés estão a ${floor} do chão`);
  });
}

test('o guarda-roupa tem cinco sítios, sem ids repetidos, e a lã uma cor por espécie', () => {
  assert.deepEqual(WARDROBE.map((s) => s.slot), ['cabeca', 'pescoco', 'corpo', 'cara', 'patas']);
  for (const { slot, options } of WARDROBE) {
    assert.equal(new Set(options.map((o) => o.id)).size, options.length, slot);
    for (const o of options) assert.ok(o.name && o.icon && /^#[0-9a-f]{6}$/.test(o.color), o.id);
  }
  assert.equal(new Set(Object.keys(SPECIES).map(wool)).size, Object.keys(SPECIES).length);
});

test('o ouriço fecha-se quando alguém chega e abre-se com sossego', () => {
  const gained = [];
  const hedgehog = Object.assign(Object.create(Critter.prototype), {
    state: { trust: 5, species: 'ourico' }, body: { play() {} }, goal: null,
    herd: { emote() {}, addTrust: (_, n) => gained.push(n) },
  });
  assert.equal(hedgehog.hide(4, 3.4), true);
  for (let i = 0; i < 20; i++) hedgehog.hide(3, 3.4);
  assert.ok(hedgehog.curled, 'enquanto alguém se mexe, não espreita');
  for (let i = 0; i < 12; i++) hedgehog.hide(3, 0);
  assert.equal(hedgehog.curled, false);
  assert.deepEqual(gained, [5]);
});

test('cada truque tem pose e cada espécie um talento', () => {
  for (const t of school.TRICKS) assert.ok(ACTIONS[t.pose], t.id);
  for (const id of Object.keys(SPECIES)) assert.ok(school.findTrick(school.TALENT[id]), id);
});

test('os truques aprendem-se com treino, e o talento poupa lições', () => {
  const lessons = (species, id) => {
    const a = life.newAnimal(species, 'x', 'y');
    let n = 1;
    while (!school.practise(a, id, () => 1).learned) n++;
    assert.ok(school.knows(a, id));
    assert.deepEqual(school.practise(a, id, () => 1), { ok: true, learned: false }, 'depois de aprender nunca falha');
    return n;
  };
  assert.equal(lessons('gatinho', 'senta'), 2);
  assert.equal(lessons('gatinho', 'deita'), 4);
  assert.equal(lessons('gatinho', 'pirueta'), 2);
});

test('a lição seguinte respeita a ligação e o que já vai a meio', () => {
  const a = life.newAnimal('coelho', 'x', 'y');
  assert.equal(school.nextLesson(a).id, 'senta');
  a.bond = 20;
  a.tricks = { senta: 100, deita: 25 };
  assert.equal(school.nextLesson(a).id, 'deita');
  a.bond = 0; a.tricks = { senta: 100 };
  assert.equal(school.nextLesson(a), null);
  assert.equal(life.normalise({ list: [{ id: 'g', species: 'gatinho', adopted: true }] }, SPECIES).list[0].tricks.senta, undefined);
});

test('cada feitio usa poses que existem e muda o ritmo das necessidades', () => {
  for (const [id, n] of Object.entries(NATURES)) {
    for (const h of n.habits) assert.ok(ACTIONS[h], `${id}: ${h}`);
    assert.ok(['brincar', 'comer', 'festas', 'vestir', 'truque'].includes(n.likes), id);
  }
  const eat = (nature) => { const a = { ...life.newAnimal('gatinho', 'g', 'x'), nature }; life.drain(a, 600); return a.needs.fome; };
  assert.ok(eat('guloso') < eat('meigo') && eat('meigo') < eat('calmo'));
});

test('as prendas existem na mochila e o curioso traz mais', () => {
  for (let r = 0; r < 1; r += 0.05) assert.ok(ITEMS[findGift(() => r)]);
  assert.ok(giftWait({ nature: 'curioso' }, () => 0.5) < giftWait({ nature: 'meigo' }, () => 0.5));
});

test('brincar juntos faz grandes amigos, uma só vez', () => {
  const a = life.newAnimal('gatinho', 'a', 'x'), b = life.newAnimal('raposa', 'b', 'x');
  assert.equal(life.bestFriend(a, [a, b]), null);
  const news = Array.from({ length: 8 }, () => life.befriend(a, b)).filter(Boolean);
  assert.equal(news.length, 1);
  assert.equal(life.bestFriend(a, [a, b]), 'b');
  assert.equal(life.bestFriend(b, [a, b]), 'a');
  assert.equal(life.bestFriend(a, [a]), null, 'só conta quem ainda cá está');
});

const pet = (id, more) => ({ ...life.newAnimal('gatinho', id, 'x', () => 0.3), adopted: true, bond: 30, ...more });

test('cada memória guarda-se uma vez, e uma por cada grande amigo', () => {
  const a = pet('a');
  assert.ok(story.remember(a, 'adotado', 1));
  assert.ok(!story.remember(a, 'adotado', 5));
  assert.ok(story.remember(a, 'amigo', 2, 'Tufo') && story.remember(a, 'amigo', 3, 'Pipoca') && !story.remember(a, 'amigo', 4, 'Tufo'));
  assert.deepEqual(story.memoriesOf(a).map((m) => m.day), [1, 2, 3]);
  for (const kind of story.MEMORY_KINDS) story.remember(a, kind, 9, 'senta');
  assert.ok(story.memoriesOf(a).every((m) => m.icon && m.text.endsWith('.')));
});

test('a ligação sobe de nível uma só vez e nunca desce', () => {
  const a = pet('a', { bond: 46 });
  assert.equal(story.levelUp(a).name, 'Bons amigos');
  assert.equal(story.levelUp(a), null);
  a.bond = 10;
  assert.equal(story.levelUp(a), null);
  a.bond = 100;
  assert.equal(story.levelUp(a).name, 'Inseparáveis');
});

test('os pedidos rodam entre os bichos e cumprem-se só pelo próprio', () => {
  const list = [pet('a'), pet('b'), pet('solto', { adopted: false })];
  const ctx = { treatsOf: () => ['racao', 'peixe'], places: { praia: {} } };
  const who = [1, 2, 3, 4].map((day) => story.newRequest(list, day, ctx).animal);
  assert.equal(new Set(who.slice(0, 2)).size, 2);
  assert.ok(!who.includes('solto'));
  assert.equal(story.newRequest([], 1, ctx), null);
  for (let r = 0; r < 1; r += 0.04) assert.ok(story.describeRequest(story.newRequest([pet('a')], 1, { ...ctx, random: () => r })).text);
  const wants = { animal: 'a', id: 'miminho', what: 'peixe', done: false };
  assert.ok(story.fulfils(wants, 'animal:comeu', { animal: 'a', kind: 'peixe' }));
  assert.ok(!story.fulfils(wants, 'animal:comeu', { animal: 'a', kind: 'racao' }));
  assert.ok(!story.fulfils(wants, 'animal:comeu', { animal: 'b', kind: 'peixe' }));
});

test('ao voltar há sempre boas notícias, e o que se acha tem limite', () => {
  const list = [pet('a', { friends: { b: 80 } }), pet('b')];
  const name = (s) => s.id;
  assert.deepEqual(story.newsWhileAway(list, 0.5, { name }), []);
  assert.deepEqual(story.newsWhileAway([], 50, { name }), []);
  const gifts = (hours) => story.newsWhileAway(list, hours, { name }).filter((l) => l.gift);
  assert.ok(gifts(1).length < gifts(9).length);
  assert.equal(gifts(24).length, gifts(720).length);
  assert.match(story.newsWhileAway(list, 24, { name })[0].text, /encostados/);
  assert.ok(gifts(24).every((l) => ITEMS[l.gift] && l.text.endsWith('.')));
});

test('só dois adultos amigos, e teus amigos, têm crias, com descanso e sem irmãos', () => {
  const grown = { growth: 1, bond: 60 };
  const a = pet('a', grown), b = pet('b', { ...grown, friends: { a: 80 } });
  assert.equal(family.readyPair([a, b], [], 5), null, 'ainda não são grandes amigos');
  a.friends = { b: 80 };
  assert.ok(family.readyPair([a, b], [], 5));
  assert.equal(family.readyPair([a, { ...b, growth: 0.5 }], [], 5), null);
  assert.equal(family.readyPair([a, { ...b, species: 'raposa' }], [], 5), null);
  const one = [{ parents: ['a', 'b'], day: 4 }];
  assert.equal(family.readyPair([a, b], one, 5), null);
  assert.ok(family.readyPair([a, b], one, 8));
  assert.equal(family.readyPair([a, b], [...one, { parents: ['a', 'b'], day: 8 }], 50), null);
  assert.equal(family.readyPair([{ ...a, parents: ['x', 'y'] }, { ...b, parents: ['x', 'y'] }], [], 5), null);
  assert.equal(family.readyPair([a, { ...b, parents: ['a', 'z'] }], [], 5), null);
});

test('a cria sai aos pais em todas as espécies', () => {
  for (const [id, { looks }] of Object.entries(SPECIES)) {
    const all = Object.values(looks);
    for (let r = 0.02; r < 1; r += 0.12) {
      const child = family.mixLooks(all[0], all.at(-1), () => r);
      assert.deepEqual(Object.keys(child).sort(), Object.keys(r < 0.5 ? all[0] : all.at(-1)).sort(), id);
      assert.ok(child.eyes.flat().every((c) => /^#[0-9a-f]{6}$/i.test(c)), id);
    }
  }
  const mum = pet('a', { nature: 'meigo' }), dad = pet('b', { nature: 'guloso' });
  const baby = family.birth(mum, dad, 'c', () => SPECIES.gatinho.looks.alperce);
  assert.ok(['meigo', 'guloso'].includes(baby.nature) && baby.adopted && life.stage(baby) === 'cria');
  assert.equal(life.bestFriend(mum, [mum, dad, baby]), 'c');
  const back = life.normalise(JSON.parse(JSON.stringify({ list: [mum, dad, baby], litters: [{ parents: ['a', 'b'], day: 1 }], request: { id: 'mar', day: 3 } })), SPECIES);
  assert.equal(back.litters.length, 1);
  assert.equal(back.request.day, 3);
  assert.deepEqual(back.list[2].look, baby.look);
});

test('insistir em festas a um bicho já cheio de mimo quase não conta', () => {
  const a = pet('a', { bond: 0 });
  a.needs.carinho = 100;
  for (let i = 0; i < 60; i++) life.fill(a, 'carinho', 24);
  assert.ok(a.bond < 8, `${a.bond}`);
  a.needs.carinho = 20;
  const before = a.bond;
  life.fill(a, 'carinho', 24);
  assert.ok(a.bond - before > 3);
});

test('o feitio de um bicho não se descobre nos primeiros minutos', () => {
  // Um gatinho acabado de adotar que come e recebe festas fica perto dos 16.
  assert.ok(KNOWN_AT > story.LEVELS[1].at);
});

/** Um bicho de faz de conta que chega sempre onde o mandam. */
const puppet = (x, z) => {
  const c = { position: { x, z }, state: { needs: { diversao: 40 } }, body: { radius: 0.3, species: { walk: 1 }, setMood() {}, play(a) { c.did = a; } }, goal: null, stop() { c.goal = null; }, turnTo() {}, go(gx, gz) { c.goal = { gx, gz }; c.position = { x: gx, z: gz }; } };
  return c;
};
const playOut = (game, members) => {
  for (const c of members) c.task = { game };
  let t = 0;
  while (game.step(0.1) && t < 60) { for (const c of game.members) game.guide(c, 0.1); t += 0.1; }
  return t;
};

test('a roda dá a volta, dança no fim e solta toda a gente', () => {
  const pets = [puppet(2, 0), puppet(-2, 1), puppet(0, -2)];
  let ok = null;
  const t = playOut(new Ring(pets, { x: 0, z: 0 }, { player: { x: 0, z: 0 }, done: (happy) => { ok = happy; } }), pets);
  assert.ok(t > 10 && t < 22, `${t}`);
  assert.equal(ok, true);
  assert.ok(pets.every((c) => c.did === 'dancar' && c.task === null && c.state.needs.diversao > 40));
});

test('a roda acaba se saíres do meio, e a fila se ficar só um', () => {
  const player = { x: 0, z: 0 }, pets = [puppet(2, 0), puppet(-2, 0)];
  const ring = new Ring(pets, player, { player });
  for (const c of pets) c.task = { game: ring };
  assert.ok(ring.step(0.1));
  player.x = 9;
  assert.equal(ring.step(0.1), false);
  const train = new Train(pets, [{ x: 1, z: 1 }]);
  for (const c of pets) c.task = { game: train };
  pets[0].task = null;
  assert.equal(train.step(0.1), false);
  assert.equal(pets[1].task, null);
});

test('só há roda onde há espaço', () => {
  assert.ok(hasRoom({ x: 0, z: 0 }, 2, () => false));
  assert.ok(!hasRoom({ x: 0, z: 0 }, 2, (x) => x > 1.5));
});
