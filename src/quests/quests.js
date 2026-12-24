import { CHAPTERS, NEW_WOOL, WOOL } from './story.js';

export { CHAPTERS };

const FIRST_ENDING = CHAPTERS.findIndex((c) => c.end) + 1;

/** Desejos do dia: três por dia de jogo, sem castigo por não os cumprir. */
export const WISHES = [
  { id: 'festas', text: 'Faz festas aos teus bichos', event: 'animal:festas', n: 3 },
  { id: 'comer', text: 'Dá de comer a um bicho', event: 'animal:comeu', n: 1 },
  { id: 'brincar', text: 'Brinca com um bicho', event: 'animal:brincou', n: 2 },
  { id: 'apanhar', text: 'Apanha coisas pela ilha', event: 'item:apanhado', n: 6 },
  { id: 'peixe', text: 'Pesca 2 peixes', event: 'peixe:apanhado', n: 2 },
  { id: 'colher', text: 'Colhe na horta', event: 'horta:colheu', n: 1 },
  { id: 'pedido', text: 'Faz um pedido de um vizinho', event: 'pedido', n: 1 },
  { id: 'truque', text: 'Faz um truque com um bicho', event: 'animal:truque', n: 1 },
  { id: 'conversa', text: 'Conversa com 2 vizinhos', event: 'conversa', n: 2 },
];
export const WISH_REWARD = 6;

/** Os três desejos de um dia: o mesmo dia dá sempre os mesmos. */
export function wishesFor(day) {
  const start = (day * 4) % WISHES.length;
  return [0, 1, 2].map((i) => WISHES[(start + i) % WISHES.length]);
}

const matches = (step, name, data) => step.event === name && (!step.species || data.animal?.species === step.species) && Object.entries(step.match ?? {}).every(([k, v]) => data[k] === v);

export function createQuests(game) {
  const state = (game.save.quests ??= { chapter: 0, step: 0, n: 0, day: 0, wishes: {}, told: 0 });

  let pendingEnd = null;

  /** Onde fica o passo: um sítio da ilha ou o bicho de que se fala. */
  function target(step) {
    if (step.place) return game.world.places[step.place] ?? null;
    if (!step.species) return null;
    const animal = game.animals.list.find((a) => a.species === step.species && !a.adopted);
    return animal ? { x: animal.position.x, z: animal.position.z, r: 1.5 } : null;
  }

  /** `{gatinho}` passa a ser o nome que lhe deram. */
  function fill(text) {
    const cat = game.animals.list.find((a) => a.species === 'gatinho' && a.adopted);
    return text.replaceAll('{gatinho}', cat?.name || 'O gatinho');
  }

  const current = () => CHAPTERS[state.chapter]?.steps[state.step] ?? null;

  function advance() {
    const chapter = CHAPTERS[state.chapter];
    state.step++;
    state.n = 0;
    if (state.step < chapter.steps.length) return game.events.emit('missao:passo', {});
    state.chapter++;
    state.step = 0;
    game.addCoins(chapter.reward);
    game.events.emit('missao:capitulo', { title: chapter.title, reward: chapter.reward });
    if (chapter.end) pendingEnd = chapter;
  }

  function skipDone() {
    while (current()?.done?.(game)) advance();
  }

  function newDay() {
    if (state.day === game.clock.day) return;
    state.day = game.clock.day;
    state.wishes = {};
  }

  game.events.on('*', (data, name) => {
    newDay();
    for (const wish of wishesFor(state.day)) {
      const had = state.wishes[wish.id] ?? 0;
      if (wish.event !== name || had >= wish.n) continue;
      state.wishes[wish.id] = had + 1;
      if (had + 1 === wish.n) {
        game.addCoins(WISH_REWARD);
        game.notify(`Desejo cumprido: ${wish.text.toLowerCase()} (+${WISH_REWARD} 🪙)`);
      }
    }
    const step = current();
    if (step && !step.manual && matches(step, name, data)) {
      state.n += 1;
      if (state.n >= (step.n ?? 1)) advance();
    }
    skipDone();
  });
  skipDone();

  return {
    /** O passo atual, para mostrar no ecrã e no mapa. */
    now() {
      const step = current();
      if (!step) return null;
      const chapter = CHAPTERS[state.chapter];
      return { chapter: state.chapter + 1, title: chapter.title, text: step.text, n: state.n, of: step.n ?? 1, step: state.step, steps: chapter.steps.length, target: target(step), says: step.says ?? null, match: step.match ?? null };
    },
    /** As páginas por contar, ou `null`. Cada capítulo conta-se uma só vez. */
    nextPages() {
      if (pendingEnd) {
        const { title, end } = pendingEnd;
        pendingEnd = null;
        return { title, pages: end.map(fill) };
      }
      const chapter = CHAPTERS[state.chapter];
      if (!chapter || state.told > state.chapter) return null;
      state.told = state.chapter + 1;
      return { title: chapter.title, pages: chapter.pages.map(fill) };
    },
    /** Volta a contar um capítulo já aberto (para ler no diário). */
    pagesOf(i) {
      const c = CHAPTERS[i];
      return { title: c.title, pages: [...c.pages, ...(c.end && state.chapter > i ? c.end : [])].map(fill) };
    },
    /** Os pedaços do fio e quais já voltaram; os três novos só contam depois do primeiro final. */
    wool: () => Object.entries(state.chapter >= FIRST_ENDING ? { ...WOOL, ...NEW_WOOL } : WOOL).map(([species, color]) => ({ species, color, found: game.animals.list.some((a) => a.adopted && a.species === species) })),
    wishes() {
      newDay();
      return wishesFor(state.day).map((w) => ({ ...w, had: Math.min(w.n, state.wishes[w.id] ?? 0) }));
    },
    chapters: () => CHAPTERS.map((c, i) => ({ title: c.title, done: i < state.chapter, current: i === state.chapter })),
  };
}
