import { ITEMS } from '../items/items.js';

const REACH = 1.7;
const near = (pos, p, r) => Math.hypot(pos.x - p.x, pos.z - p.z) < r;

/** O gesto que cumpre um passo da história. */
const GESTURES = { 'animal:comeu': 'comer', 'animal:festas': 'festas', 'animal:brincou': 'brincar' };
/** No primeiro capítulo só se mostra o essencial. */
const LATER = ['truques', 'ficar'];

/** O que se pode fazer aqui e agora, do mais importante para o menos. */
export function findActions(game) {
  const { player, world, animals, bag } = game;
  const pos = player.position;
  const { places } = world;
  if (game.fishing.active) return game.fishing.actions();
  if (game.decor.placing) return game.decor.actions(pos);
  if (game.spots.dancing || game.spots.flying) return game.spots.actions(pos);
  if (player.seat) return [...game.homeCinema.actions(pos), ...game.spots.seated(), { id: 'levantar', label: 'Levantar', icon: '🧍', run: () => player.stand() }];
  const out = [];

  const animal = animals.nearest(pos, 2.2);
  const quest = game.quests.now();
  const care = animal ? animals.actions(animal).map((a) => ({ ...a, run: () => {
    player.face(animal.position);
    player.play('mimo');
    animals.act(animal, a.id);
  } })).filter((a) => quest?.chapter !== 1 || !LATER.includes(a.id)) : [];
  // O que a história pede vem antes de tudo.
  const asked = animal?.adopted ? care.findIndex((a) => a.id === GESTURES[quest?.event]) : -1;
  if (asked >= 0) out.push(...care.splice(asked, 1));
  // Os teus bichos andam sempre atrás de ti: o que o sítio oferece vem antes deles.
  if (animal && !animal.adopted) out.push(...care);

  const guest = game.visits.actions(pos);
  out.push(...guest);
  const secret = !game.visit && world.secrets.find((s) => !s.found && near(pos, s, 1.8) && Math.abs(s.y - pos.y) < 3);
  if (secret) out.push({ id: 'segredo', label: 'Apanhar o novelinho dourado', icon: '✨', run: () => {
    if (!world.findSecret(secret.id)) return;
    player.face(secret);
    player.play('apanhar');
    game.save.secrets.push(secret.id);
    const n = game.save.secrets.length;
    const all = n === world.secrets.length;
    game.addCoins(all ? 100 : 8);
    game.notify(all ? 'Encontraste todos os novelinhos dourados! +100 🪙' : `Novelinho dourado ${n} de ${world.secrets.length}. +8 🪙`);
    game.events.emit('segredo', { n, all });
  } });

  out.push(...game.dates.actions(pos));
  const neighbour = game.neighbours.nearest(pos, 2);
  if (neighbour) out.push({ id: 'conversar', label: `Falar com ${neighbour.name}`, icon: '💬', run: () => game.hud.openPanel('conversa', neighbour) });

  let best = null;
  for (const it of world.pickups) {
    const d = Math.hypot(it.x - pos.x, it.z - pos.z);
    if (it.ready && d < REACH && (!best || d < best.d)) best = { it, d };
  }
  if (best) {
    const { it } = best;
    out.push({ id: 'apanhar', label: `Apanhar ${ITEMS[it.kind].name.toLowerCase()}`, icon: ITEMS[it.kind].icon, run: () => {
      if (!world.take(it.id)) return;
      player.face(it);
      player.play('apanhar');
      bag.add(it.kind, 1);
      game.events.emit('item:apanhado', { kind: it.kind, n: 1 });
    } });
  }

  out.push(...game.rooms.actions(pos), ...game.garden.actions(pos));
  if (!game.visit && near(pos, places.quadro, 2)) out.push({ id: 'quadro', label: 'Ler o quadro da ilha', icon: '📌', run: () => game.hud.openPanel('quadro') });
  if (near(pos, places.banca, places.banca.r + 1)) out.push({ id: 'loja', label: 'Ver a banca', icon: '🧺', run: () => game.hud.openPanel('banca') });
  if (near(pos, places.cais, places.cais.r + 1) || near(pos, places.lago, places.lago.r + 2.5)) out.push(...game.fishing.actions());
  out.push(...game.cinema.actions(pos), ...game.spots.actions(pos));
  out.push(...game.homeCinema.actions(pos));
  out.push(...game.decor.actions(pos), ...game.photos.actions(pos));
  out.push(...game.rooms.decorate());
  if (animal?.adopted) out.push(...care);
  return out;
}
