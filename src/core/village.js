/** O que cada bicho guarda para ti, por espécie. */
const GIFTS = { gatinho: 'peixe', coelho: 'cenoura', pato: 'milho', ourico: 'cogumelo', cachorro: 'madeira', ovelha: 'flor', lontra: 'concha', coruja: 'semente', raposa: 'baga', tartaruga: 'maca' };
/** Pistas para quem ainda não chegou, sem dizer quem é. */
const CLUES = {
  gatinho: 'Quem vai morar aqui está dentro de uma caixa, perto de casa.',
  coelho: 'Quem vai morar aqui tem as orelhas mais compridas da ilha e foge de quem corre.',
  pato: 'Quem vai morar aqui anda pelos nenúfares.',
  ourico: 'Quem vai morar aqui gosta de folhas secas e pica um bocadinho.',
  cachorro: 'Quem vai morar aqui espera por companhia na praia.',
  ovelha: 'Quem vai morar aqui cheira a alfazema e parece uma nuvem.',
  lontra: 'Quem vai morar aqui passa o dia no rio.',
  coruja: 'Quem vai morar aqui só abre bem os olhos à noite, no pinhal.',
  raposa: 'Quem vai morar aqui confunde-se com as folhas do outono.',
  tartaruga: 'Quem vai morar aqui nunca tem pressa, nem para chegar ao mar.',
};
const LEVELS = [0, 45, 85]; // amizade para a casa, o canteiro e a grinalda
const EVERY = 1;

/** Casinhas da aldeia: nascem quando um bicho vem viver contigo e melhoram com a amizade. */
export function createVillageLife(game, state) {
  const { animals, bag, clock, events, world } = game;
  const { village } = world;
  state.homes ??= null; // { espécie: nível }, vazio até à primeira vez
  state.knocks ??= {};
  let wait = 0;

  const owner = (species) => animals.list.filter((a) => a.adopted && a.species === species).sort((a, b) => b.state.bond - a.state.bond)[0];
  const levelOf = (species) => {
    const pet = owner(species);
    return pet ? LEVELS.filter((n) => pet.state.bond >= n).length : 0;
  };
  const waiting = (species) => state.homes?.[species] && owner(species) && state.knocks[species] !== clock.day;

  if (state.homes) for (const [species, level] of Object.entries(state.homes)) village.raise(species, level, true);

  function look() {
    const fresh = !state.homes;
    const homes = (state.homes ??= {});
    for (const { species } of village.lots) {
      const level = Math.max(homes[species] ?? 0, levelOf(species));
      if (level === (homes[species] ?? 0)) continue;
      const before = homes[species] ?? 0;
      homes[species] = level;
      village.raise(species, level, fresh);
      if (fresh) continue;
      const { name } = owner(species);
      game.notify(before === 0 ? `${name} já tem casinha na aldeia dos bichos! 🏡` : level === 2 ? `A casinha de ${name} ganhou flores e uma lanterna. 🌼` : `${name} é dos teus melhores amigos: a casinha tem luzes e uma estrela! ⭐`);
      events.emit('casinha', { species, level });
    }
  }

  const lotOf = (animal) => (game.visit || !animal.adopted || !state.homes?.[animal.species] ? null : village.lots.find((l) => l.species === animal.species));
  function homeOf(animal) {
    const lot = lotOf(animal);
    return lot ? { x: lot.door.x, z: lot.door.z, r: 3, village: true } : null;
  }

  /** Quem fica sem ti muda-se para a aldeia. A pé se estás a ver, e já lá está se estás longe. */
  function settle() {
    const p = game.player.position;
    for (const a of animals.list) {
      if (a.state.follow || a.home?.village || world.roomAt?.(a.position.x, a.position.z)) continue;
      const home = homeOf(a);
      if (!home) continue;
      a.home = home;
      const away = (at) => Math.hypot(at.x - p.x, at.z - p.z) > 25;
      if (away(a.position) && away(home)) animals.dropNear(a, home, 2);
    }
  }

  function knock(species) {
    const pet = owner(species);
    state.knocks[species] = clock.day;
    const kind = GIFTS[species];
    const n = state.homes[species];
    bag.add(kind, n);
    pet.state.bond = Math.min(100, pet.state.bond + 1);
    pet.state.needs.sono = Math.min(100, pet.state.needs.sono + 15);
    game.player.play('mimo');
    game.notify(`${pet.name} tinha uma prenda guardada para ti! 🎁`);
    events.emit('item:apanhado', { kind, n });
    events.emit('visitou:casinha', { species });
  }

  return {
    homeOf,
    /** Dorme com o focinho à porta; quem é da mesma espécie deita-se ao lado. */
    bedOf(animal) {
      const lot = lotOf(animal);
      if (!lot) return null;
      const mates = animals.list.filter((a) => a.adopted && !a.state.follow && a.species === animal.species);
      const side = mates.indexOf(animal) * 0.9;
      const [fx, fz] = [Math.sin(lot.yaw), Math.cos(lot.yaw)];
      return { x: lot.x + fx * 1.5 + fz * side, z: lot.z + fz * 1.5 - fx * side, near: 0.35, yaw: lot.yaw, lift: 0 };
    },
    /** Quantas portas falta bater hoje, ou `null` se ainda não há casas. */
    left: () => (state.homes && Object.values(state.homes).some(Boolean) ? village.lots.filter((l) => waiting(l.species)).length : null),
    /** A porta por bater mais perto. */
    next(pos) {
      const far = (l) => Math.hypot(l.door.x - pos.x, l.door.z - pos.z);
      return village.lots.filter((l) => waiting(l.species)).sort((a, b) => far(a) - far(b))[0]?.door ?? null;
    },
    actions(pos) {
      const lot = village.lots.find((l) => Math.hypot(l.door.x - pos.x, l.door.z - pos.z) < 1.25);
      if (!lot) return [];
      const { species } = lot;
      if (state.homes?.[species]) return waiting(species) ? [{ id: 'casinha', label: `Bater à porta: ${owner(species).name}`, icon: '🏡', run: () => knock(species) }] : [];
      return [{ id: 'lote', label: 'Quem vai morar aqui?', icon: '🐾', run: () => {
        const home = species === 'gatinho' ? { ...world.places.caixa } : world.habitats.find((h) => h.species === species);
        game.guide = { x: home.x, z: home.z, r: home.r };
        game.notify(`${CLUES[species]} Segue o fio. 🧶`);
      } }];
    },
    update(dt) {
      wait -= dt;
      // A aldeia só se estreia depois de o gatinho ter nome, comida e festas.
      if (wait > 0 || game.visit || game.save.quests?.chapter === 0) return;
      wait = EVERY;
      look();
      settle();
    },
  };
}
