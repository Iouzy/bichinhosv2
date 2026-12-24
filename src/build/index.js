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
  world.resolve = (pos, radius = 0.3) => house.resolve(resolve(pos, radius), radius);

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

  function changed() {
    house.setPlan(save.build);
    world.setCovered(Object.keys({ ...save.build.floors, ...save.build.plots }).map(parse));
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
