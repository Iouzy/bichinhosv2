import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../src/animals/life/needs.js';
import { SPECIES } from '../src/animals/species/index.js';
import { WARDROBE, wool } from '../src/animals/wardrobe.js';
import { Critter } from '../src/animals/life/Critter.js';
import { Body } from '../src/animals/sdf.js';
import { expandBones } from '../src/animals/rig.js';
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

test('o guarda-roupa tem três sítios, sem ids repetidos, e a lã uma cor por espécie', () => {
  assert.deepEqual(WARDROBE.map((s) => s.slot), ['cabeca', 'pescoco', 'corpo']);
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
