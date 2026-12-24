// Feitios: o que cada bicho tem de só seu. Regras puras, sem nada de 3D.

/**
 * drain: que necessidades descem mais (ou menos) depressa; social: vontade de brincar com os outros;
 * wander: vontade de passear; near: distância a que gosta de andar de ti; gifts: com que frequência traz prendas;
 * likes: o cuidado que mais lhe agrada; habits: o que faz quando não tem nada para fazer.
 */
export const NATURES = {
  brincalhao: { name: 'Adora brincar', icon: '🎾', drain: { diversao: 1.3 }, social: 0.65, likes: 'brincar', habits: ['brincar', 'saltar', 'rebolar'] },
  dorminhoco: { name: 'Adora dormir', icon: '😴', drain: { sono: 1.4 }, social: 0.2, wander: 0.25, likes: 'comer', habits: ['deitar', 'deitar', 'espreguicar'] },
  curioso: { name: 'Quer saber tudo', icon: '🔎', wander: 0.65, near: 1.15, gifts: 2, likes: 'truque', habits: ['cheirar', 'cheirar', 'cheirar'] },
  meigo: { name: 'Adora mimos', icon: '💞', drain: { carinho: 1.25 }, near: 0.72, likes: 'festas', habits: ['festas', 'pedir'] },
  guloso: { name: 'Adora comer', icon: '🍰', drain: { fome: 1.35 }, likes: 'comer', habits: ['cheirar', 'pedir'] },
  calmo: { name: 'Gosta de sossego', icon: '🍃', drain: { fome: 0.8, sono: 0.8, carinho: 0.8, diversao: 0.8 }, social: 0.2, near: 1.2, likes: 'festas', habits: ['sentar', 'deitar', 'lavar'] },
  vaidoso: { name: 'Adora vestir-se', icon: '✨', social: 0.45, likes: 'vestir', habits: ['lavar', 'lavar', 'espreguicar'] },
  artista: { name: 'Adora dar espetáculo', icon: '🎪', drain: { diversao: 1.15 }, social: 0.5, likes: 'truque', habits: ['pirueta', 'saltar', 'venia'] },
};

/** Ligação a partir da qual já se conhece o feitio do bicho. */
export const KNOWN_AT = 30;

export const natureOf = (state) => NATURES[state.nature] ?? NATURES.calmo;

export const pickNature = (random = Math.random) => {
  const ids = Object.keys(NATURES);
  return ids[Math.min(ids.length - 1, Math.floor(random() * ids.length))];
};

const FINDS = ['flor', 'flor', 'concha', 'concha', 'madeira', 'baga', 'cogumelo'];

/** O que o bicho encontra para te oferecer; de longe a longe é um novelo. */
export const findGift = (random = Math.random) => (random() < 0.06 ? 'novelo' : FINDS[Math.floor(random() * FINDS.length)]);

/** Segundos até à próxima prenda. */
export const giftWait = (state, random = Math.random) => (240 + random() * 240) / (natureOf(state).gifts ?? 1);
