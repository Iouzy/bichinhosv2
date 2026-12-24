import * as life from '../animals/life/needs.js';
import { DECOR } from './decor.js';
import { ITEMS } from './items.js';
import { RECIPES, canMake } from './recipes.js';
import { progress, use } from './ladders.js';

/** Programas da televisão: cada aparelho apanha os primeiros `channels`. */
export const CHANNELS = [
  { id: 'novela', icon: '🌹', name: 'Novela da noite', text: 'Ela volta sempre no último minuto' },
  { id: 'desenhos', icon: '🖍️', name: 'Desenhos animados', text: 'Um novelo que foge e nunca é apanhado' },
  { id: 'tempo', icon: '⛅', name: 'O tempo', text: 'Amanhã, sol com possibilidade de gatinhos' },
  { id: 'cozinha', icon: '👩‍🍳', name: 'Cozinha da Avó', text: 'O segredo é mexer sempre para o mesmo lado' },
  { id: 'natureza', icon: '🦉', name: 'Vida selvagem', text: 'Os teus bichos reconhecem os primos' },
  { id: 'concurso', icon: '🎡', name: 'Roda da Sorte', text: 'Toda a gente sabia a resposta em casa' },
  { id: 'musica', icon: '🎤', name: 'Festival da Canção', text: 'Vestidos compridos e muito vento' },
  { id: 'filme', icon: '🎬', name: 'Filme da tarde', text: 'Uma carta de amor perdida durante trinta anos' },
  { id: 'espaco', icon: '🚀', name: 'Viagem à Lua', text: 'O gato astronauta já lá estava' },
];
export const isDish = (kind) => !!ITEMS[kind]?.dish;
const REACH = 4.5; // metros a que um bicho ainda dá conta do que se passa

