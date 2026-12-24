import test from 'node:test';
import assert from 'node:assert/strict';
import { createEvents } from '../src/core/events.js';
import { createClock } from '../src/core/clock.js';
import { newSave } from '../src/core/save.js';
import { FAVOURITES, SHAKES, createSpots } from '../src/core/spots.js';
import { ITEMS, createBag } from '../src/items/items.js';
import { walk } from '../src/core/dance.js';
import { starfall } from '../src/world/weather.js';
import { STARS } from '../src/world/lanterns.js';
import { FIRESIDE } from '../src/quests/fireside.js';
import { SPECIES } from '../src/animals/species/index.js';

function visit(species = 'gatinho') {
  const save = { ...newSave(), decor: [], clock: { hour: 21, day: 3 } };
  const events = createEvents();
  const pet = { species, name: 'Mimi', adopted: true, body: { above: () => null }, state: { follow: true, bond: 10, needs: { fome: 20, carinho: 20, diversao: 20, sono: 50 } } };
  const player = { position: { x: 0, y: 0, z: 0 }, object: { rotation: { x: 0 } }, yaw: 0, seat: null, play() {}, face() {}, sit({ x, z, seat }) { this.seat = seat; this.position = { x, y: 0, z }; } };
  const seen = [];
  const game = { decor: { list: [] }, save, events, player, clock: createClock(save.clock), bag: createBag(save.bag, events), addCoins: (n) => (save.coins += n), world: { season: { id: 'verao' }, festivals: { eggs: [0, 1, 2, 3, 4].map((id) => ({ id, x: 500, z: id * 5, found: false })), castle: { x: 600, z: 0, build() {} }, igloo: { x: 700, z: 0, build() {} }, leaves: { x: 800, z: 0 }, layEggs() {}, jump() {} }, places: { fogueira: { seats: [{ x: 1, z: 0, yaw: 0, y: 0.4 }] }, lanternas: { x: 90, z: 0, r: 4 }, roseiral: { x: 50, z: 0, r: 8 }, cafe: { x: 900, z: 0, r: 5 }, gruta: { x: 950, z: 0, r: 3 }, cinema: { x: 990, z: 0, r: 8 }, aldeia: { x: 2500, z: 0, r: 8 }, pista: { x: 1500, z: 0, r: 5 }, praia: { x: 300, z: 0, r: 5 }, vizinho3: { x: 400, z: 0, r: 3 }, pedras: { x: 200, z: 0, r: 5 }, barco: { x: -90, z: 0 }, termas: { seats: [{ x: 0, z: 90, yaw: 0, y: -0.1 }] }, baloico: { seats: [{ x: 0, z: -90, yaw: 0, y: 0.6 }] } }, weather: { stars: 0, rainbow: 0 }, village: { lots: [{ species, door: { x: 2500, z: 0 } }], raise() {} }, habitats: [], balloon: { position: { x: 2000, y: 0, z: 0 }, home: { x: 2000, z: 0 }, craft: { rotation: { set() {} } }, park(x, z) { Object.assign(this.position, { x, y: 0, z }); } }, dancefloor: { center: (i) => ({ x: 1500 + (i % 3) - 1, z: Math.floor(i / 3) - 1 }), tileAt: (p) => Math.round(p.z + 1) * 3 + Math.round(p.x - 1499), flash() {} }, rainbow: { end: { x: 1200, z: 0, r: 1, here: false }, paint() {}, land() { this.end.here = true; } }, pumpkin: { x: 0, z: 300, grow() {} }, stones: { list: [{ species, x: 204, z: 0 }], light() {} }, swing: { rotation: { x: 0 } }, roses: { bushes: [{ species, x: 50, z: 0 }], grow() {} }, lanterns: { flying: false, setCount() {}, launch() {} } }, cam: { reset() {} }, hud: { openPanel: (id) => seen.push(id) }, animals: { list: [pet], fetch() {}, effects: { burst() {} } }, notify() {} };
  return { game, pet, seen, spots: createSpots(game) };
}

test('à fogueira conta-se uma história por noite, mesmo passando da meia-noite', () => {
  const { game, pet, seen, spots } = visit();
  assert.deepEqual(spots.seated(), []);
  spots.actions(game.player.position)[0].run();
  spots.seated()[0].run();
  assert.deepEqual(seen, ['livro']);
  assert.equal(pet.state.bond, 13);
  game.clock.skip(5); // duas da manhã: ainda é a mesma noite
  assert.deepEqual(spots.seated(), []);
  game.clock.skip(10); // de dia não há histórias
  assert.deepEqual(spots.seated(), []);
  for (let i = 0; i < FIRESIDE.length; i++) {
    game.clock.skip(i ? 24 : 9);
    spots.seated()[0].run();
  }
  assert.equal(spots.tales().length, FIRESIDE.length);
});

