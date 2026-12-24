import { localDay } from './days.js';

export const MAX_DATES = 8;
const COINS = 40;
const BOND = 3;

/** `2026-12-24` ou `12-24` → `12-24`, ou `null` se não for uma data. */
export function monthDay(value) {
  const [, m, d] = /^(?:\d{4}-)?(\d\d)-(\d\d)$/.exec(value ?? '') ?? [];
  const days = new Date(Date.UTC(2024, Number(m), 0)).getUTCDate(); // 2024 tem 29 de fevereiro
  return m >= 1 && m <= 12 && d >= 1 && d <= days ? `${m}-${d}` : null;
}

/** Quantos dias faltam de `today` até à próxima vez que `day` chega. */
export function daysUntil(day, today) {
  const [y, m, d] = today.split('-').map(Number);
  const [mm, dd] = day.split('-').map(Number);
  const from = Date.UTC(y, m - 1, d);
  let to = Date.UTC(y, mm - 1, dd);
  if (to < from) to = Date.UTC(y + 1, mm - 1, dd);
  return Math.round((to - from) / 864e5);
}

/** Dias especiais: quem joga marca as datas, e no próprio dia há bolo na praça para quem lá estiver. */
export function createDates(game, { today = localDay } = {}) {
  const { save, events } = game;
  const list = (save.dates ??= []); // [{ name, day: 'MM-DD' }]
  let wait = 0;

  /** O que se festeja hoje: na ilha de outra pessoa, contam as datas dela. */
  const now = () => (game.visit ? save.party ?? [] : list.filter((d) => daysUntil(d.day, today()) === 0).map((d) => d.name));

  function blow() {
    const { cake } = game.world.party;
    save.candles = today();
    game.player.face(cake);
    game.player.play('mimo');
    game.world.party.blow();
    const at = game.player.object.position.clone().setY(cake.y + 1.7);
    for (const kind of ['estrela', 'coracao']) game.animals.effects.burst(kind, at, 14, { spread: 1.4, life: 2.2, up: 0.7 });
    for (const a of game.animals.list) {
      if (!a.adopted || Math.hypot(a.position.x - cake.x, a.position.z - cake.z) > 9) continue;
      a.state.bond = Math.min(100, a.state.bond + BOND);
      a.body.setMood('apaixonado');
      a.body.play('saltar');
    }
    game.addCoins(COINS);
    game.bag.add('tarte', 1);
    game.notify(`Pede um desejo! Guardaste uma fatia. 🥧 +${COINS} 🪙`);
    events.emit('festa:velas', {});
  }

  return {
    now,
    /** As datas marcadas, da mais próxima para a mais distante. */
    list: () => list.map((d, i) => ({ ...d, i, left: daysUntil(d.day, today()) })).sort((a, b) => a.left - b.left),
    add(name, value) {
      const day = monthDay(value);
      const clean = String(name ?? '').trim().slice(0, 28);
      if (!day || !clean || list.length >= MAX_DATES) return false;
      list.push({ name: clean, day });
      wait = 0;
      return true;
    },
    remove(i) {
      list.splice(i, 1);
      wait = 0;
    },
    actions(pos) {
      const { cake } = game.world.party;
      if (!game.world.party.shown || save.candles === today() || Math.hypot(cake.x - pos.x, cake.z - pos.z) > 2.2) return [];
      return [{ id: 'velas', label: 'Soprar as velas', icon: '🎂', run: blow }];
    },
    update(dt) {
      wait -= dt;
      if (wait > 0) return;
      wait = 2;
      game.world.party.show(now().length > 0, save.candles !== today());
    },
  };
}
