import { ITEMS } from '../items/items.js';

const REACH = 1.7;
const near = (pos, p, r) => Math.hypot(pos.x - p.x, pos.z - p.z) < r;

/** O que se pode fazer aqui e agora, do mais importante para o menos. */
export function findActions(game) {
  const { player, world, animals, bag } = game;
  const pos = player.position;
  const { places } = world;
  if (game.fishing.active) return game.fishing.actions();
  const out = [];

  const animal = animals.nearest(pos, 2.2);
  if (animal) {
    for (const a of animals.actions(animal)) {
      out.push({ ...a, run: () => {
        player.face(animal.position);
        player.play('mimo');
        animals.act(animal, a.id);
      } });
    }
  }

  const neighbour = game.neighbours.nearest(pos, 2.4);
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

  out.push(...game.garden.actions(pos));
  if (near(pos, places.banca, places.banca.r + 1)) out.push({ id: 'loja', label: 'Ver a banca', icon: '🧺', run: () => game.hud.openPanel('banca') });
  if (near(pos, places.cais, places.cais.r + 1) || near(pos, places.lago, places.lago.r + 2.5)) out.push(...game.fishing.actions());
  if (near(pos, places.cama, places.cama.r)) out.push({ id: 'dormir', label: 'Dormir até de manhã', icon: '🌙', run: () => game.hud.sleep() });
  return out;
}
