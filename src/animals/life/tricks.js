// Regras dos truques, sem nada de 3D: o que se pode ensinar, quando, e quantas lições leva.

/** `bond` é a ligação precisa para começar a ensinar; `pose` é a ação do corpo e `hold` quanto tempo fica. */
export const TRICKS = [
  { id: 'senta', name: 'Senta', lesson: 'a sentar', icon: '🪑', bond: 0, pose: 'sentar', hold: 2.4 },
  { id: 'patinha', name: 'Dá a patinha', lesson: 'a dar a patinha', icon: '🤝', bond: 8, pose: 'patinha', hold: 2.6 },
  { id: 'deita', name: 'Deita', lesson: 'a deitar', icon: '😌', bond: 16, pose: 'deitar', hold: 2.6 },
  { id: 'pirueta', name: 'Pirueta', lesson: 'uma pirueta', icon: '🌀', bond: 26, pose: 'pirueta', hold: 1.2 },
  { id: 'rebola', name: 'Rebola', lesson: 'a rebolar', icon: '🙃', bond: 36, pose: 'rebolar', hold: 4.2 },
  { id: 'venia', name: 'Faz uma vénia', lesson: 'a fazer uma vénia', icon: '🎩', bond: 48, pose: 'venia', hold: 2.4 },
  { id: 'fingir', name: 'Finge que dormes', lesson: 'a fingir que dorme', icon: '😴', bond: 60, pose: 'fingir', hold: 3.6 },
  { id: 'danca', name: 'Dança', lesson: 'a dançar', icon: '🎵', bond: 75, pose: 'dancar', hold: 4 },
];

/** O truque para que cada espécie tem mais jeito: aprende-o em metade das lições. */
export const TALENT = {
  gatinho: 'pirueta', coelho: 'danca', pato: 'venia', ourico: 'rebola',
  cachorro: 'patinha', ovelha: 'deita', lontra: 'rebola', coruja: 'fingir', raposa: 'venia', tartaruga: 'deita',
};

const LESSON = 25;
/** O primeiro truque de todos aprende-se logo, para se ver do que são capazes. */
const FIRST = 'senta';

export const findTrick = (id) => TRICKS.find((t) => t.id === id) ?? null;

export const progress = (state, id) => state.tricks?.[id] ?? 0;

export const knows = (state, id) => progress(state, id) >= 100;

/** Pode ensinar-se? Os truques aprendem-se pela ordem que se quiser, conforme a ligação. */
export const ready = (state, trick) => state.bond >= trick.bond;

/** O próximo truque por aprender; o que já vai a meio tem prioridade. */
export function nextLesson(state) {
  const open = TRICKS.filter((t) => !knows(state, t.id) && ready(state, t));
  return open.find((t) => progress(state, t.id) > 0) ?? open[0] ?? null;
}

/** Uma lição. Devolve se acertou desta vez e se acabou de aprender. */
export function practise(state, id, random = Math.random) {
  if (knows(state, id)) return { ok: true, learned: false };
  const now = Math.min(100, progress(state, id) + LESSON * (TALENT[state.species] === id || id === FIRST ? 2 : 1));
  (state.tricks ??= {})[id] = now;
  // Quanto mais treina, mais vezes acerta; na última lição acerta sempre.
  return { ok: now >= 100 || random() < now / 130, learned: now >= 100 };
}
