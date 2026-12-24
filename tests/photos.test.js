import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { SIGHTS, createPhotos, createShoebox } from '../src/core/photos.js';
import { createWorld } from '../src/world/index.js';

test('a caixa das fotografias aguenta armazenamento estragado ou cheio', () => {
  const broken = createShoebox({ getItem: () => '{nada', setItem() { throw new Error('cheio'); } });
  broken.set('praia', 'data:x');
  assert.equal(broken.get('praia'), 'data:x');
  assert.equal(broken.get('cais'), null);
});

test('cada sítio do álbum existe e só se oferece enquanto falta a fotografia', () => {
  const world = createWorld({ scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), quality: 'baixa' });
  const game = { save: {}, world, animals: { list: [] }, events: {} };
  const photos = createPhotos(game, createShoebox({ getItem: () => null, setItem() {} }));
  for (const id of SIGHTS) {
    const offers = () => photos.actions(world.places[id]).some((a) => a.id === 'foto');
    assert.ok(offers(), id);
  }
  for (const id of SIGHTS) game.save.photos[id] = { day: 1, names: [] };
  assert.deepEqual(photos.actions(world.places.praia), []);
  assert.equal(photos.pages().filter((p) => p.taken).length, SIGHTS.length);
  photos.again('praia');
  assert.equal(photos.actions(world.places.praia).length, 1);
});