test('no café há um lanche por dia e o preferido fica descoberto', () => {
  const { game, pet, spots } = visit();
  const [good, other] = [SHAKES.find((s) => s.id === FAVOURITES.gatinho), SHAKES.find((s) => s.id !== FAVOURITES.gatinho)];
  assert.equal(spots.drink(other), false); // sem ingredientes
  for (const s of [good, other]) for (const [k, n] of Object.entries(s.cost)) game.bag.add(k, n);
  assert.equal(spots.drink(other), true);
  assert.equal(spots.tastes()[0].shake, null);
  assert.equal(spots.drink(good), false);
  game.clock.skip(24);
  assert.equal(spots.drink(good), true);
  assert.equal(spots.tastes()[0].shake, good);
  assert.equal(pet.state.bond, 16);
});

test('cada espécie tem um batido preferido que se pode fazer', () => {
  assert.deepEqual(Object.keys(FAVOURITES).sort(), Object.keys(SPECIES).sort());
  for (const id of Object.values(FAVOURITES)) assert.ok(SHAKES.some((s) => s.id === id), id);
  for (const s of SHAKES) for (const k of Object.keys(s.cost)) assert.ok(ITEMS[k], k);
});

test('a roseira cresce um bocado por dia e, em flor, dá flores', () => {
  const { game, pet, spots } = visit();
  const at = { x: 50, z: 1 };
  for (let day = 0; day < 5; day++) {
    spots.actions(at)[0].run();
    assert.deepEqual(spots.actions(at), []);
    game.clock.skip(24);
  }
  assert.equal(pet.state.bond, 10 + 4 * 2 + 8);
  const before = game.bag.count('flor');
  spots.actions(at)[0].run();
  assert.equal(game.bag.count('flor'), before + 2);
});

test('lança-se uma lanterna por noite e nove desenham o gato', () => {
  const { game, spots } = visit();
  const drawn = [];
  game.events.on('constelacao', ({ id }) => drawn.push(id));
  const at = { x: 90, z: 0 };
  spots.actions(at)[0].run(); // sem madeira nem flores não sai do chão
  assert.equal(game.save.spots.lanterns, 0);
  game.bag.add('madeira', 40);
  game.bag.add('flor', 40);
  for (let n = 1; n <= STARS + 1; n++) {
    spots.actions(at)[0].run();
    spots.update(0.1);
    assert.deepEqual(spots.actions(at), []);
    assert.deepEqual(drawn.length, n < 9 ? 0 : n < 19 ? 1 : n < STARS ? 2 : 3);
    game.clock.skip(24);
  }
  assert.deepEqual(drawn, ['gato', 'coelho', 'novelo']);
});

test('nas termas e no baloiço o descanso conta uma vez por dia, e ao sair tudo volta ao sítio', () => {
  const { game, pet, spots } = visit();
  const wait = (seconds) => {
    for (let t = 0; t < seconds; t += 0.1) spots.update(0.1);
  };
  spots.actions({ x: 0, z: 89 })[0].run();
  wait(20);
  assert.equal(pet.state.bond, 12);
  assert.equal(pet.state.needs.sono, 90);
  game.player.seat = null;
  spots.actions({ x: 0, z: -89 })[0].run();
  spots.seated()[0].run();
  wait(20);
  assert.equal(pet.state.bond, 14);
  assert.ok(game.player.position.y >= 0 && Math.abs(game.player.position.z + 90) < 2.3);
  wait(0.7);
  assert.equal(game.world.swing.rotation.x, game.player.object.rotation.x);
  game.player.seat = null;
  spots.update(0.1);
  assert.equal(game.world.swing.rotation.x, 0);
});

test('com um bicho a farejar, o mar dá a dobrar, uma vez por dia', () => {
  const at = { x: -90, z: 1 };
  const [alone, together] = [visit(), visit()];
  alone.pet.state.follow = false;
  for (const { spots } of [alone, together]) {
    spots.actions(at)[0].run();
    assert.deepEqual(spots.actions(at), []);
  }
  assert.equal(together.game.bag.count('novelo'), 2 * alone.game.bag.count('novelo'));
  assert.equal(alone.game.bag.count('novelo'), 1);
});

test('uma pedra só se acende com um amigo chegado da espécie dela', () => {
  const { game, pet, spots } = visit();
  const at = { x: 203, z: 0 };
  spots.actions(at)[0].run();
  assert.deepEqual(game.save.spots.paws, []);
  pet.state.bond = 40;
  spots.actions(at)[0].run();
  assert.deepEqual(game.save.spots.paws, ['gatinho']);
  assert.deepEqual(spots.actions(at), []);
});

