/**
 * O melhor desbloqueia-se a usar o antigo: em cada objeto fazem-se `times`
 * usos, de pelo menos `kinds` tipos diferentes, e fica disponível o seguinte.
 * São estes os únicos números: mudam-se aqui e em mais lado nenhum.
 */
export const LADDERS = {
  fogao: { name: 'Fogão', steps: ['fogareiro', 'fogaoForno', 'fogaoGrande'], what: ['receita', 'receitas'], need: [{ times: 6, kinds: 4 }, { times: 15, kinds: 8 }] },
  frigorifico: { name: 'Frigorífico', steps: ['geleira', 'frigorifico', 'frigorificoGrande'], what: ['alimento guardado', 'alimentos guardados'], need: [{ times: 8, kinds: 4 }, { times: 20, kinds: 7 }] },
  microondas: { name: 'Micro-ondas', steps: ['microondas', 'microondasDigital', 'microondasGrill'], what: ['prato aquecido', 'pratos aquecidos'], need: [{ times: 4, kinds: 3 }, { times: 10, kinds: 6 }] },
  lavaloica: { name: 'Lava-loiça', steps: ['alguidar', 'lavaloica', 'lavaloicaDuplo'], what: ['peça lavada', 'peças lavadas'], need: [{ times: 6, kinds: 3 }, { times: 15, kinds: 5 }] },
  banho: { name: 'Banho', steps: ['selha', 'banheira', 'banheiraGrande'], what: ['banho', 'banhos'], need: [{ times: 4, kinds: 2 }, { times: 10, kinds: 4 }] },
  cama: { name: 'Cama', steps: ['colchao', 'cama', 'camaDossel'], what: ['soninho', 'soninhos'], need: [{ times: 3, kinds: 2 }, { times: 8, kinds: 4 }] },
  sofa: { name: 'Sofá', steps: ['pufe', 'sofa', 'sofaCanto'], what: ['descanso', 'descansos'], need: [{ times: 4, kinds: 2 }, { times: 10, kinds: 4 }] },
  televisao: { name: 'Televisão', steps: ['televisaoPequena', 'televisao', 'televisaoGrande'], what: ['programa visto', 'programas vistos'], need: [{ times: 4, kinds: 3 }, { times: 10, kinds: 5 }] },
  mesa: { name: 'Mesa', steps: ['caixote', 'mesa', 'mesaJantar'], what: ['refeição', 'refeições'], need: [{ times: 4, kinds: 3 }, { times: 12, kinds: 6 }] },
};

const WHERE = new Map(Object.entries(LADDERS).flatMap(([id, l]) => l.steps.map((type, i) => [type, { id, i, ...l }])));

/** Em que escada está este móvel: `{ id, i, steps, need, … }`, ou `undefined`. */
export const ladderOf = (type) => WHERE.get(type);

/** Quanto já se fez neste móvel para ter o seguinte. */
export function progress(save, type) {
  const at = ladderOf(type);
  const need = at?.need[at.i];
  if (!need) return null;
  const used = Object.values(save.uses?.[type] ?? {});
  const times = used.reduce((a, b) => a + b, 0);
  const done = times >= need.times && used.length >= need.kinds;
  return { times, kinds: used.length, need, done, next: at.steps[at.i + 1], what: at.what };
}

/** O que falta para poder ter este móvel: `null` se já se pode, ou `{ from, …progress }`. */
export function missing(save, type) {
  const at = ladderOf(type);
  if (!at || at.i === 0) return null;
  const from = at.steps[at.i - 1];
  const p = progress(save, from);
  // Quem já tem a peça, ou uma melhor, não volta atrás.
  if (p.done || at.steps.slice(at.i).some((t) => save.gifts?.[t] || save.decor?.some((d) => d.type === t))) return null;
  return { from, ...p };
}

/** Conta um uso. Devolve o tipo do móvel que acabou de se desbloquear, se for o caso. */
export function use(save, type, kind) {
  const before = progress(save, type)?.done;
  const uses = ((save.uses ??= {})[type] ??= {});
  uses[kind] = (uses[kind] ?? 0) + 1;
  const now = progress(save, type);
  return now?.done && !before ? now.next : null;
}
