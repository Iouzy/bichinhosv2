import { ITEMS } from '../items/items.js';
import { LETTERS, POSTCARDS } from './letters.js';
import { WISHES, same } from './quests.js';

const KNOT_COINS = 6;
const CARD = 7; // visitas para encher um cartão
const VISIT_GIFTS = [['biscoito', 3], ['semente', 5], ['novelo', 1], ['maca', 3], ['racao', 4], ['flor', 5], ['concha', 4]];
const CARD_GIFTS = ['poltrona', 'planta', 'telefone', 'biombo', 'televisao', 'secretaria'];

const CARE = [
  { text: 'Faz festas a um bicho teu', event: 'animal:festas' },
  { text: 'Brinca com um bicho teu', event: 'animal:brincou' },
  { text: 'Dá de comer a um bicho teu', event: 'animal:comeu' },
];

/** O dia de hoje no relógio de quem joga, como `2026-12-24`. */
export function localDay(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

/** De 24 a 26 de dezembro a caixa traz um pinheirinho. */
const isChristmas = (day) => ['12-24', '12-25', '12-26'].includes(day.slice(5));

/**
 * O que dá sentido a cada dia: três nós por dia de jogo (um bicho, um vizinho e
 * um desejo), uma carta por dia real quando se dão os três, e uma caixa por cada dia real em
 * que se volta. Nada disto se perde por faltar.
 */
export function createDays(game, { today = localDay } = {}) {
  const { save } = game;
  const state = (save.days ??= { day: 0, tied: {}, n: 0, letters: 0, letterDay: null, cards: 0, visits: 0, last: null });
  save.gifts ??= {}; // peças oferecidas ainda por pôr: { tipo: quantas }

  const give = (type) => (save.gifts[type] = (save.gifts[type] ?? 0) + 1);
  const open = () => !game.visit && save.quests.chapter >= 1; // antes disso só há o gatinho

  /** O bicho que hoje pediu alguma coisa, se algum pediu. */
  const asking = () => game.animals.list.find((a) => a.adopted && game.animals.view?.(a).request);

  function plan() {
    if (state.day !== game.clock.day) Object.assign(state, { day: game.clock.day, tied: {}, n: 0 });
    const { day } = state;
    const wishes = WISHES.filter((w) => w.id !== 'pedido' && !CARE.some((c) => c.event === w.event));
    const wish = wishes[day % wishes.length];
    const pet = asking();
    const care = CARE[day % CARE.length];
    return [
      { id: 'bicho', icon: '🐾', event: pet ? 'animal:pedido' : care.event, text: pet ? `${pet.name}: ${game.animals.view(pet).request.text}` : care.text, n: 1 },
      { id: 'vizinho', icon: '🏡', event: 'pedido', text: 'Cumpre o pedido de um vizinho', n: 1 },
      { id: 'desejo', icon: '⭐', event: wish.event, text: wish.text, n: wish.n },
    ].map((k) => ({ ...k, done: !!state.tied[k.id], had: k.id === 'desejo' ? state.n : 0 }));
  }

  let letter = null;

  function finish() {
    const i = state.letters;
    const next = LETTERS[i];
    if (next && state.letterDay !== today()) {
      state.letterDay = today();
      state.letters++;
      give(next.gift);
      letter = { title: next.title, pages: next.text, gift: next.gift, from: `Carta ${i + 1} de ${LETTERS.length}` };
    } else {
      const pets = game.animals.list.filter((a) => a.adopted);
      const card = state.cards++;
      const pet = pets[card % pets.length];
      game.addCoins(25);
      letter = { title: `Um postal de ${pet?.name ?? 'alguém'}`, pages: [POSTCARDS[card % POSTCARDS.length]], coins: 25, from: 'Postal' };
    }
    game.events.emit('dia:completo', { letters: state.letters });
  }

  game.events.on('*', (data, name) => {
    if (!open() || letter) return;
    for (const k of plan()) {
      if (k.done || k.event !== same(name)) continue;
      if (k.n > 1 && ++state.n < k.n) continue;
      state.tied[k.id] = true;
      game.addCoins(KNOT_COINS);
      const count = Object.keys(state.tied).length;
      if (count === 3) return finish();
      game.notify(`Nó dado! ${count} de 3 (+${KNOT_COINS} 🪙)`);
      game.events.emit('dia:no', { count });
    }
  });

  return {
    open,
    plan,
    /** A carta por ler, uma só vez. */
    takeLetter() {
      const l = letter;
      letter = null;
      return l;
    },
    /** Hoje já chegou uma carta? A próxima vem noutro dia real. */
    posted: () => state.letterDay === today(),
    letters: () => LETTERS.slice(0, state.letters),
    total: LETTERS.length,
    /** A caixa do dia real, ou `null` se hoje já se abriu. */
    greet() {
      const day = today();
      if (!open() || state.last === day) return null;
      const first = state.last === null;
      state.last = day;
      const i = state.visits++;
      const gifts = [];
      const [kind, n] = VISIT_GIFTS[i % VISIT_GIFTS.length];
      game.bag.add(kind, n);
      gifts.push({ icon: ITEMS[kind].icon, text: `${n} × ${ITEMS[kind].name.toLowerCase()}` });
      if (isChristmas(day) && save.christmas !== day.slice(0, 4)) {
        save.christmas = day.slice(0, 4);
        give('pinheiro');
        gifts.push({ icon: '🎄', text: 'Um pinheirinho de Natal', type: 'pinheiro' });
      }
      const party = game.dates?.now() ?? [];
      const stamps = (i % CARD) + 1;
      if (stamps === CARD) {
        const type = CARD_GIFTS[Math.floor(i / CARD) % CARD_GIFTS.length];
        give(type);
        gifts.push({ icon: '🎁', text: 'Cartão cheio: um móvel de prenda', type });
      }
      const news = game.animals.news?.() ?? [];
      return { first, gifts, stamps, card: CARD, news, party };
    },
  };
}
