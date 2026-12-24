import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanPlan, floorLevel, line, outline, rectangle, regions, roofHeights } from '../src/build/plan.js';
import { starterHouse } from '../src/build/starter.js';
import { LADDERS, missing, progress, use } from '../src/items/ladders.js';

test('uma planta estragada não rebenta e perde só o que está mal', () => {
  const plan = cleanPlan({ floors: { '1,2': { p: 'soalho', c: '#ffffff', y: 2 }, lixo: {}, '3,4': { p: 'ouro', c: 'x', y: 'z' } }, walls: { '0,0,h': { k: 'parede' }, '0,0,v': { k: 'nada' }, '1,1,x': { k: 'porta' } }, roofs: null, hearths: { '1,1': { yaw: 9 } } });
  assert.deepEqual(Object.keys(plan.floors), ['1,2', '3,4']);
  assert.equal(plan.floors['3,4'].p, 'soalho');
  assert.deepEqual(Object.keys(plan.walls), ['0,0,h']);
  assert.deepEqual(plan.roofs, {});
  assert.equal(plan.hearths['1,1'].yaw, 0);
  assert.deepEqual(cleanPlan(JSON.parse(JSON.stringify(plan))), plan);
});

test('a volta de uma divisão fecha sem falhar nenhuma aresta', () => {
  const cells = rectangle({ x: 2, z: 5 }, { x: 0, z: 3 });
  assert.equal(cells.length, 9);
  assert.equal(new Set(outline(cells)).size, 12);
  assert.equal(line({ x: 4, z: 0 }, { x: 0, z: 1 }).length, 4);
});

test('o chão novo fica à altura do que já lá está e não aceita um penhasco', () => {
  const plan = cleanPlan({ floors: { '0,0': { y: 5 } } });
  assert.equal(floorLevel(plan, 1, 0, () => 4.6), 5);
  assert.equal(floorLevel(plan, 9, 9, (x) => x * 2), null);
  assert.equal(floorLevel(plan, 9, 9, () => 2.6), 2.74);
});

test('a cumeeira sobe para o meio e as bordas ficam em baixo', () => {
  const roofs = Object.fromEntries(rectangle({ x: 0, z: 0 }, { x: 5, z: 3 }).map((k) => [k, 1]));
  const h = roofHeights(roofs);
  assert.equal(h.get('0,2'), 0);
  assert.equal(h.get('3,2'), 2);
});

test('a casa inicial tem três divisões, todas com porta, e está toda coberta e fechada', () => {
  const plan = starterHouse({ x: 0, z: 0 }, 2);
  const solid = (k) => plan.walls[k] && plan.walls[k].k !== 'meia';
  assert.equal(new Set(regions(plan.floors, solid).values()).size, 3);
  assert.equal(new Set(regions(plan.floors, (k) => plan.walls[k] && plan.walls[k].k !== 'porta').values()).size, 1);
  assert.deepEqual(Object.keys(plan.roofs).sort(), Object.keys(plan.floors).sort());
  for (const k of outline(Object.keys(plan.floors))) assert.ok(plan.walls[k], k);
  assert.ok(outline(Object.keys(plan.floors)).some((k) => plan.walls[k].k === 'porta'));
});

test('o objeto seguinte só aparece com usos suficientes e de tipos diferentes', () => {
  const { need, steps } = LADDERS.fogao;
  const save = {};
  for (let i = 0; i < need[0].times + 5; i++) use(save, steps[0], 'sopa');
  assert.equal(progress(save, steps[0]).done, false);
  assert.equal(missing(save, steps[1]).from, steps[0]);
  const seen = [];
  for (let i = 1; i < need[0].kinds; i++) seen.push(use(save, steps[0], `r${i}`));
  assert.equal(seen.at(-1), steps[1]);
  assert.equal(missing(save, steps[1]), null);
  assert.ok(missing(save, steps[2]));
  assert.equal(use(save, steps[0], 'outra'), null);
});

test('quem já tem a peça melhor não a perde', () => {
  assert.equal(missing({ decor: [{ type: 'sofaCanto' }] }, 'sofa'), null);
  assert.ok(missing({ decor: [] }, 'sofa'));
});
