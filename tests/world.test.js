import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createWorld } from '../src/world/index.js';

const world = createWorld({ scene: new THREE.Scene(), quality: 'baixa' });

test('os sítios do contrato existem e estão em terra firme', () => {
  for (const id of ['casa', 'caixa', 'taca', 'cama', 'bosque', 'praia', 'praca', 'horta', 'cais', 'banca', 'vizinho1', 'vizinho2', 'vizinho3']) {
    const place = world.places[id];
    assert.ok(place, id);
    assert.equal(world.isWater(place.x, place.z), false, id);
  }
  assert.ok(world.isWater(world.places.lago.x, world.places.lago.z));
});

test('todos os caminhos se fazem a pé, pontes incluídas', () => {
  const step = 0.75;
  const key = (i, j) => `${i},${j}`;
  const seen = new Set([key(0, 0)]);
  const queue = [[0, 0]];
  const free = (x, z) => {
    if (Math.hypot(x, z) > 125 || world.isWater(x, z)) return false;
    const pos = { x, z };
    world.resolve(pos, 0.3);
    return Math.hypot(pos.x - x, pos.z - z) < 0.3;
  };
  while (queue.length) {
    const [i, j] = queue.pop();
    for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
      if (seen.has(key(a, b)) || !free(world.spawn.x + a * step, world.spawn.z + b * step)) continue;
      seen.add(key(a, b));
      queue.push([a, b]);
    }
  }
  const reachable = (x, z, r) => [...seen].some((k) => {
    const [i, j] = k.split(',').map(Number);
    return Math.hypot(world.spawn.x + i * step - x, world.spawn.z + j * step - z) < r;
  });
  for (const place of Object.values(world.places)) assert.ok(reachable(place.x, place.z, place.r + 1), place.id);
  for (const h of world.habitats) assert.ok(reachable(h.x, h.z, 2), h.species);
  for (const p of world.pickups) assert.ok(reachable(p.x, p.z, 1.6), p.id);
});

test('ninguém fica dentro das casas nem dos troncos', () => {
  const pos = { x: world.places.casa.x, z: world.places.casa.z + 2 };
  world.resolve(pos, 0.3);
  assert.ok(Math.hypot(pos.x - world.places.casa.x, pos.z - world.places.casa.z) > 3);
});

test('o que se apanha desaparece e volta a nascer', () => {
  const item = world.pickups[0];
  assert.ok(world.take(item.id));
  assert.equal(item.ready, false);
  assert.ok(!world.take(item.id));
  for (let i = 0; i < 300; i++) world.update(1, { hour: 12, playerPos: new THREE.Vector3() });
  assert.equal(item.ready, true);
});

test('há de tudo para apanhar', () => {
  for (const kind of ['baga', 'madeira', 'flor', 'concha', 'cogumelo']) assert.ok(world.pickups.filter((p) => p.kind === kind).length >= 8, kind);
});

test('há dias de chuva e arco-íris, mas o primeiro dia começa com sol', async () => {
  const { weatherAt } = await import('../src/world/weather.js');
  for (let hour = 0; hour < 24; hour += 0.5) assert.equal(weatherAt(1, hour).rain, 0);
  const all = Array.from({ length: 24 * 40 }, (_, h) => weatherAt(Math.floor(h / 24), h % 24));
  const wet = all.filter((w) => w.rain > 0.5).length / all.length;
  assert.ok(wet > 0.05 && wet < 0.3, `chove ${wet}`);
  assert.ok(all.some((w) => w.rainbow > 0.5));
});

test('no alpendre, nas pontes e no cais anda-se em cima das tábuas', () => {
  const { casa, cais, cama } = world.places;
  const floor = world.heightAt(casa.x, casa.z + 9);
  assert.ok(world.heightAt(cama.x, cama.z) > floor + 0.3);
  assert.ok(world.heightAt(cais.x, cais.z) > world.waterLevel + 0.9);
});
