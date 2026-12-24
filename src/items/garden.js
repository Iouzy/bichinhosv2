import * as THREE from 'three';
import { cell, parse } from '../build/plan.js';
import { merge, paint } from '../world/builder.js';
import { ITEMS } from './items.js';

export const GROW_SECONDS = 100;
/** O que se semeia. Gastam todos uma semente; `n` é o que dá cada quadrado. */
export const CROPS = {
  cenoura: { name: 'cenouras', n: 3 },
  milho: { name: 'milho', n: 2 },
  flor: { name: 'flores', n: 3 },
};
const WATERING = 1.6; // metros a que chega o regador
const PER_CELL = 4;

/** Fase de um canteiro: `vazio`, `seco` (semeado por regar), `cresce` ou `pronto`. */
export function plotStage(plot) {
  if (!plot?.planted) return 'vazio';
  if (!plot.watered) return 'seco';
  return plot.t >= GROW_SECONDS ? 'pronto' : 'cresce';
}

const crop = (id) => (Object.hasOwn(CROPS, id ?? '') ? id : 'cenoura');

/** O que está semeado, por quadrado. Aceita as hortas antigas, que eram uma lista de seis canteiros. */
export function cleanGarden(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
  return Object.fromEntries(Object.entries(v).filter(([k, p]) => /^-?\d{1,4},-?\d{1,4}$/.test(k) && p?.planted).slice(0, 2500)
    .map(([k, p]) => [k, { planted: crop(p.planted), watered: p.watered === true, t: Number.isFinite(p.t) ? Math.min(GROW_SECONDS, Math.max(0, p.t)) : 0 }]));
}

/** Terra lavrada: quatro regos por metro, que continuam de um quadrado para o outro sem falhas. */
function soilGeometry() {
  const top = new THREE.PlaneGeometry(1, 1, 16, 1).rotateX(-Math.PI / 2).translate(0.5, 0, 0.5);
  const p = top.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, 0.1 - Math.cos(p.getX(i) * Math.PI * 4) * 0.045);
  top.computeVertexNormals();
  const side = new THREE.BoxGeometry(1, 0.35, 1).translate(0.5, -0.12, 0.5);
  return merge([paint(top, '#ffffff'), paint(side, '#b8a99c')]);
}

const blade = (h, lean, turn, color, top) => paint(new THREE.ConeGeometry(0.03, h, 5).translate(0, h / 2, 0).rotateZ(lean).rotateY(turn), color, top);
const PLANTS = {
  cenoura: () => merge([
    ...Array.from({ length: 6 }, (_, i) => blade(0.3, 0.42, i * 1.05, '#2f7d3a', '#7cc35a')),
    paint(new THREE.SphereGeometry(0.075, 12, 8).translate(0, 0.02, 0), '#f4802b', '#ff9a4a'),
  ]),
  milho: () => merge([
    paint(new THREE.CylinderGeometry(0.02, 0.032, 1.25, 7).translate(0, 0.62, 0), '#4f8f3c', '#8dc15a'),
    ...Array.from({ length: 6 }, (_, i) => paint(new THREE.SphereGeometry(0.5, 8, 4).scale(0.5, 0.05, 0.09).translate(0.24, 0, 0).rotateZ(0.65).rotateY(i * 2.2).translate(0, 0.2 + i * 0.15, 0), '#3f8a3e', '#86c65b')),
    paint(new THREE.CapsuleGeometry(0.055, 0.17, 4, 10).rotateZ(-0.25).translate(0.07, 0.72, 0), '#f0b429', '#ffd95e'),
    paint(new THREE.ConeGeometry(0.05, 0.2, 6).translate(0, 1.32, 0), '#d9a441', '#f3d58a'),
  ]),
  flor: () => merge([
    blade(0.42, 0, 0, '#3f8a3e', '#6db54f'),
    blade(0.2, 0.8, 0.5, '#3f8a3e', '#6db54f'),
    blade(0.2, 0.8, 3.4, '#3f8a3e', '#6db54f'),
    ...Array.from({ length: 6 }, (_, i) => paint(new THREE.SphereGeometry(0.05, 8, 6).scale(1.3, 0.35, 0.8).translate(0.075, 0.42, 0).rotateY(i * 1.047), '#f27ba2', '#ffc2d4')),
    paint(new THREE.SphereGeometry(0.04, 10, 6).translate(0, 0.43, 0), '#ffc933'),
  ]),
};

const DRY = new THREE.Color('#8f5f3d');
const WET = new THREE.Color('#57371f');

