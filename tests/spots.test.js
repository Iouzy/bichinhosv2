import test from 'node:test';
import assert from 'node:assert/strict';
import { createEvents } from '../src/core/events.js';
import { createClock } from '../src/core/clock.js';
import { newSave } from '../src/core/save.js';
import { FAVOURITES, SHAKES, createSpots } from '../src/core/spots.js';
import { ITEMS, createBag } from '../src/items/items.js';
import { FIRESIDE } from '../src/quests/fireside.js';
import { SPECIES } from '../src/animals/species/index.js';

function visit(species = 'gatinho') {
  const save = { ...newSave(), clock: { hour: 21, day: 3 } };
  const events = createEvents();
  const pet = { species, name: 'Mimi', adopted: true, body: { above: () => null }, state: { follow: true, bond: 10, needs: { fome: 20, carinho: 20, diversao: 20 } } };
  const player = { position: { x: 0, z: 0 }, yaw: 0, seat: null, sit({ x, z, seat }) { this.seat = seat; this.position = { x, z }; } };
  const seen = [];
  const game = { save, events, player, clock: createClock(save.clock), bag: createBag(save.bag, events), world: { places: { fogueira: { seats: [{ x: 1, z: 0, yaw: 0, y: 0.4 }] } } }, cam: { reset() {} }, hud: { openPanel: (id) => seen.push(id) }, animals: { list: [pet], fetch() {}, effects: { burst() {} } }, notify() {} };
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
