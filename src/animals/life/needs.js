// Regras da vida dos bichos, sem nada de 3D: necessidades, amizade, confiança e crescer.

import { natureOf, pickNature } from './nature.js';

export const NEEDS = {
  fome: { label: 'Barriga', icon: '🥣', perMinute: 1.9 },
  sono: { label: 'Energia', icon: '💤', perMinute: 1.3 },
  carinho: { label: 'Mimo', icon: '💛', perMinute: 1.7 },
  diversao: { label: 'Brincadeira', icon: '🧶', perMinute: 1.9 },
};

const FLOOR = 8; // nunca chega a zero
const AWAY_FLOOR = 40; // estar fora nunca é castigo
const AWAY_HOURS = 8;
const GROW_MINUTES = 40;
/** Para quem não tem pressa, a paciência chega quase até ao fim. */
export const PATIENCE_TRUST = 80;
export const PRESENCE_TRUST = 35; // até onde vai a confiança só por estar perto com calma

const clamp = (v, a = 0, b = 100) => Math.min(b, Math.max(a, v));

export const newNeeds = () => ({ fome: 65, sono: 80, carinho: 60, diversao: 65 });

export function drain(state, seconds, { asleep = false } = {}) {
  const pace = natureOf(state).drain ?? {};
  for (const [id, def] of Object.entries(NEEDS)) {
    const v = state.needs[id];
    if (id === 'sono' && asleep) state.needs.sono = clamp(v + seconds * 1.6);
    else state.needs[id] = Math.max(Math.min(v, FLOOR), v - (def.perMinute * (pace[id] ?? 1) * (asleep ? 0.4 : 1) * seconds) / 60);
  }
}

/** Tempo com o jogo fechado: desce pouco, para nas 8 horas e nunca abaixo do meio-termo. */
export function drainAway(state, hours) {
  const h = Math.min(AWAY_HOURS, Math.max(0, hours));
  for (const id of ['fome', 'carinho', 'diversao']) {
    const v = state.needs[id];
    state.needs[id] = Math.min(v, Math.max(AWAY_FLOOR, v - h * 6));
  }
  state.needs.sono = clamp(state.needs.sono + h * 25);
}

/** Enche uma necessidade. A amizade sobe quando o bicho precisava mesmo; insistir quando já está cheio quase não conta. */
export function fill(state, id, amount) {
  const lacking = 1 - state.needs[id] / 100;
  state.needs[id] = clamp(state.needs[id] + amount);
  state.bond = clamp(state.bond + 0.1 + 4.4 * lacking);
}

export function lowest(state) {
  return Object.keys(NEEDS).reduce((a, b) => (state.needs[b] < state.needs[a] ? b : a));
}

export function mood(state) {
  const values = Object.values(state.needs);
  const low = Math.min(...values);
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  if (state.needs.sono < 22) return 'sonolento';
  if (low < 18) return 'triste';
  if (mean > 78) return 'feliz';
  return 'contente';
}

/** Cresce com o tempo passado contigo, mais depressa quando anda bem tratado. */
export function grow(state, seconds) {
  const before = stage(state);
  const cared = Math.min(...Object.values(state.needs)) > 35;
  state.growth = clamp(state.growth + (seconds / 60 / GROW_MINUTES) * (cared ? 1 : 0.4), 0, 1);
  return stage(state) !== before;
}

export function stage({ growth }) {
  return growth < 0.4 ? 'cria' : growth < 1 ? 'jovem' : 'adulto';
}

/** Medo ou desejo de cada espécie enquanto ganha confiança. */
export const WISHES = {
  coelho: 'Assusta-se com quem corre. Vai devagar.',
  pato: 'Tem saudades de companhia. Traz os teus bichos.',
  ourico: 'É envergonhado. Fica quietinho até ele espreitar.',
  cachorro: 'Perdeu a vontade de brincar. Atira-lhe um novelo.',
  ovelha: 'Perdeu o rebanho e quer mimo. Faz-lhe festas.',
  lontra: 'Procura a pedrinha preferida. Uma concha alegra-a.',
  coruja: 'De dia tem sono. Visita-a ao fim da tarde.',
  raposa: 'É matreira. Vira-lhe as costas e ela vem ver o que andas a fazer.',
  tartaruga: 'Não tem pressa nenhuma. Fica um bocadinho ao pé dela.',
};

/** Soma confiança até um limite (estar perto não chega; é preciso comida e mimo). */
export function trust(state, amount, cap = 100) {
  const before = state.trust;
  if (amount > 0) state.trust = Math.max(before, Math.min(cap, before + amount));
  else state.trust = clamp(before + amount);
  return state.trust - before;
}

export const FRIENDS_AT = 60;

/** Dois bichos que brincam juntos vão ficando amigos. Devolve true quando passam a grandes amigos. */
export function befriend(a, b, amount = 12) {
  const before = a.friends?.[b.id] ?? 0, now = Math.min(100, before + amount);
  (a.friends ??= {})[b.id] = now;
  (b.friends ??= {})[a.id] = now;
  return before < FRIENDS_AT && now >= FRIENDS_AT;
}

/** O id do melhor amigo entre os que ainda cá estão, ou null se ainda não houver grandes amigos. */
export function bestFriend(state, list) {
  let best = null, score = FRIENDS_AT - 1;
  for (const { id } of list) if (id !== state.id && (state.friends?.[id] ?? 0) > score) { best = id; score = state.friends[id]; }
  return best;
}

/** Aceita gravações antigas ou estragadas e devolve sempre um estado válido. */
export function normalise(raw, species, random = Math.random) {
  const old = raw && !Array.isArray(raw.list) && typeof raw.name === 'string' ? raw : null;
  const list = (Array.isArray(raw?.list) ? raw.list : []).filter((a) => a && species[a.species]).map((a) => ({
    ...newAnimal(a.species, a.id, a.look, random), ...a, needs: { ...newNeeds(), ...a.needs },
  }));
  if (!list.some((a) => a.species === 'gatinho')) {
    const kitten = newAnimal('gatinho', 'gatinho-1', 'alperce', random);
    Object.assign(kitten, { trust: 100, growth: 0 });
    if (old) Object.assign(kitten, { name: old.name, adopted: !!old.adopted, bond: old.bond ?? 0, needs: { ...newNeeds(), ...pick(old.needs, ['fome', 'carinho']) } });
    list.unshift(kitten);
  }
  return { list, next: raw?.next ?? list.length + 1, arrivals: { ...raw?.arrivals }, litters: [...(raw?.litters ?? [])], request: raw?.request ?? null };
}

const pick = (o, keys) => Object.fromEntries(keys.filter((k) => Number.isFinite(o?.[k])).map((k) => [k, o[k]]));

export function newAnimal(species, id, look, random = Math.random) {
  return { id, species, look, name: null, adopted: false, wear: null, met: false, trust: 0, bond: 0, growth: 0.25 + random() * 0.4, follow: true, tricks: {}, friends: {}, memories: [], nature: pickNature(random), needs: newNeeds(), x: null, z: null };
}