test('a abóbora leva quatro dias a crescer e um a colher', () => {
  const { game, spots } = visit();
  for (let day = 0; day < 5; day++) {
    assert.equal(game.bag.count('sopa'), 0);
    spots.actions({ x: 0, z: 301 })[0].run();
    assert.deepEqual(spots.actions({ x: 0, z: 301 }), []);
    game.clock.skip(24);
  }
  assert.equal(game.bag.count('sopa'), 2);
  assert.equal(game.save.spots.pumpkin, 0);
});

test('há uma noite de estrelas em cada cinco e só um desejo por noite', () => {
  assert.equal([1, 2, 3, 4, 5, 6, 7].filter((day) => starfall(day, 22) === 1).length, 2);
  assert.equal(starfall(3, 2), 1); // a madrugada ainda é da noite do dia 2
  assert.equal(starfall(2, 2), 0);
  const { game, spots } = visit();
  const wishes = () => spots.actions({ x: 300, z: 0 }).filter((a) => a.id === 'estrela');
  assert.equal(wishes().length, 0);
  game.world.weather.stars = 1;
  wishes()[0].run();
  assert.equal(wishes().length, 0);
  assert.equal(game.bag.count('cristal'), 1);
});

test('o castelo faz-se em três dias e recomeça na estação seguinte', () => {
  const { game, pet, spots } = visit();
  game.clock.skip(48 - 12); // dia 5, a meio da manhã: começa outra estação
  spots.update(0.1);
  const at = { x: 602, z: 0 };
  for (let day = 0; day < 3; day++) {
    spots.actions(at)[0].run();
    assert.deepEqual(spots.actions(at), []);
    game.clock.skip(24);
    spots.update(0.1);
  }
  assert.deepEqual(spots.actions(at), []);
  assert.equal(pet.state.bond, 16);
  game.clock.skip(24);
  spots.update(0.1);
  assert.equal(game.save.spots.season.built, 0);
});

test('os cinco ovos do dia dão um novelo', () => {
  const { game, spots } = visit();
  game.world.season.id = 'primavera';
  for (let i = 0; i < 5; i++) spots.actions({ x: 500, z: i * 5 })[0].run();
  assert.equal(game.bag.count('novelo'), 1);
  assert.deepEqual(spots.actions({ x: 500, z: 0 }), []);
});

test('o quadro diz o que falta fazer e risca o que está feito', () => {
  const { game, spots } = visit();
  const find = (icon) => spots.agenda().find((it) => it.icon === icon);
  assert.equal(find('🌊').done, false);
  assert.equal(find('🔥').later, false); // são nove da noite
  spots.actions({ x: -90, z: 1 })[0].run();
  assert.equal(find('🌊').done, true);
  game.clock.skip(12);
  assert.equal(find('🔥').later, 'à noite');
  for (const it of spots.agenda()) assert.ok(it.text && Number.isFinite(it.place.r), it.icon);
});

test('numa visita só se aproveitam os sítios, sem levar nada', () => {
  const { game, spots } = visit();
  game.visit = { owner: 'Outra' };
  assert.deepEqual(spots.actions({ x: -90, z: 1 }), []);
  assert.equal(spots.actions({ x: 0, z: 0 })[0].id, 'fogueira');
});

test('cada arco-íris dá uma cor, e só uma vez por dia', () => {
  const { game, pet, spots } = visit();
  const at = { x: 1200, z: 1 };
  spots.update(0.1);
  assert.deepEqual(spots.actions(at), []);
  game.world.weather.rainbow = 1;
  for (let n = 1; n <= 7; n++) {
    spots.update(0.1);
    assert.equal(spots.agenda()[0].done, false);
    spots.actions(at)[0].run();
    assert.equal(game.save.spots.hues, n);
    assert.equal(spots.agenda()[0].done, true);
    assert.equal(game.world.rainbow.end.taken, true);
    game.clock.skip(24);
  }
  assert.equal(game.save.coins, 10 + 6 * 20 + 150);
  assert.equal(pet.state.bond, 10 + 6 * 3 + 9);
});

test('o caminho da dança vai sempre para o mosaico do lado e nunca volta logo atrás', () => {
  for (let n = 0; n < 60; n++) {
    const path = [4, ...walk(4, 9)];
    path.slice(1).forEach((t, i) => {
      const from = path[i];
      assert.equal(Math.abs((t % 3) - (from % 3)) + Math.abs(Math.floor(t / 3) - Math.floor(from / 3)), 1);
      assert.notEqual(t, path[i - 1]);
    });
  }
});

