// A história de cada bicho contigo: memórias, pedidos, níveis de ligação e o que fez enquanto estiveste fora.
// Regras puras, sem nada de 3D. Aqui nunca há castigos: só coisas boas para contar.
import { ITEMS } from '../../items/items.js';
import { findGift } from './nature.js';
import { TRICKS, findTrick, knows } from './tricks.js';

const pick = (list, random) => list[Math.min(list.length - 1, Math.floor(random() * list.length))];

// ---- memórias --------------------------------------------------------------

/** Cada memória guarda-se uma só vez por bicho; `with` é o nome ou o id de quem ou do que fez parte dela. */
const MEMORIES = {
  adotado: { icon: '🐾', text: () => 'Começou a viver contigo.' },
  truque: { icon: '🎓', text: (id) => `Aprendeu ${findTrick(id)?.lesson ?? 'um truque'}, o primeiro truque.` },
  artista: { icon: '🎪', text: () => 'Já sabe todos os truques.' },
  amigo: { icon: '💕', text: (name) => `Ganhou uma grande amizade com ${name}.` },
  prenda: { icon: '🎁', text: (kind) => `Trouxe-te a primeira prenda: ${ITEMS[kind]?.name.toLowerCase() ?? 'uma surpresa'}.` },
  vestido: { icon: '👒', text: () => 'Vestiu-se a rigor pela primeira vez.' },
  adulto: { icon: '🌟', text: () => 'Acabou de crescer.' },
  neve: { icon: '❄️', text: () => 'Viu a neve cair, ao teu lado.' },
  mar: { icon: '🌊', text: () => 'Foi ver o mar contigo.' },
  pedido: { icon: '💌', text: () => 'Pediu-te uma coisa e tu ouviste.' },
  regresso: { icon: '🏡', text: () => 'Fez uma festa quando voltaste.' },
  nasceu: { icon: '🐣', text: (names) => `Nasceu na ilha, da família de ${names}.` },
  cria: { icon: '🍼', text: (name) => `Teve uma cria: ${name}.` },
  escondidas: { icon: '🙈', text: () => 'Jogou às escondidas contigo.' },
  roda: { icon: '💃', text: () => 'Dançou em roda contigo e com os amigos.' },
  porsol: { icon: '🌇', text: () => 'Viu o pôr do sol contigo.' },
  inseparaveis: { icon: '🏅', text: () => 'Ficaram inseparáveis.' },
};

export const MEMORY_KINDS = Object.keys(MEMORIES);

/** Guarda uma memória nova. Devolve false se já a tinha. */
export function remember(state, kind, day, what = null) {
  if (!MEMORIES[kind]) return false;
  state.memories ??= [];
  if (state.memories.some((m) => m.kind === kind && (!['amigo', 'cria'].includes(kind) || m.with === what))) return false;
  state.memories.push({ kind, day, ...(what ? { with: what } : {}) });
  return true;
}

export const memoriesOf = (state) => (state.memories ?? []).filter((m) => MEMORIES[m.kind])
  .map((m) => ({ id: m.with ? `${m.kind}:${m.with}` : m.kind, day: m.day, icon: MEMORIES[m.kind].icon, text: MEMORIES[m.kind].text(m.with) }));

// ---- níveis de ligação -------------------------------------------------------

export const LEVELS = [
  { at: 0, name: 'A conhecer-se' },
  { at: 20, name: 'Amigos', gain: 'De vez em quando traz-te uma prenda.', icon: '🎁' },
  { at: 45, name: 'Bons amigos', gain: 'Já se deixa abraçar e senta-se ao teu lado quando paras.', icon: '🤗' },
  { at: 70, name: 'Grandes amigos', gain: 'De manhã acorda-te com uma prenda.', icon: '🌅' },
  { at: 95, name: 'Inseparáveis', gain: 'Já pode usar a medalha do coração.', icon: '🏅' },
];

export function levelOf(state) {
  let i = 0;
  while (LEVELS[i + 1] && state.bond >= LEVELS[i + 1].at) i++;
  return i;
}

/** Guarda o nível mais alto a que chegaram e devolve-o quando é novo. */
export function levelUp(state) {
  const now = levelOf(state);
  if (now <= (state.level ?? 0)) return null;
  state.level = now;
  return { index: now, ...LEVELS[now] };
}

// ---- pedidos ---------------------------------------------------------------

