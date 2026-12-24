import * as THREE from 'three';
import { SPECIES, createAnimal } from '../animals/index.js';
import { Person } from '../player/Person.js';

const SNAP = 5; // mais longe do que isto não se anda, aparece-se
const LOST = 12; // segundos sem notícias até deixar de se ver

const turnTo = (o, yaw, k) => (o.rotation.y += Math.atan2(Math.sin(yaw - o.rotation.y), Math.cos(yaw - o.rotation.y)) * k);

function glide(o, goal, dt) {
  const far = Math.hypot(goal.x - o.position.x, goal.z - o.position.z) > SNAP;
  const k = far ? 1 : 1 - Math.exp(-dt * 9);
  o.position.lerp(goal, k);
  turnTo(o, goal.yaw, k);
}

/** As outras pessoas e os bichos delas: corpos que só repetem o que lhes chega. */
export function createPuppets(scene) {
  const group = new THREE.Group();
  scene.add(group);
  const people = new Map();

  function remove(id) {
    const p = people.get(id);
    if (!p) return;
    group.remove(p.person.object, ...p.pets.map((a) => a.body.group));
    p.person.dispose();
    people.delete(id);
  }

  return {
    group,
    people,
    remove,
    clear: () => [...people.keys()].forEach(remove),
    /** `info` já vem limpa de protocol.js. */
    set(id, info) {
      const before = people.get(id);
      const goal = before?.goal ?? null;
      const seen = before?.seen ?? 0;
      remove(id);
      const person = new Person(info.look);
      const pets = info.pets.map((a, i) => {
        const body = createAnimal({ species: a.species, look: a.look, seed: i + 1, growth: a.growth });
        for (const { slot, id: piece, color } of a.wear) body.wear(slot, piece, color);
        body.group.visible = false;
        return { ...a, body, goal: null };
      });
      person.object.visible = false;
      group.add(person.object, ...pets.map((a) => a.body.group));
      people.set(id, { id, name: info.name, person, pets, goal, seen, act: '' });
    },
    /** Onde estão agora: `spot` da pessoa, `seat` se está sentada, `pets` pela mesma ordem de `set`. */
    move(id, { spot, seat, pets }) {
      const p = people.get(id);
      if (!p) return;
      p.seen = 0;
      p.goal = spot;
      const act = seat ? `sentar${seat}` : '';
      if (act !== p.act) {
        p.act = act;
        seat ? p.person.sit(seat) : p.person.stop();
      }
      pets.forEach((at, i) => {
        const pet = p.pets[i];
        if (!pet || !at) return;
        pet.goal = at.spot;
        if (at.action && pet.body.action !== at.action) pet.body.play(at.action);
      });
    },
    nearest(pos, r) {
      let best = null;
      for (const p of people.values()) {
        const d = p.goal ? p.person.object.position.distanceTo(pos) : Infinity;
        if (d < r && (!best || d < best.d)) best = { p, d };
      }
      return best?.p ?? null;
    },
    nearestPet(pos, r) {
      let best = null;
      for (const p of people.values()) for (const pet of p.pets) {
        const d = pet.goal ? pet.body.group.position.distanceTo(pos) : Infinity;
        if (d < r && (!best || d < best.d)) best = { person: p, pet, d };
      }
      return best;
    },
    update(dt) {
      for (const p of people.values()) {
        p.seen += dt;
        const here = !!p.goal && p.seen < LOST;
        p.person.object.visible = here;
        for (const { body, goal } of p.pets) body.group.visible = here && !!goal;
        if (!here) continue;
        glide(p.person.object, p.goal, dt);
        p.person.speed = p.goal.speed;
        p.person.animate(dt);
        for (const { body, goal } of p.pets) {
          if (!goal) continue;
          glide(body.group, goal, dt);
          body.setSpeed(goal.speed);
          body.update(dt);
        }
      }
    },
  };
}
export { SPECIES };
