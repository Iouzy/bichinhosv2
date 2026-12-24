import { localDay } from '../quests/days.js';

const COINS = 25;
const CLOSE = 5; // metros a que se está mesmo com alguém

/** O que se faz a dois. `event` acontece a uma das pessoas; `place` pede as duas no mesmo sítio. */
export const TASKS = {
  festas: { icon: '💛', text: 'Façam festas a um bicho um do outro', event: 'visita:festas' },
  prenda: { icon: '🎁', text: 'Ofereçam uma prenda', event: 'visita:deu' },
  sentar: { icon: '🪑', text: 'Sentem-se lado a lado' },
  foto: { icon: '📷', text: 'Tirem uma fotografia juntos', event: 'foto', near: true },
  praia: { icon: '🌊', text: 'Vão juntos à praia', place: 'praia' },
  cascata: { icon: '💧', text: 'Encontrem-se na cascata', place: 'cascata' },
  farol: { icon: '🗼', text: 'Subam juntos ao farol', place: 'vizinho3' },
  baloico: { icon: '🌸', text: 'Vão juntos ao baloiço das cerejeiras', place: 'baloico' },
  cinema: { icon: '🎬', text: 'Encontrem-se no cinema', place: 'cinema' },
  cafe: { icon: '🥤', text: 'Vão juntos ao Café da Maré', place: 'cafe' },
  outono: { icon: '🍂', text: 'Passeiem no Bosque do Outono', place: 'outono' },
  moinho: { icon: '💜', text: 'Subam juntos ao moinho', place: 'moinho' },
};

/** «Dois fios»: só avança com duas pessoas na mesma ilha, um capítulo por dia real. */
export const EPISODES = [
  { title: 'A gaivota distraída', tasks: ['festas', 'prenda', 'praia'], pages: ['Havia uma gaivota que levava cartas de ilha em ilha. Era muito rápida e muito distraída.', 'Um dia trocou duas cartas. Quem esperava notícias da avó recebeu um convite para dançar. E foi.'] },
  { title: 'O convite trocado', tasks: ['cafe', 'sentar', 'prenda'], pages: ['No sítio marcado estava alguém com uma flor na lapela, à espera de outra pessoa.', '«Acho que isto não é para mim», disse quem chegava. «Também acho», respondeu quem esperava. E pediram dois batidos.'] },
  { title: 'Dois passos ao lado', tasks: ['cinema', 'sentar', 'festas'], pages: ['Nenhuma das duas pessoas sabia dançar. Uma ia para a esquerda, a outra também.', 'Pisaram-se onze vezes. Ao fim da noite já se pisavam ao mesmo tempo, o que é meio caminho para uma valsa.'] },
  { title: 'O mar pelo meio', tasks: ['farol', 'foto', 'praia'], pages: ['Viviam em ilhas diferentes. Todas as noites cada uma acendia uma luz à janela.', 'Quem passava de barco julgava que eram estrelas baixas. Eram só duas pessoas a dizer até amanhã.'] },
  { title: 'A linha do telefone', tasks: ['outono', 'prenda', 'festas'], pages: ['Ataram dois copos a um fio e esticaram-no por cima do mar.', 'Ouvia-se mal. Ouviam-se sobretudo peixes. Mas mesmo sem palavras dava para saber quem estava do outro lado: era quem não desligava.'] },
  { title: 'O casaco emprestado', tasks: ['moinho', 'sentar', 'foto'], pages: ['Uma vez choveu tanto que uma das pessoas teve de levar o casaco da outra.', 'Prometeu devolvê-lo no dia seguinte. Já lá vão muitos dias seguintes. O casaco conhece as duas casas de cor.'] },
  { title: 'A carta certa', tasks: ['cascata', 'prenda', 'festas'], pages: ['A gaivota descobriu o engano e apareceu muito envergonhada, com a carta certa no bico.', 'Leram-na juntas. Era da avó e dizia: «Espero que a gaivota se engane. Eu pedi-lhe com jeitinho.»'] },
  { title: 'Dois fios', tasks: ['baloico', 'foto', 'sentar'], pages: ['Um fio sozinho desenrola-se. Dois fios, torcidos um no outro, não há vento que os separe.', 'Por isso há duas ilhas e um mar pelo meio, e o mar nunca pareceu tão pequeno.', 'A gaivota continua distraída. Mas agora, às vezes, faz de propósito.'], gift: 'baloico' },
];

