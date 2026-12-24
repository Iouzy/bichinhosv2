import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createWorld } from '../src/world/index.js';
import { PATHS, PLACES } from '../src/world/layout.js';

const world = createWorld({ scene: new THREE.Scene(), quality: 'baixa' });

test('os sítios do contrato existem e estão em terra firme', () => {
  for (const id of ['casa', 'caixa', 'coreto', 'bosque', 'praia', 'praca', 'horta', 'cais', 'banca', 'vizinho1', 'vizinho2', 'vizinho3']) {
    const place = world.places[id];
    assert.ok(place, id);
    assert.equal(world.isWater(place.x, place.z), false, id);
  }
  assert.ok(world.isWater(world.places.lago.x, world.places.lago.z));
});

test('em cada ilha chega-se a pé do cais a todo o lado, pontes incluídas', () => {
  const step = 0.75;
  const key = (i, j) => `${i},${j}`;
  for (const island of Object.values(world.islands)) {
    const { dock } = island;
    const seen = new Set([key(0, 0)]);
    const queue = [[0, 0]];
    const free = (x, z) => {
      if (Math.hypot(x - island.x, z - island.z) > 125 || world.isWater(x, z)) return false;
      const pos = { x, z };
      world.resolve(pos, 0.3);
      return Math.hypot(pos.x - x, pos.z - z) < 0.3;
    };
    while (queue.length) {
      const [i, j] = queue.pop();
      for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
        if (seen.has(key(a, b)) || !free(dock.x + a * step, dock.z + b * step)) continue;
        seen.add(key(a, b));
        queue.push([a, b]);
      }
    }
    const reachable = (x, z, r) => world.islandAt(x) !== island || [...seen].some((k) => {
      const [i, j] = k.split(',').map(Number);
      return Math.hypot(dock.x + i * step - x, dock.z + j * step - z) < r;
    });
    for (const place of Object.values(world.places)) assert.ok(reachable(place.x, place.z, place.r + 1), place.id);
    for (const h of world.habitats) assert.ok(reachable(h.x, h.z, 2), h.species);
    for (const room of Object.values(world.rooms)) for (const at of [room.outside, room.doorway, ...Object.values(room.spots), ...(room.owner ? [room.owner] : [])]) assert.ok(reachable(at.x, at.z, 0.8), room.id);
    for (const s of world.secrets) assert.ok(reachable(s.x, s.z, 1.3), s.id);
    for (const p of world.pickups) assert.ok(reachable(p.x, p.z, 1.6), p.id);
  }
});

test('o que fica na outra ilha procura-se pelo cais', () => {
  const { casa, praca } = world.places;
  assert.equal(world.wayTo(praca, casa), world.islands.minha.dock);
  assert.equal(world.wayTo(casa, praca), world.islands.comum.dock);
  assert.equal(world.wayTo(casa, world.spawn), casa);
});

test('nenhum caminho desenhado no chão vai dar à água ou a um obstáculo', () => {
  for (const [k, path] of PATHS.entries()) {
    path.slice(1).forEach(([bx, bz], i) => {
      const [ax, az] = path[i];
      for (let t = 0; t < 1; t += 0.05) {
        const [x, z] = [ax + (bx - ax) * t, az + (bz - az) * t];
        // O fim da praia, o novelo da praça e a cascata são destinos, não obstáculos.
        if (['praca', 'cascata'].some((id) => Math.hypot(PLACES[id].x - x, PLACES[id].z - z) < PLACES[id].r + 3)) continue;
        const at = { x, z };
        world.resolve(at, 0.3);
        assert.ok(!world.isWater(x, z) && Math.hypot(at.x - x, at.z - z) < 1, `caminho ${k} em ${x.toFixed(1)}, ${z.toFixed(1)}`);
      }
    });
  }
});

