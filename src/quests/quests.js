const adopted = (game) => game.animals.list.filter((a) => a.adopted).length;

/**
 * A história. Cada passo espera por um evento (`event`, com `match` opcional)
 * `n` vezes. `done(game)` salta o passo se já estiver feito.
 */
export const CHAPTERS = [
  {
    title: 'Miau?',
    reward: 10,
    steps: [
      { text: 'Há um barulhinho perto de casa. Vai ver a caixa de cartão', event: 'lugar', match: { id: 'caixa' }, place: 'caixa', done: (g) => adopted(g) > 0 },
      { text: 'Leva o gatinho contigo', event: 'animal:adotado', place: 'caixa', done: (g) => adopted(g) > 0 },
      { text: 'Dá um nome ao gatinho', event: 'animal:nome', done: (g) => !!g.save.seen.nome },
      { text: 'Dá-lhe de comer', event: 'animal:comeu' },
      { text: 'Faz-lhe festas', event: 'animal:festas' },
    ],
  },
  {
    title: 'A volta à ilha',
    reward: 15,
    steps: [
      { text: 'Apanha 5 coisas pelo caminho', event: 'item:apanhado', n: 5 },
      { text: 'Conhece a Benedita, a padeira', event: 'conversa', match: { id: 'benedita' }, place: 'vizinho1' },
      { text: 'Conhece o Xavier, o inventor', event: 'conversa', match: { id: 'xavier' }, place: 'vizinho2' },
      { text: 'Conhece o Tomé, o faroleiro', event: 'conversa', match: { id: 'tome' }, place: 'vizinho3' },
    ],
  },
  {
    title: 'Mais um lugar à mesa',
    reward: 25,
    steps: [
      { text: 'Encontra um bicho selvagem e ganha um pouco da confiança dele', event: 'animal:confianca', done: (g) => adopted(g) > 1 },
      { text: 'Volta sempre que puderes, até ele querer viver contigo', event: 'animal:adotado', done: (g) => adopted(g) > 1 },
    ],
  },
  {
    title: 'Mãos na terra',
    reward: 20,
    steps: [
      { text: 'Vende alguma coisa na banca da praça', event: 'item:vendido', place: 'banca' },
      { text: 'Compra sementes na banca', event: 'item:comprado', match: { kind: 'semente' }, place: 'banca', done: (g) => g.bag.count('semente') > 0 },
      { text: 'Semeia num canteiro da horta', event: 'horta:semeou', place: 'horta' },
      { text: 'Rega o canteiro', event: 'horta:regou', place: 'horta' },
      { text: 'Espera que cresçam e colhe as cenouras', event: 'horta:colheu', place: 'horta' },
    ],
  },
  {
    title: 'Maré boa',
    reward: 25,
    steps: [
      { text: 'Lança a linha no cais ou no lago', event: 'pesca:lancou', place: 'cais' },
      { text: 'Apanha 3 peixes. Puxa quando a boia afundar', event: 'peixe:apanhado', n: 3, place: 'cais' },
      { text: 'Faz o pedido de um vizinho', event: 'pedido' },
    ],
  },
  {
    title: 'Um lar para todos',
    reward: 30,
    steps: [
      { text: 'Junta 4 madeiras', event: 'item:apanhado', match: { kind: 'madeira' }, n: 4, place: 'bosque', done: (g) => g.bag.count('madeira') >= 4 },
      { text: 'Constrói qualquer coisa na oficina 🔨', event: 'decor:pos' },
    ],
  },
  {
    title: 'Casa cheia',
    reward: 60,
    steps: [{ text: 'Tem 4 bichos a viver contigo', event: 'animal:adotado', done: (g) => adopted(g) >= 4, manual: true }],
  },
];

/** Desejos do dia: três por dia de jogo, sem castigo por não os cumprir. */
export const WISHES = [
  { id: 'festas', text: 'Faz festas aos teus bichos', event: 'animal:festas', n: 3 },
  { id: 'comer', text: 'Dá de comer a um bicho', event: 'animal:comeu', n: 1 },
  { id: 'brincar', text: 'Brinca com um bicho', event: 'animal:brincou', n: 2 },
  { id: 'apanhar', text: 'Apanha coisas pela ilha', event: 'item:apanhado', n: 6 },
  { id: 'peixe', text: 'Pesca 2 peixes', event: 'peixe:apanhado', n: 2 },
  { id: 'colher', text: 'Colhe na horta', event: 'horta:colheu', n: 1 },
  { id: 'pedido', text: 'Faz um pedido de um vizinho', event: 'pedido', n: 1 },
  { id: 'conversa', text: 'Conversa com 2 vizinhos', event: 'conversa', n: 2 },
];
export const WISH_REWARD = 6;

/** Os três desejos de um dia: o mesmo dia dá sempre os mesmos. */
export function wishesFor(day) {
  const start = (day * 3) % WISHES.length;
  return [0, 1, 2].map((i) => WISHES[(start + i) % WISHES.length]);
}

const matches = (step, name, data) => step.event === name && Object.entries(step.match ?? {}).every(([k, v]) => data[k] === v);

export function createQuests(game) {
  const state = (game.save.quests ??= { chapter: 0, step: 0, n: 0, day: 0, wishes: {} });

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
      return { chapter: state.chapter + 1, title: chapter.title, text: step.text, n: state.n, of: step.n ?? 1, step: state.step, steps: chapter.steps.length, place: step.place ?? null };
    },
    wishes() {
      newDay();
      return wishesFor(state.day).map((w) => ({ ...w, had: Math.min(w.n, state.wishes[w.id] ?? 0) }));
    },
    chapters: () => CHAPTERS.map((c, i) => ({ title: c.title, done: i < state.chapter, current: i === state.chapter })),
  };
}