/** O que se faz com os móveis da casa, e o que isso desbloqueia. */
export function createHousehold(game) {
  const { save, bag, events } = game;
  save.fridge ??= {};
  save.dishes ??= []; // loiça por lavar
  save.today ??= { day: 0 }; // o que hoje já contou

  const today = () => {
    if (save.today.day !== game.clock.day) save.today = { day: game.clock.day };
    return save.today;
  };
  const pets = () => game.animals.list
    .filter((a) => a.adopted && Math.hypot(a.position.x - game.player.position.x, a.position.z - game.player.position.z) < REACH)
    .sort((a, b) => a.position.distanceTo(game.player.position) - b.position.distanceTo(game.player.position));

  /** Conta um uso. Com `daily`, o mesmo tipo só conta uma vez por dia. */
  function count(type, kind, daily = false, quiet = false) {
    if (game.visit) return;
    const key = `${type}:${kind}`;
    if (daily && today()[key]) return;
    if (daily) today()[key] = 1;
    const next = use(save, type, kind);
    events.emit('casa:usou', { type, kind });
    if (next) {
      game.notify(`${DECOR[next].icon} ${DECOR[next].name}: já podes ter! Está em Construir, na mobília.`);
      events.emit('casa:desbloqueou', { type: next });
      return;
    }
    const p = progress(save, type);
    if (p && !p.done && !quiet) game.notify(`${DECOR[p.next].icon} ${DECOR[p.next].name}: ${tally(p)}`);
  }

  function cheer(list, need, amount) {
    for (const a of list) {
      life.fill(a.state, need, amount);
      a.body.setMood('feliz');
      game.animals.effects?.burst('coracao', a.body.above(), 3);
    }
  }

  /** Entre os tipos que servem agora, o que ainda falta fazer. */
  const fresh = (type, kinds) => kinds.find((k) => !save.uses?.[type]?.[k]) ?? kinds[0];
  const names = (list) => list.map((a) => a.name).join(' e ');

  const DOES = {
    cozinhar: (type) => [{ id: 'cozinhar', label: 'Cozinhar', icon: '🍳', run: () => game.hud.openPanel('cozinha', type) }],
    guardar: (type) => [{ id: 'guardar', label: 'Abrir', icon: DECOR[type].icon, run: () => game.hud.openPanel('frigorifico', type) }],
    aquecer: (type) => [{ id: 'aquecer', label: 'Aquecer um prato', icon: '♨️', run: () => game.hud.openPanel('aquecer', type) }],
    comer: (type) => [{ id: 'comer-mesa', label: 'Pôr a mesa', icon: '🍽️', run: () => game.hud.openPanel('refeicao', type) }],
    ver: (type) => [{ id: 'ver-tv', label: 'Ver televisão', icon: '📺', run: () => game.hud.openPanel('canais', type) }],
    lavar: (type) => (save.dishes.length ? [{ id: 'lavar', label: `Lavar a loiça (${save.dishes.length})`, icon: '🫧', run: () => {
      const washed = save.dishes.splice(0, DECOR[type].washes);
      game.player.play('mimo');
      game.addCoins(washed.length);
      events.emit('casa:lavou', {});
      game.notify(`${washed.length === 1 ? 'Uma peça a brilhar' : `${washed.length} peças a brilhar`}. +${washed.length} 🪙`);
      washed.forEach((kind, i) => count(type, kind, false, i < washed.length - 1));
    } }] : []),
    banho(type) {
      const dirty = pets().filter((a) => !today()[`${type}:${a.species}`]).slice(0, DECOR[type].fits);
      const out = [];
      if (dirty.length) out.push({ id: 'banho', label: `Dar banho: ${dirty.length > 2 ? 'a todos' : names(dirty)}`, icon: '🫧', run: () => {
        game.player.play('mimo');
        cheer(dirty, 'carinho', 22);
        events.emit('casa:banho', {});
        game.notify(`${names(dirty)}: a cheirar a sabonete!`);
        for (const a of dirty) count(type, a.species, true);
      } });
      if (type !== 'selha' && !today()[`${type}:tu`]) out.push({ id: 'banho-eu', label: 'Tomar banho', icon: '🛁', run: () => {
        events.emit('casa:banho', {});
        game.hud.fade(() => count(type, 'tu', true), { text: 'Que bem que soube', ms: 1800 });
      } });
      return out;
    },
    sanita: () => [{ id: 'sanita', label: 'Usar a sanita', icon: '🚽', run: () => game.hud.fade(() => events.emit('casa:lavou', {}), { text: '…', ms: 1100 }) }],
    cara: () => [{ id: 'cara', label: 'Lavar a cara', icon: '🧼', run: () => {
      game.player.play('mimo');
      events.emit('casa:lavou', {});
      game.notify('Fresquinho. O dia pode começar.');
    } }],
    dormir(type) {
      if (game.visit) return [];
      const night = game.clock.hour > 19 || game.clock.hour < 6;
      return [{ id: 'dormir', label: night ? 'Dormir até de manhã' : 'Dormir uma sesta', icon: '🌙', run: () => {
        const near = pets().slice(0, DECOR[type].beds);
        const kind = fresh(type, [...near.map((a) => a.species), ...(game.world.weather.rain + game.world.weather.snow > 0.3 ? ['chuva'] : []), night ? 'noite' : 'sesta']);
        cheer(near, 'carinho', 15);
        if (night) game.hud.sleep();
        else game.hud.fade(() => {
          game.clock.skip(2);
          for (const a of near) life.fill(a.state, 'sono', 40);
        }, { text: near.length ? `Sesta com ${names(near)}` : 'Uma sesta', ms: 1900 });
        count(type, kind);
      } }];
    },
  };

  let day = game.clock.day;
  return {
    actions: (item) => DOES[DECOR[item.type].does]?.(item.type) ?? [],
    count,
    pets,
    tally,
    /** Receitas que este fogão sabe fazer, e as que pedem um melhor. */
    recipes: (type) => RECIPES.casa.map((r) => ({ ...r, locked: r.level > DECOR[type].cooks })),
    cook(type, recipe) {
      if (!canMake(bag, recipe)) return;
      for (const [k, n] of Object.entries(recipe.cost)) bag.take(k, n);
      const n = recipe.n * DECOR[type].batch;
      bag.add(recipe.id, n);
      save.dishes.push(recipe.pot);
      if (save.dishes.length > 12) save.dishes.shift();
      events.emit('receita:feita', { id: recipe.id, place: 'casa' });
      count(type, recipe.id);
    },
    /** Pratos feitos que se têm à mão, na mochila ou no frio. */
    dishes() {
      const all = {};
      for (const [k, n] of [...bag.entries(), ...Object.entries(save.fridge)]) if (isDish(k)) all[k] = (all[k] ?? 0) + n;
      return Object.entries(all);
    },
    takeDish(kind) {
      if (bag.take(kind)) return;
      if (!--save.fridge[kind]) delete save.fridge[kind];
    },
    stored: () => Object.values(save.fridge).reduce((a, b) => a + b, 0),
    put(type, kind) {
      if (this.stored() >= DECOR[type].shelves || !bag.take(kind)) return;
      save.fridge[kind] = (save.fridge[kind] ?? 0) + 1;
      // Tirar e voltar a pôr não conta outra vez.
      const key = `frio:${kind}`;
      today()[key] = (today()[key] ?? 0) + 1;
      if (today()[key] <= 2) count(type, kind);
    },
    take(kind) {
      if (!save.fridge[kind]) return;
      if (!--save.fridge[kind]) delete save.fridge[kind];
      bag.add(kind);
    },
    warm(type, kind) {
      this.takeDish(kind);
      const fed = pets().slice(0, DECOR[type].plates);
      cheer(fed, 'fome', 45);
      save.dishes.push('prato');
      game.notify(fed.length ? `Quentinho para ${names(fed)}.` : 'Quentinho, e só para ti.');
      count(type, kind);
    },
    serve(type, kind) {
      this.takeDish(kind);
      const guests = pets().slice(0, DECOR[type].seats);
      cheer(guests, 'fome', 35);
      cheer(guests, 'carinho', 15);
      save.dishes.push('prato', 'copo');
      events.emit('casa:mesa', { kind, guests: guests.length });
      game.notify(guests.length ? `${ITEMS[kind].icon} À mesa com ${names(guests)}.` : `${ITEMS[kind].icon} Uma refeição sossegada.`);
      count(type, kind);
    },
    watch(type, channel) {
      const near = pets();
      cheer(near, 'diversao', 18);
      game.notify(`${channel.icon} ${channel.name}: ${channel.text.toLowerCase()}.`);
      count(type, channel.id, true);
    },
    rest(type) {
      const near = pets().slice(0, 4);
      const { fires } = game.build.house;
      const warm = fires().some((f) => Math.hypot(f.x - game.player.position.x, f.z - game.player.position.z) < 3.5);
      const kinds = [...near.map((a) => a.species), ...(warm ? ['lareira'] : []), 'sossego'].filter((k) => !today()[`${type}:${k}`]);
      cheer(near, 'carinho', 6);
      if (kinds.length) count(type, fresh(type, kinds), true);
    },
    update() {
      if (day === game.clock.day || game.visit) return;
      day = game.clock.day;
      // De manhã, os bichos servem-se sozinhos pela portinha.
      if (!save.decor.some((d) => DECOR[d.type]?.pets)) return;
      const ate = [];
      for (const a of game.animals.list) {
        const kind = a.adopted && a.state.needs.fome < 90 && Object.keys(save.fridge)[0];
        if (!kind) continue;
        if (!--save.fridge[kind]) delete save.fridge[kind];
        life.fill(a.state, 'fome', 50);
        ate.push(a);
      }
      if (ate.length) game.notify(`${names(ate)}: pequeno-almoço tomado, sem te acordar.`);
    },
  };
}

/** «4 de 6 receitas, 3 de 4 diferentes» */
export function tally({ times, kinds, need, what }) {
  return `${Math.min(times, need.times)} de ${need.times} ${what[1]}, ${Math.min(kinds, need.kinds)} de ${need.kinds} diferentes`;
}
