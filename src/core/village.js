/** O que cada bicho guarda para ti, por espécie. */
const GIFTS = { gatinho: 'peixe', coelho: 'cenoura', pato: 'milho', ourico: 'cogumelo', cachorro: 'madeira', ovelha: 'flor', lontra: 'concha', coruja: 'semente', raposa: 'baga', tartaruga: 'maca' };
/** Pistas para quem ainda não chegou, sem dizer quem é. */
const CLUES = {
  gatinho: 'Está dentro de uma caixa, perto de casa.',
  coelho: 'Tem as orelhas mais compridas da ilha e foge de quem corre.',
  pato: 'Anda pelos nenúfares.',
  ourico: 'Gosta de folhas secas e pica um bocadinho.',
  cachorro: 'Espera por companhia na praia.',
  ovelha: 'Cheira a alfazema e parece uma nuvem.',
  lontra: 'Passa o dia no rio.',
  coruja: 'Só abre bem os olhos à noite, no pinhal.',
  raposa: 'Confunde-se com as folhas do outono.',
  tartaruga: 'Nunca tem pressa, nem para chegar ao mar.',
};
const LEVELS = [0, 45, 85]; // amizade para a casa, o canteiro e a grinalda
const EVERY = 1;

/** A peça de mobília que é a casinha de uma espécie. */
export const homeType = (species) => `casinha:${species}`;

/** Casinhas dos bichos: ganham-se quando um bicho vem viver contigo, põem-se no jardim e melhoram com a amizade. */
export function createVillageLife(game, state) {
  const { animals, bag, clock, decor, events, world } = game;
  const { village } = world;
  state.homes ??= null; // { espécie: nível }, vazio até à primeira vez
  state.knocks ??= {};
  let wait = 0;

  const owner = (species) => animals.list.filter((a) => a.adopted && a.species === species).sort((a, b) => b.state.bond - a.state.bond)[0];
  const levelOf = (species) => {
    const pet = owner(species);
    return pet ? LEVELS.filter((n) => pet.state.bond >= n).length : 0;
  };
  /** As casinhas já postas no jardim, com o sítio da porta. */
  const homes = () => decor.list.filter((d) => d.item.type.startsWith('casinha:')).map(({ item, object }) => ({
    species: item.type.slice(8), x: item.x, z: item.z, yaw: item.yaw, object, door: { x: item.x + Math.sin(item.yaw) * 1.7, z: item.z + Math.cos(item.yaw) * 1.7, r: 1 },
  }));
  const waiting = ({ species }) => owner(species) && !game.visit && state.knocks[species] !== clock.day;
  const has = (species) => game.save.gifts[homeType(species)] || game.save.decor.some((d) => d.type === homeType(species));

  if (state.homes) for (const [species, level] of Object.entries(state.homes)) village.raise(species, level, true);
  const dress = () => homes().forEach((h) => h.object.userData.level(state.homes?.[h.species] ?? 1));
  dress();

  function look() {
    const fresh = !state.homes;
    const levels = (state.homes ??= {});
    for (const { species } of village.lots) {
      // Quem já tinha bichos recebe as casinhas que lhe faltam.
      if (owner(species) && !has(species) && !game.decor.placing) game.save.gifts[homeType(species)] = 1;
      const before = levels[species] ?? 0;
      const level = Math.max(before, levelOf(species));
      if (level === before) continue;
      levels[species] = level;
      village.raise(species, level, fresh);
      if (fresh) continue;
      const { name } = owner(species);
      game.notify(before === 0 ? `${name} já tem casinha! Está em 🏗️, na mobília guardada, para pores no jardim. 🏡` : level === 2 ? `A casinha de ${name} ganhou flores e uma lanterna. 🌼` : `${name} é dos teus melhores amigos: a casinha tem luzes e uma estrela! ⭐`);
      events.emit('casinha', { species, level });
    }
  }

  const lotOf = (animal) => (game.visit || !animal.adopted ? null : homes().find((h) => h.species === animal.species));
  function homeOf(animal) {
    const lot = lotOf(animal);
    return lot ? { x: lot.door.x, z: lot.door.z, r: 3, village: true } : null;
  }

  /** Quem fica sem ti vive à porta da sua casinha, se já a puseste. */
  function settle() {
    for (const a of animals.list) {
      if (!a.adopted || a.state.follow) continue;
      const home = homeOf(a);
      if (home) a.home = home;
      else if (a.home.village) a.home = { ...world.places.casa };
    }
  }

  function knock(species) {
    const pet = owner(species);
    state.knocks[species] = clock.day;
    const kind = GIFTS[species];
    const n = state.homes?.[species] ?? 1;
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
    left: () => (homes().length ? homes().filter(waiting).length : null),
    /** A porta por bater mais perto. */
    next(pos) {
      const far = (l) => Math.hypot(l.door.x - pos.x, l.door.z - pos.z);
      return homes().filter(waiting).sort((a, b) => far(a) - far(b))[0]?.door ?? null;
    },
    actions(pos) {
      const near = (l) => Math.hypot(l.door.x - pos.x, l.door.z - pos.z) < 1.25;
      const home = homes().find(near);
      if (home) return waiting(home) ? [{ id: 'casinha', label: `Bater à porta: ${owner(home.species).name}`, icon: '🏡', run: () => knock(home.species) }] : [];
      const lot = village.lots.find(near);
      if (!lot || owner(lot.species)) return [];
      const { species } = lot;
      return [{ id: 'lote', label: 'Quem falta conhecer?', icon: '🐾', run: () => {
        const wild = species === 'gatinho' ? { ...world.places.caixa } : world.habitats.find((h) => h.species === species);
        game.guide = { x: wild.x, z: wild.z, r: wild.r };
        game.notify(`${CLUES[species]} Segue o fio. 🧶`);
      } }];
    },
    update(dt) {
      wait -= dt;
      if (wait > 0) return;
      wait = EVERY;
      dress();
      // As casinhas só se estreiam quando já se conhecem os vizinhos.
      if (game.visit || game.save.quests?.chapter < 2) return;
      look();
      settle();
    },
  };
}