/**
 * Quem recebe a visita guarda a conta das tarefas e diz às outras pessoas como
 * vai; quem visita só avisa do que fez. `say` manda uma mensagem a toda a gente.
 */
export function createDuo(game, { puppets, say }) {
  const { save, visit, events } = game;
  const state = (save.duo ??= { told: 0, day: null });
  let now = null; // { episode, done }
  let sent = '';

  const friend = () => puppets.nearest(game.player.position, CLOSE);
  const open = () => puppets.people.size > 0 && now !== null;

  function begin() {
    if (visit || now || state.told >= EPISODES.length || state.day === localDay()) return;
    now = { episode: state.told, done: [] };
  }

  function mark(id) {
    if (!open() || !EPISODES[now.episode].tasks.includes(id) || now.done.includes(id)) return;
    if (visit) return say({ t: 'feito', i: id });
    now.done.push(id);
    events.emit('dia:no', { count: now.done.length });
    tell();
    if (now.done.length === EPISODES[now.episode].tasks.length) finish(now.episode);
  }

  function tell() {
    if (visit || !now) return;
    say({ t: 'par', e: now.episode, f: [...now.done] });
  }

  /** Cada pessoa guarda o capítulo, mesmo que na outra ilha vá mais adiantada. */
  function finish(i) {
    const episode = EPISODES[i];
    const fresh = i >= state.told;
    state.told = Math.max(state.told, i + 1);
    state.day = localDay();
    now = null;
    game.addCoins(COINS);
    game.bag.add('novelo', 1);
    if (episode.gift && fresh) save.gifts[episode.gift] = (save.gifts[episode.gift] ?? 0) + 1;
    events.emit('visita:no', {});
    pending = { title: episode.title, pages: [...episode.pages, episode.gift && fresh ? `+${COINS} 🪙, +1 🧶 e uma prenda para o jardim, guardada na oficina.` : `+${COINS} 🪙 e +1 🧶 para cada pessoa.`] };
  }
  let pending = null;

  for (const [id, { event, near }] of Object.entries(TASKS)) if (event) events.on(event, () => (!near || friend()) && mark(id));

  return {
    begin,
    tell,
    /** Mensagens de quem está na ilha, já com o remetente confirmado por visits.js. */
    hear: {
      feito: (m) => !visit && typeof m.i === 'string' && mark(m.i),
      par: (m) => {
        const episode = EPISODES[m.e];
        if (!visit || !episode || !Array.isArray(m.f)) return;
        const before = now?.done.length ?? 0;
        now = { episode: m.e, done: episode.tasks.filter((t) => m.f.includes(t)) };
        if (now.done.length > before) events.emit('dia:no', { count: now.done.length });
        if (now.done.length === episode.tasks.length) finish(m.e);
      },
    },
    /** Para o ecrã: `{ title, tasks: [{ icon, text, done }] }`, ou `null` se não há nada a fazer a dois. */
    now: () => (open() ? { title: EPISODES[now.episode].title, tasks: EPISODES[now.episode].tasks.map((id) => ({ ...TASKS[id], done: now.done.includes(id) })) } : null),
    /** Ainda falta esta tarefa? */
    wants: (id) => open() && EPISODES[now.episode].tasks.includes(id) && !now.done.includes(id),
    takePage() {
      const p = pending;
      pending = null;
      return p;
    },
    told: () => EPISODES.slice(0, state.told),
    total: EPISODES.length,
    update() {
      if (!puppets.people.size) return;
      begin();
      if (!now) return;
      const key = `${now.episode}${now.done}`;
      if (key !== sent) {
        sent = key;
        tell();
      }
      const p = friend();
      if (!p) return;
      if (game.player.seat && p.act) mark('sentar');
      for (const id of EPISODES[now.episode].tasks) {
        const at = game.world.places[TASKS[id].place];
        const { x, z } = game.player.position;
        if (at && Math.hypot(at.x - x, at.z - z) < at.r + 3) mark(id);
        if (!now) return;
      }
    },
  };
}