test('repetir três voltas na pista conta uma vez por dia, e à terceira falha acaba', () => {
  const { game, pet, spots } = visit();
  const shown = [];
  game.events.on('pista:nota', ({ tile }) => shown.push(tile));
  pet.begin = () => (pet.task = {});
  pet.body.setMood = () => {};
  const { player } = game;
  const wait = (s) => { for (let t = 0; t < s; t += 0.1) spots.update(0.1); };
  const step = (tile) => { Object.assign(player.position, game.world.dancefloor.center(tile)); spots.update(0.1); };
  Object.assign(player.position, { x: 1500, z: 2 });
  spots.actions(player.position)[0].run();
  assert.equal(spots.dancing, true);
  for (let round = 0; round < 3; round++) {
    shown.length = 0;
    wait(7);
    assert.equal(shown.length, 3 + round);
    [...shown].forEach(step);
  }
  assert.equal(game.save.coins, 35);
  assert.equal(pet.state.bond, 13);
  for (let miss = 0; miss < 3; miss++) {
    shown.length = 0;
    const back = Math.round(player.position.z + 1) * 3 + Math.round(player.position.x - 1499);
    wait(8);
    const wrong = [0, 1, 2, 3, 4, 5, 6, 7, 8].find((t) => t !== shown[0] && t !== back);
    step(wrong);
    step(back);
  }
  assert.equal(spots.dancing, false);
  assert.equal(game.save.spots.dance, 3);
});

test('do balão desce-se em terra livre, com a recompensa uma vez por dia', () => {
  const { game, pet, spots } = visit();
  const { world, player, events } = game;
  // A margem do mar fica logo ali ao lado.
  Object.assign(world, { heightAt: () => 2, isWater: (x) => x < 40, resolve: (p) => p });
  Object.assign(player, { velocity: { set() {} }, person: {}, seat: null });
  player.position = { x: 61, y: 2, z: 0, set(x, y, z) { Object.assign(this, { x, y, z }); } };
  Object.assign(pet, { position: { set() {} }, stop() {} });
  Object.assign(pet.body, { play() {}, setMood() {}, update() {}, group: { rotation: {} } });
  world.balloon.park(60, 60);
  let move = { x: 0, z: 0 };
  game.input = { move: () => move };
  game.cam.yaw = 0;
  let trips = 0;
  events.on('balao', () => trips++);
  const fly = (s) => { for (let t = 0; t < s; t += 0.05) spots.update(0.05); };
  for (let n = 0; n < 2; n++) {
    player.position.set(world.balloon.position.x + 1.7, 2, world.balloon.position.z);
    spots.actions(player.position).find((a) => a.id === 'balao').run();
    assert.equal(spots.flying, true);
    fly(12);
    assert.ok(world.balloon.position.y > 20);
    move = { x: -1, z: 0 };
    fly(4);
    move = { x: 0, z: 0 };
    spots.actions(player.position).find((a) => a.id === 'descer').run();
    fly(40);
    assert.equal(spots.flying, false);
    assert.equal(player.seat, null);
    assert.ok(!world.isWater(world.balloon.position.x, 0));
  }
  assert.equal(trips, 1);
  assert.equal(pet.state.bond, 13);
});

test('a casinha nasce com o bicho, melhora com a amizade e dá uma prenda por dia', () => {
  const { game, pet, spots } = visit();
  const news = [];
  game.events.on('casinha', ({ level }) => news.push(level));
  const at = { x: 2500, z: 0 };
  pet.adopted = false;
  spots.update(2);
  assert.equal(spots.actions(at)[0].id, 'lote');
  pet.adopted = true;
  spots.update(2);
  assert.deepEqual(spots.actions(at), []);
  // Chega como peça de jardim; depois de posta, há quem abra a porta.
  assert.equal(game.save.gifts['casinha:gatinho'], 1);
  const levels = [];
  const item = { type: 'casinha:gatinho', x: 610, z: 4, yaw: 0 };
  game.decor.list.push({ item, object: { userData: { level: (n) => levels.push(n) } } });
  game.save.decor.push(item);
  delete game.save.gifts['casinha:gatinho'];
  const door = { x: 610, z: 5.7 };
  spots.actions(door)[0].run();
  assert.equal(game.bag.count('peixe'), 1);
  assert.deepEqual(spots.actions(door), []);
  pet.state.bond = 90;
  spots.update(2);
  spots.update(2);
  assert.deepEqual(news, [1, 3]);
  assert.equal(levels.at(-1), 3);
  assert.equal(game.save.gifts['casinha:gatinho'], undefined);
  game.clock.skip(24);
  spots.actions(door)[0].run();
  assert.equal(game.bag.count('peixe'), 4);
});