test('ninguém fica dentro das casas nem dos troncos', () => {
  const { vizinho1 } = world.rooms;
  const pos = vizinho1.toWorld(vizinho1.shape.r + 0.2, 0);
  world.resolve(pos, 0.3);
  assert.ok(Math.hypot(pos.x - vizinho1.x, pos.z - vizinho1.z) > vizinho1.shape.r + 0.8);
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

test('no coreto, nas pontes e nos cais anda-se em cima das tábuas', () => {
  const { coreto, cais } = world.places;
  assert.ok(world.heightAt(coreto.x, coreto.z) > world.heightAt(coreto.x, coreto.z + 4) + 0.25);
  assert.ok(world.heightAt(cais.x, cais.z) > world.waterLevel + 0.9);
  for (const { dock } of Object.values(world.islands)) assert.ok(world.heightAt(dock.x, dock.z) > world.waterLevel + 0.9);
});

test('as casas da ilha comum têm por dentro o tamanho que têm por fora, e só se entra pela porta', () => {
  for (const room of Object.values(world.rooms)) {
    assert.equal(world.roomAt(room.x, room.z), room.id);
    assert.equal(world.roomAt(room.outside.x, room.outside.z), null);
    // O soalho passa a porta sem degraus que se notem.
    const inner = room.toWorld(0, room.south - 0.5);
    assert.equal(world.heightAt(inner.x, inner.z), world.heightAt(room.doorway.x, room.doorway.z));
    assert.ok(Math.abs(world.heightAt(room.outside.x, room.outside.z) - room.y) < 0.35, `${room.id}: degrau`);
    // Quem anda a direito de dentro para fora só passa pelo vão.
    for (let a = 0; a < Math.PI * 2; a += 0.05) {
      const pos = { x: room.x, z: room.z };
      let out = false;
      for (let r = 0; r < 9 && !out; r += 0.1) {
        const at = room.toWorld(Math.sin(a) * r, Math.cos(a) * r);
        const free = world.resolve({ ...at }, 0.3);
        if (Math.hypot(free.x - at.x, free.z - at.z) > 0.05 && r > room.south - 0.6) break;
        Object.assign(pos, at);
        out = r > (room.shape.r ?? Math.hypot(room.shape.hw, room.shape.hd)) + 0.6;
      }
      if (out) assert.ok(Math.abs(Math.sin(a)) < 0.2 && Math.cos(a) > 0, `${room.id}: sai-se pela parede em ${a.toFixed(2)}`);
    }
  }
});

test('as estações seguem-se por ordem e mudam aos poucos', async () => {
  const { seasonAt, SEASON_DAYS } = await import('../src/world/seasons.js');
  const ids = [0, 1, 2, 3, 4].map((n) => seasonAt(1 + n * SEASON_DAYS, 12).id);
  assert.deepEqual(ids, ['primavera', 'verao', 'outono', 'inverno', 'primavera']);
  let last = seasonAt(1, 0);
  for (let h = 1; h < 24 * SEASON_DAYS * 9; h++) {
    const now = seasonAt(1 + Math.floor(h / 24), h % 24);
    for (const key of ['summer', 'autumn', 'winter']) assert.ok(Math.abs(now[key] - last[key]) < 0.1, `${key} salta na hora ${h}`);
    last = now;
  }
});

test('os esquilos trepam quando alguém se chega e as rãs ficam nos nenúfares', () => {
  const life = world.group.getObjectByName('bosques');
  const [frogs, , squirrels] = life.children;
  const matrix = new THREE.Matrix4();
  const at = (mesh, i) => {
    mesh.getMatrixAt(i, matrix);
    return new THREE.Vector3().setFromMatrixPosition(matrix);
  };
  const run = (playerPos) => {
    for (let i = 0; i < 40; i++) world.update(0.1, { hour: 10, playerPos });
  };
  run(new THREE.Vector3(-30, 1, 30));
  assert.ok(squirrels.count > 0 && frogs.count > 0);
  for (let i = 0; i < frogs.count; i++) assert.ok(world.isWater(at(frogs, i).x, at(frogs, i).z));
  const before = at(squirrels, 0);
  run(before.clone());
  const nearby = Array.from({ length: squirrels.count }, (_, i) => at(squirrels, i)).filter((p) => Math.hypot(p.x - before.x, p.z - before.z) < 2.5);
  assert.ok(nearby.some((p) => p.y > before.y + 1.5));
});

test('no cinema há lugares virados para o ecrã e o filme só passa de noite', () => {
  const { cinema } = world.places;
  assert.ok(cinema.seats.length >= 4);
  for (const seat of cinema.seats) {
    const pos = world.resolve({ x: seat.x, z: seat.z }, 0.3);
    assert.ok(Math.hypot(pos.x - seat.x, pos.z - seat.z) < 0.01);
  }
  const playerPos = new THREE.Vector3(cinema.x, 0, cinema.z);
  world.update(0.1, { hour: 12, playerPos });
  assert.equal(world.cinema.playing, false);
  world.update(0.1, { hour: 23, playerPos });
  assert.equal(world.cinema.playing, true);
});

test('à volta da fogueira os troncos ficam virados para o lume e fora de obstáculos', () => {
  const { fogueira } = world.places;
  assert.equal(fogueira.seats.length, 8);
  for (const seat of fogueira.seats) {
    const pos = world.resolve({ x: seat.x, z: seat.z }, 0.3);
    assert.ok(Math.hypot(pos.x - seat.x, pos.z - seat.z) < 0.01);
    const facing = Math.sin(seat.yaw) * (fogueira.x - seat.x) + Math.cos(seat.yaw) * (fogueira.z - seat.z);
    assert.ok(facing > 1.5);
  }
});

test('os ovos de lã ficam em terra, longe uns dos outros e mudam de sítio', () => {
  const { festivals } = world;
  const seen = new Set();
  for (let day = 1; day < 16; day++) {
    festivals.layEggs(day);
    for (const egg of festivals.eggs) {
      seen.add(`${egg.x},${egg.z}`);
      assert.equal(world.isWater(egg.x, egg.z), false, `${egg.x}, ${egg.z}`);
      const pos = world.resolve({ x: egg.x, z: egg.z }, 0.3);
      assert.ok(Math.hypot(pos.x - egg.x, pos.z - egg.z) < 0.5, `${egg.x}, ${egg.z}`);
      for (const other of festivals.eggs) if (other !== egg) assert.ok(Math.hypot(egg.x - other.x, egg.z - other.z) > 4);
    }
  }
  assert.equal(seen.size, 15);
});
