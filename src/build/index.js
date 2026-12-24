import * as THREE from 'three';
import { STEP, cleanPlan, parse } from './plan.js';
import { createHouse } from './house.js';
import { starterHouse } from './starter.js';

/** O básico com que se chega: fica guardado, à espera de quem o ponha no sítio. */
const FIRST_THINGS = ['fogareiro', 'geleira', 'alguidar', 'caixote', 'cadeira', 'colchao', 'sanita', 'selha'];

/** A casa e tudo o que se constrói na ilha de quem joga. Guarda-se em `save.build`. */
export function createBuild(game) {
  const { world, save } = game;
  const home = world.islands.minha;
  const ground = world.heightAt;
  const house = createHouse(ground);
  if (!save.build && !game.visit) for (const type of FIRST_THINGS) save.gifts[type] = (save.gifts[type] ?? 0) + 1;
  save.build = save.build ? cleanPlan(save.build) : starterHouse({ x: home.x - 4, z: home.z - 6 }, home.level + STEP);

  // Tudo o que pergunta ao mundo por chão e obstáculos passa a contar com a casa.
  const resolve = world.resolve;
  world.heightAt = (x, z) => house.heightAt(x, z) ?? ground(x, z);
  world.resolve = (pos, radius = 0.3) => {
    house.resolve(resolve(pos, radius), radius);
    const { caixa } = world.places;
    const [dx, dz] = [pos.x - caixa.x, pos.z - caixa.z];
    const d = Math.hypot(dx, dz);
    if (world.kittenBox.visible && d > 0.001 && d < radius + 0.62) {
      pos.x = caixa.x + (dx / d) * (radius + 0.62);
      pos.z = caixa.z + (dz / d) * (radius + 0.62);
    }
    return pos;
  };

  world.groundAt = ground; // só o terreno, sem o que se construiu

  // Uma só luz quente: vai para o lume ou para o candeeiro mais perto de quem joga.
  const glow = new THREE.PointLight('#ffb066', 0, 9, 1.4);
  house.group.add(glow);
  const lamps = () => [
    ...house.fires().map((f) => ({ x: f.x, y: f.y + 0.9, z: f.z, fire: true })),
    ...(game.decor?.list ?? []).filter((d) => d.object.userData.glow).map(({ object: o }) => ({ x: o.position.x, y: o.position.y + 1.5, z: o.position.z })),
  ];
  let time = 0;
  function light(dt, at) {
    time += dt;
    const far = (l) => Math.hypot(l.x - at.x, l.z - at.z);
    const near = lamps().sort((a, b) => far(a) - far(b))[0];
    const on = near && far(near) < 9 ? world.light.night * 9 * (near.fire ? 0.9 + Math.sin(time * 11) * 0.05 + Math.sin(time * 7.3) * 0.05 : 1) : 0;
    glow.intensity = THREE.MathUtils.damp(glow.intensity, on, 5, dt);
    if (near) glow.position.set(near.x + (at.x - near.x) * 0.3, near.y + 0.5, near.z + (at.z - near.z) * 0.3);
  }

  /** Põe um sítio no meio dos quadrados que lhe pertencem. */
  function settle(place, cells, def) {
    const list = cells.length ? cells.map(parse) : [def];
    place.x = list.reduce((sum, c) => sum + c.x + 0.5, 0) / list.length;
    place.z = list.reduce((sum, c) => sum + c.z + 0.5, 0) / list.length;
    place.r = Math.max(3, ...list.map((c) => Math.hypot(c.x + 0.5 - place.x, c.z + 0.5 - place.z) + 1.5));
    place.y = ground(place.x, place.z);
  }

  function changed() {
    house.setPlan(save.build);
    settle(world.places.casa, Object.keys(save.build.floors), { x: home.x, z: home.z - 3 });
    settle(world.places.horta, Object.keys(save.build.plots), { x: home.x + 9, z: home.z + 3 });
    world.setCovered(Object.keys({ ...save.build.floors, ...save.build.plots }).map(parse));
    game.garden?.changed();
    game.decor?.settle();
  }
  changed();

  return {
    group: house.group,
    house,
    get plan() {
      return save.build;
    },
    home,
    changed,
    /** Numa visita, a casa passa a ser a que a outra pessoa tem agora. */
    sync(plan) {
      save.build = cleanPlan(plan);
      changed();
    },
    update(dt) {
      const { position } = game.player;
      game.cam.roofed = !game.builder.active && house.covered(position.x, position.z);
      house.update(dt, position, game.camera.position, game.builder?.view ?? null);
      light(dt, position);
    },
  };
}