/** A horta: vive nos quadrados que se lavram ao construir (`save.build.plots`). */
export function createGarden(game) {
  const { save, world } = game;
  const group = new THREE.Group();
  group.name = 'horta';
  // Na horta antiga ficou coisa semeada: devolvem-se as sementes.
  const old = Array.isArray(save.garden) ? save.garden.filter((p) => p?.planted).length : 0;
  if (old) game.bag.add('semente', old);
  save.garden = cleanGarden(save.garden);
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  const shapes = { terra: soilGeometry(), ...Object.fromEntries(Object.entries(PLANTS).map(([k, make]) => [k, make()])) };
  const meshes = {};
  let stale = true;
  let wait = 0;

  const cells = () => Object.keys(game.build.plan.plots);
  const plotAt = (k) => save.garden[k];

  /** Uma malha por espécie, que só cresce de tamanho quando faz falta. */
  function mesh(kind, count) {
    if (!meshes[kind] || meshes[kind].instanceMatrix.count < count) {
      if (meshes[kind]) {
        group.remove(meshes[kind]);
        meshes[kind].dispose();
      }
      const m = (meshes[kind] = new THREE.InstancedMesh(shapes[kind], material, Math.max(24, count * 2)));
      m.castShadow = kind !== 'terra';
      m.receiveShadow = true;
      m.frustumCulled = false;
      group.add(m);
    }
    return meshes[kind];
  }

  const put = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  const UP = new THREE.Vector3(0, 1, 0);
  function draw() {
    stale = false;
    const list = cells();
    const soil = mesh('terra', list.length);
    const plants = Object.fromEntries(Object.keys(CROPS).map((k) => [k, []]));
    list.forEach((k, i) => {
      const { x, z } = parse(k);
      const y = world.groundAt(x + 0.5, z + 0.5);
      const plot = plotAt(k);
      soil.setMatrixAt(i, put.makeTranslation(x, y, z));
      soil.setColorAt(i, plot?.watered ? WET : DRY);
      if (!plot) return;
      const size = 0.22 + 0.78 * (plot.t / GROW_SECONDS);
      for (let n = 0; n < PER_CELL; n++) {
        const seed = Math.abs(Math.sin(x * 12.9 + z * 78.2 + n * 37.7) * 43758.5) % 1;
        const s = size * (0.88 + seed * 0.24);
        // Em cima dos regos, em filas certas.
        plants[plot.planted].push(new THREE.Matrix4().compose(
          new THREE.Vector3(x + (n % 2 ? 0.75 : 0.25), y + 0.13, z + (n < 2 ? 0.25 : 0.75) + (seed - 0.5) * 0.08),
          turn.setFromAxisAngle(UP, seed * 6.28), new THREE.Vector3(s, s, s)));
      }
    });
    soil.count = list.length;
    soil.instanceMatrix.needsUpdate = true;
    if (soil.instanceColor) soil.instanceColor.needsUpdate = true;
    for (const [kind, all] of Object.entries(plants)) {
      if (!all.length && !meshes[kind]) continue;
      const m = mesh(kind, all.length);
      all.forEach((matrix, i) => m.setMatrixAt(i, matrix));
      m.count = all.length;
      m.instanceMatrix.needsUpdate = true;
    }
  }

  const middle = (k) => {
    const { x, z } = parse(k);
    return { x: x + 0.5, z: z + 0.5 };
  };
  const distance = (k, pos) => Math.hypot(middle(k).x - pos.x, middle(k).z - pos.z);

  /** O quadrado que está mesmo à frente dos pés. */
  function facing(pos) {
    const { yaw } = game.player;
    const at = { x: pos.x + Math.sin(yaw) * 0.55, z: pos.z + Math.cos(yaw) * 0.55 };
    const { plots } = game.build.plan;
    const here = [at, pos].map((p) => cell(Math.floor(p.x), Math.floor(p.z))).find((k) => plots[k]);
    return here ?? cells().filter((k) => distance(k, at) < 0.95).sort((a, b) => distance(a, at) - distance(b, at))[0] ?? null;
  }

  return {
    group,
    /** Mudou a planta da ilha: a terra desenha-se outra vez. */
    changed: () => (stale = true),
    /** Esquece o que estava semeado onde já não há terra. */
    tidy() {
      for (const k of Object.keys(save.garden)) if (!game.build.plan.plots[k]) delete save.garden[k];
    },
    actions(pos) {
      if (game.visit) return [];
      const k = facing(pos);
      if (!k) return [];
      const does = (id, label, icon, fn) => ({ id, label, icon, run: () => {
        game.player.face(middle(k));
        game.player.play('apanhar');
        fn();
        stale = true;
      } });
      switch (plotStage(plotAt(k))) {
        case 'vazio':
          if (!game.bag.count('semente')) return [{ id: 'sem-sementes', label: 'Faltam sementes', icon: '🌱', run: () => game.notify('As sementes compram-se na banca da praça.') }];
          return Object.entries(CROPS).map(([kind, { name }]) => does(`semear-${kind}`, `Semear ${name}`, ITEMS[kind].icon, () => {
            game.bag.take('semente');
            save.garden[k] = { planted: kind, watered: false, t: 0 };
            game.events.emit('horta:semeou', { kind });
          }));
        case 'seco':
          return [does('regar', 'Regar', '💧', () => {
            // O regador chega ao que está à volta.
            for (const [key, plot] of Object.entries(save.garden)) if (game.build.plan.plots[key] && distance(key, middle(k)) < WATERING) plot.watered = true;
            game.events.emit('horta:regou');
          })];
        case 'pronto': {
          const { planted } = plotAt(k);
          const { name, n } = CROPS[planted];
          return [does('colher', `Colher ${name}`, ITEMS[planted].icon, () => {
            delete save.garden[k];
            game.bag.add(planted, n);
            game.events.emit('horta:colheu', { kind: planted, n });
          })];
        }
        default:
          return [];
      }
    },
    /** `seconds` de crescimento; também serve para o tempo passado a dormir. */
    grow(seconds) {
      for (const p of Object.values(save.garden)) if (p.watered) p.t = Math.min(GROW_SECONDS, p.t + seconds);
    },
    /** Numa visita, a horta da outra pessoa. */
    sync(garden) {
      save.garden = cleanGarden(garden);
      stale = true;
    },
    update(dt) {
      if (!game.visit) this.grow(dt);
      wait -= dt;
      if (!stale && wait > 0) return;
      wait = 1;
      draw();
    },
  };
}