/** `event` cumpre o pedido quando acontece a este bicho; `place` quando lá chegam juntos. */
const REQUESTS = [
  { id: 'novelo', icon: '🧶', text: () => 'Quer correr atrás de um novelo', event: 'animal:brincou' },
  { id: 'miminho', icon: '😋', text: (what) => `Apetece-lhe ${ITEMS[what].name.toLowerCase()}`, event: 'animal:comeu', needs: (s, ctx) => pick(ctx.treats, ctx.random) },
  { id: 'truque', icon: '🎪', text: () => 'Quer mostrar-te um truque', event: 'animal:truque', needs: (s) => TRICKS.some((t) => knows(s, t.id)) },
  { id: 'aula', icon: '🎓', text: () => 'Quer aprender um truque', event: 'animal:aula', needs: (s) => TRICKS.some((t) => !knows(s, t.id) && s.bond >= t.bond) },
  { id: 'escondidas', icon: '🙈', text: () => 'Quer jogar às escondidas', event: 'animal:jogo' },
  { id: 'vestir', icon: '👒', text: () => 'Quer experimentar uma roupa', event: 'animal:vestiu' },
  { id: 'mar', icon: '🌊', text: () => 'Quer ver o mar', place: 'praia' },
  { id: 'lagoa', icon: '🪷', text: () => 'Quer passear até à lagoa', place: 'lagoa' },
  { id: 'baloico', icon: '🌸', text: () => 'Quer ir ver o baloiço das cerejeiras', place: 'baloico' },
];

/** Um pedido novo, do bicho que há mais tempo não pede nada. `treats` são as comidas de que gosta. */
export function newRequest(list, day, { treatsOf, places, random = Math.random }) {
  const pets = list.filter((a) => a.adopted && a.follow && a.bond >= 5);
  if (!pets.length) return null;
  const longest = Math.min(...pets.map((a) => a.asked ?? 0));
  const state = pick(pets.filter((a) => (a.asked ?? 0) === longest), random);
  const ctx = { treats: treatsOf(state), random };
  const options = [];
  for (const r of REQUESTS) {
    if (r.place && !places[r.place]) continue;
    if (r.id === state.lastRequest) continue;
    const what = r.needs ? r.needs(state, ctx) : true;
    if (what) options.push({ id: r.id, what: typeof what === 'string' ? what : null });
  }
  const chosen = pick(options, random);
  state.asked = day;
  state.lastRequest = chosen.id;
  return { animal: state.id, day, done: false, ...chosen };
}

export function describeRequest(request) {
  const r = REQUESTS.find((q) => q.id === request?.id);
  return r ? { id: r.id, icon: r.icon, text: r.text(request.what), place: r.place ?? null, done: !!request.done } : null;
}

/** O que acabou de acontecer cumpre o pedido? */
export function fulfils(request, event, { animal, kind = null }) {
  const r = REQUESTS.find((q) => q.id === request?.id);
  if (!r || request.done || r.event !== event || animal !== request.animal) return false;
  return !request.what || request.what === kind;
}

// ---- enquanto estiveste fora ---------------------------------------------------

const DID = {
  brincalhao: ['🎾', 'inventou um jogo novo com uma pinha'],
  dorminhoco: ['😴', 'dormiu uma sesta ao sol e sonhou contigo'],
  curioso: ['🔎', 'descobriu um caminho novo por entre a erva'],
  meigo: ['💞', 'guardou-te um lugar mesmo ao lado'],
  guloso: ['🍰', 'provou bagas de todos os arbustos'],
  calmo: ['🍃', 'ficou a ver as nuvens passar'],
  vaidoso: ['✨', 'escovou-se para estar bem quando chegasses'],
  artista: ['🎪', 'ensaiou uma surpresa para te mostrar'],
};

/** Notícias de quem ficou na ilha: [{ animal, icon, text, gift }], com `animal` a ser o id e `gift` um achado ou null. */
export function newsWhileAway(list, hours, { name, random = Math.random }) {
  const pets = list.filter((a) => a.adopted);
  if (hours < 1 || !pets.length) return [];
  const news = [], used = new Set();
  const best = pets.flatMap((a) => pets.filter((b) => a.id < b.id && (a.friends?.[b.id] ?? 0) >= 60).map((b) => [a, b]))[0];
  if (best) news.push({ animal: best[0].id, icon: '💕', text: `${name(best[0])} e ${name(best[1])} dormiram bem encostados.` });
  for (const a of [...pets].sort(() => random() - 0.5)) {
    if (news.length >= 3 || used.has(a.nature)) continue;
    used.add(a.nature);
    const [icon, did] = DID[a.nature] ?? DID.calmo;
    news.push({ animal: a.id, icon, text: `${name(a)} ${did}.` });
  }
  // Ao fim de seis horas já não há mais nada para achar: voltar todos os dias chega.
  const count = Math.min(4, 1 + Math.floor(Math.min(hours, 6) / 3) + (pets.some((a) => a.bond >= 45) ? 1 : 0));
  while (news.length < count) {
    const a = pick(pets, random);
    news.push({ animal: a.id, icon: '🎁', text: `${name(a)} guardou uma coisa para ti.` });
  }
  return news.map((line, i) => ({ ...line, gift: i < count ? findGift(random) : null }));
}
