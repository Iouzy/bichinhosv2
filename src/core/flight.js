import { BENCH, FLOOR } from '../world/balloon.js';

const CLIMB = 24; // metros acima do chão
const SPEED = 8.5;
const EDGE = 122;
const VIEW = { dist: 15, pitch: 0.6 };
const BOND = 3;
const SEATS = [[-0.5, 0.45], [0.5, 0.45], [-0.5, -0.5], [0.5, -0.5]]; // cantos do cesto
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/** Voo de balão: sobe-se com os bichos, guia-se com o andar e desce-se onde se quiser, também ao pé de quem falta conhecer. */
export function createFlight(game, state) {
  const { animals, clock, events, player, world } = game;
  const { balloon } = world;
  let trip = null; // { phase, from, vx, vz, crew, before, to }
  if (state.balloon) balloon.park(state.balloon.x, state.balloon.z);

  const crewNow = () => animals.list.filter((a) => a.adopted && a.state.follow).slice(0, SEATS.length);
  const strangers = () => animals.list.filter((a) => !a.adopted && !a.boxed).sort((a, b) => near(a.position, balloon.position) - near(b.position, balloon.position));

  function board() {
    if (world.weather.rain > 0.3 || world.weather.snow > 0.6) return game.notify('Com este tempo o balão não sobe. Volta quando abrir. 🎈');
    const { cam } = game;
    trip = { phase: 'subir', vx: 0, vz: 0, t: 0, from: { x: player.position.x, z: player.position.z }, crew: crewNow(), before: { dist: cam.dist, pitch: cam.pitch } };
    player.velocity.set(0, 0, 0);
    player.seat = { y: 0, hold: true };
    player.person.speed = 0;
    Object.assign(cam, VIEW);
    balloon.flying = true;
    for (const a of trip.crew) {
      a.stop();
      a.task = null;
      a.body.play('sentar');
      a.body.setMood('feliz');
    }
    game.notify('Agarra-te! Guia o balão como se andasses. 🎈');
  }

  /** Chão seco, plano e livre, o mais perto possível de `goal`. */
  function landing(goal, from = 0) {
    for (let r = from; r < 34; r += 1.5) {
      const turns = r ? Math.ceil(r * 2.4) : 1;
      for (let i = 0; i < turns; i++) {
        const a = (i / turns) * Math.PI * 2;
        const at = { x: goal.x + Math.sin(a) * r, z: goal.z + Math.cos(a) * r };
        if (Math.hypot(at.x, at.z) > EDGE || world.isWater(at.x, at.z)) continue;
        const free = { ...at };
        world.resolve(free, 1.9);
        if (near(free, at) > 0.01) continue;
        const y = world.heightAt(at.x, at.z);
        if ([[2, 0], [-2, 0], [0, 2], [0, -2]].every(([dx, dz]) => !world.isWater(at.x + dx, at.z + dz) && Math.abs(world.heightAt(at.x + dx, at.z + dz) - y) < 0.8)) return at;
      }
    }
    return null;
  }

  function descend(goal, animal = null) {
    const to = landing(goal, animal ? 7 : 0);
    if (!to) return game.notify('Aqui em baixo não há onde pousar. Procura terra plana.');
    Object.assign(trip, { phase: 'descer', to, animal });
  }

  function land() {
    const { crew, before, to, animal } = trip;
    trip = null;
    balloon.park(to.x, to.z);
    state.balloon = { x: to.x, z: to.z };
    const goal = animal ? animal.position : { x: to.x, z: to.z + 5 };
    const turn = Math.atan2(goal.x - to.x, goal.z - to.z);
    const out = world.resolve({ x: to.x + Math.sin(turn) * 1.9, z: to.z + Math.cos(turn) * 1.9 }, 0.3);
    player.seat = null;
    player.position.set(out.x, world.heightAt(out.x, out.z), out.z);
    player.face(goal);
    Object.assign(game.cam, before);
    game.cam.reset(player.position, player.yaw + Math.PI - 1.2); // de lado, para o cesto não tapar
    for (const a of crew) animals.fetch(a, 2.6);
    if (animal) {
      game.guide = { x: animal.position.x, z: animal.position.z, r: 2 };
      game.notify(`${animals.view(animal).speciesName} anda por aqui. Aproxima-te devagarinho.`);
    }
    if (state.done.balao === clock.day) return;
    state.done.balao = clock.day;
    for (const a of crew) a.state.bond = Math.min(100, a.state.bond + BOND);
    if (!animal) game.notify(crew.length ? 'Que vista! Os teus bichos não vão esquecer este passeio. 🎈' : 'Que vista! Para a próxima, traz um bicho contigo. 🎈');
    events.emit('balao', { friends: crew.length });
  }

  /** O balão, quem vai lá dentro e o rumo. */
  function carry(dt) {
    const { position: p } = balloon;
    trip.t += dt;
    let y = Math.max(world.heightAt(p.x, p.z), 0) + CLIMB;
    let [wx, wz] = [0, 0];
    if (trip.phase === 'descer') {
      const far = near(trip.to, p);
      const k = Math.min(SPEED, far * 1.2) / (far || 1);
      [wx, wz] = [(trip.to.x - p.x) * k, (trip.to.z - p.z) * k];
      if (far < 3) y = world.heightAt(trip.to.x, trip.to.z);
      if (far < 0.4 && p.y - y < 0.25) return land();
    } else if (trip.phase === 'voar') {
      const move = game.input.move();
      const { yaw } = game.cam;
      wx = (move.x * Math.cos(yaw) + move.z * Math.sin(yaw)) * SPEED;
      wz = (move.z * Math.cos(yaw) - move.x * Math.sin(yaw)) * SPEED;
      if (Math.hypot(p.x, p.z) > EDGE && wx * p.x + wz * p.z > 0) [wx, wz] = [-p.x * 0.02, -p.z * 0.02];
    } else if (p.y > y - 3) trip.phase = 'voar';
    const k = 1 - Math.exp(-dt * 1.6);
    trip.vx += (wx - trip.vx) * k;
    trip.vz += (wz - trip.vz) * k;
    p.x += trip.vx * dt;
    p.z += trip.vz * dt;
    const rise = (y - p.y) * 0.9;
    p.y += Math.max(-5.5, Math.min(5.5, rise)) * dt;
    balloon.craft.rotation.set(trip.vz * 0.012, 0, -trip.vx * 0.012);

    if (Math.hypot(trip.vx, trip.vz) > 0.8) player.yaw = Math.atan2(trip.vx, trip.vz);
    const turn = Math.atan2(Math.sin(player.yaw - player.object.rotation.y), Math.cos(player.yaw - player.object.rotation.y));
    player.object.rotation.y += turn * (1 - Math.exp(-dt * 3));
    player.position.set(p.x, p.y + FLOOR, p.z);
    trip.crew.forEach((a, i) => {
      const [dx, dz] = SEATS[i];
      a.position.set(p.x + dx, p.y + FLOOR + BENCH, p.z + dz);
      a.yaw = a.body.group.rotation.y = Math.atan2(dx, dz);
      a.body.group.visible = true;
      a.body.update(dt);
    });
  }

  return {
    /** Bichos por conhecer, para se verem lá de cima. */
    get sights() {
      return trip ? strangers() : [];
    },
    get active() {
      return !!trip;
    },
    /** Onde se fica se o jogo fechar a meio do voo. */
    get ground() {
      return trip?.from ?? null;
    },
    actions(pos) {
      if (trip) {
        if (trip.phase !== 'voar') return [];
        const [next] = strangers();
        return [
          { id: 'descer', label: 'Descer aqui', icon: '🎈', run: () => descend(balloon.position) },
          ...(next ? [{ id: 'visitar', label: `Ir ter com: ${animals.view(next).speciesName}`, icon: '🔭', run: () => descend(next.position, next) }] : []),
        ];
      }
      if (near(pos, balloon.position) < 3.2) return [{ id: 'balao', label: 'Subir no balão', icon: '🎈', run: board }];
      if (near(pos, balloon.home) > 4) return [];
      return [{ id: 'chamar', label: 'Chamar o balão', icon: '🎈', run: () => {
        balloon.park(balloon.home.x, balloon.home.z);
        state.balloon = null;
        game.notify('O balão voltou sozinho, com o vento.');
      } }];
    },
    update(dt) {
      if (trip) return carry(dt);
      // O cesto pousado é um obstáculo, esteja onde estiver.
      const { position: p } = player;
      const far = near(p, balloon.position);
      if (far >= 1.6 || player.seat || game.rooms.id) return;
      const k = 1.6 / (far || 1);
      p.x = balloon.position.x + (far ? p.x - balloon.position.x : 1) * k;
      p.z = balloon.position.z + (far ? p.z - balloon.position.z : 0) * k;
    },
  };
}
