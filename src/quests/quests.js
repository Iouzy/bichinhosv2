import { CHAPTERS, NEW_WOOL, WOOL } from './story.js';

export { CHAPTERS };

const FIRST_ENDING = CHAPTERS.findIndex((c) => c.end) + 1;

/** O que se pode desejar num dia (ver days.js). */
export const WISHES = [
  { id: 'festas', text: 'Faz festas aos teus bichos', event: 'animal:festas', n: 3 },
  { id: 'comer', text: 'Dá de comer a um bicho', event: 'animal:comeu', n: 1 },
  { id: 'brincar', text: 'Brinca com um bicho', event: 'animal:brincou', n: 2 },
  { id: 'apanhar', text: 'Apanha coisas pela ilha', event: 'item:apanhado', n: 6 },
  { id: 'peixe', text: 'Pesca 2 peixes', event: 'peixe:apanhado', n: 2 },
  { id: 'colher', text: 'Colhe na horta', event: 'horta:colheu', n: 1 },
  { id: 'pedido', text: 'Faz um pedido de um vizinho', event: 'pedido', n: 1 },
  { id: 'truque', text: 'Faz um truque com um bicho', event: 'animal:truque', n: 1 },
  { id: 'fogueira', text: 'Ouve uma história na fogueira, à noite', event: 'fogueira', n: 1 },
  { id: 'batido', text: 'Prova um batido no Café da Maré', event: 'batido', n: 1 },
  { id: 'filme', text: 'Vê um filme no cinema, à noite', event: 'filme', n: 1 },
  { id: 'baloico', text: 'Anda no baloiço das cerejeiras', event: 'baloico', n: 1 },
  { id: 'barco', text: 'Vê o que o mar deixou ao pé do barco', event: 'barco', n: 1 },
  { id: 'termas', text: 'Toma um banho quente nas termas', event: 'termas', n: 1 },
  { id: 'lanterna', text: 'Lança uma lanterna ao céu, à noite', event: 'lanterna', n: 1 },
  { id: 'danca', text: 'Dança na pista até ao fim', event: 'danca', n: 1 },
  { id: 'balao', text: 'Dá uma volta de balão', event: 'balao', n: 1 },
  { id: 'casinha', text: 'Bate à porta de uma casinha da aldeia dos bichos', event: 'visitou:casinha', n: 1 },
  { id: 'abobora', text: 'Trata da abóbora gigante', event: 'abobora', n: 1 },
  { id: 'conversa', text: 'Conversa com 2 vizinhos', event: 'conversa', n: 2 },
];
/** As escondidas também são brincar. */
export const same = (name) => (name === 'animal:jogo' ? 'animal:brincou' : name);
const matches = (step, name, data) => step.event === name && (!step.species || data.animal?.species === step.species) && Object.entries(step.match ?? {}).every(([k, v]) => data[k] === v);

export function createQuests(game) {
  const state = (game.save.quests ??= { chapter: 0, step: 0, n: 0, told: 0 });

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

  /** Quantas cartas ainda faltam para abrir o próximo capítulo. */
  const missing = () => game.visit ? 0 : Math.max(0, (CHAPTERS[state.chapter]?.letters ?? 0) - (game.save.days?.letters ?? 0));
  const current = () => (game.visit || missing() ? null : CHAPTERS[state.chapter]?.steps[state.step] ?? null);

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

  /** Se já se está no sítio do passo, não é preciso sair e voltar a entrar. */
  function already(step) {
    if (step.done?.(game)) return true;
    if (step.event !== 'lugar' || !game.player) return false;
    const place = game.world.places[step.match.id];
    return !!place && Math.hypot(place.x - game.player.position.x, place.z - game.player.position.z) < place.r + 1;
  }

  function skipDone() {
    for (let step = current(); step && already(step); step = current()) advance();
  }

  game.events.on('*', (data, name) => {
    const step = current();
    if (step && !step.manual && matches(step, same(name), data)) {
      state.n += 1;
      if (state.n >= (step.n ?? 1)) advance();
    }
    skipDone();
  });
  skipDone();

  return {
    missing,
    /** O passo atual, para mostrar no ecrã e no mapa. */
    now() {
      const step = current();
      if (!step) return null;
      const chapter = CHAPTERS[state.chapter];
      return { chapter: state.chapter + 1, title: chapter.title, text: step.text, n: state.n, of: step.n ?? 1, step: state.step, steps: chapter.steps.length, target: target(step), says: step.says ?? null, match: step.match ?? null, event: step.event };
    },
    /** As páginas por contar, ou `null`. Cada capítulo conta-se uma só vez. */
    nextPages() {
      if (game.visit) return null;
      if (pendingEnd) {
        const { title, end } = pendingEnd;
        pendingEnd = null;
        return { title, pages: end.map(fill) };
      }
      const chapter = CHAPTERS[state.chapter];
      if (!chapter || missing() || state.told > state.chapter) return null;
      state.told = state.chapter + 1;
      return { title: chapter.title, pages: chapter.pages.map(fill) };
    },
    /** Volta a contar um capítulo já aberto (para ler no diário). */
    pagesOf(i) {
      const c = CHAPTERS[i];
      return { title: c.title, pages: [...c.pages, ...(c.end && state.chapter > i ? c.end : [])].map(fill) };
    },
    /** Os pedaços do fio e quais já voltaram; os novos só contam depois do primeiro final. */
    wool: () => Object.entries(state.chapter >= FIRST_ENDING ? { ...WOOL, ...NEW_WOOL } : WOOL).map(([species, color]) => ({ species, color, found: game.animals.list.some((a) => a.adopted && a.species === species) })),
    chapters: () => CHAPTERS.map((c, i) => ({ title: c.title, done: i < state.chapter, current: i === state.chapter && !missing() })),
  };
}
