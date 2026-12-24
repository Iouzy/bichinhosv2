/** Tudo o que cabe na mochila. `price` é o que a banca paga; `buy` o que ela pede. */
export const ITEMS = {
  baga: { name: 'Bagas', icon: '🫐', price: 2 },
  madeira: { name: 'Madeira', icon: '🪵', price: 3 },
  flor: { name: 'Flores', icon: '🌼', price: 2 },
  concha: { name: 'Conchas', icon: '🐚', price: 4 },
  cogumelo: { name: 'Cogumelos', icon: '🍄', price: 4 },
  peixe: { name: 'Peixe', icon: '🐟', price: 6 },
  cenoura: { name: 'Cenouras', icon: '🥕', price: 5 },
  sopa: { name: 'Sopa de cenoura', icon: '🍲', price: 28, dish: true },
  tarte: { name: 'Tarte de maçã', icon: '🥧', price: 20, dish: true },
  pao: { name: 'Pão de cogumelo', icon: '🍞', price: 26, dish: true },
  pipocas: { name: 'Pipocas', icon: '🍿', price: 5, dish: true },
  compota: { name: 'Compota de bagas', icon: '🍯', price: 7, dish: true },
  espetada: { name: 'Espetada de peixe', icon: '🍢', price: 14, dish: true },
  pure: { name: 'Puré de cenoura', icon: '🥕', price: 16, dish: true },
  caldeirada: { name: 'Caldeirada', icon: '🥘', price: 24, dish: true },
  assada: { name: 'Maçã assada', icon: '🍎', price: 12, dish: true },
  lasanha: { name: 'Lasanha de cogumelos', icon: '🫕', price: 28, dish: true },
  bolo: { name: 'Bolo de três andares', icon: '🎂', price: 30, dish: true },
  empadao: { name: 'Empadão', icon: '🍛', price: 34, dish: true },
  banquete: { name: 'Banquete', icon: '🍱', price: 48, dish: true },
  manta: { name: 'Manta de lã', icon: '🧣', price: 34 },
  semente: { name: 'Sementes', icon: '🌱', buy: 2 },
  racao: { name: 'Ração', icon: '🥣', buy: 4 },
  maca: { name: 'Maçãs', icon: '🍎', price: 2, buy: 4 },
  milho: { name: 'Milho', icon: '🌽', price: 2, buy: 4 },
  biscoito: { name: 'Biscoitos', icon: '🍪', buy: 6 },
  cristal: { name: 'Cristal', icon: '💎', price: 16 },
  novelo: { name: 'Novelo de lã', icon: '🧶', buy: 15 },
};

export function createBag(state, events) {
  return {
    count: (kind) => state[kind] ?? 0,
    add(kind, n = 1) {
      if (!ITEMS[kind]) throw new Error(`Item desconhecido: ${kind}`);
      state[kind] = (state[kind] ?? 0) + n;
      events.emit('mochila', { kind, n });
    },
    take(kind, n = 1) {
      if ((state[kind] ?? 0) < n) return false;
      state[kind] -= n;
      if (!state[kind]) delete state[kind];
      events.emit('mochila', { kind, n: -n });
      return true;
    },
    entries: () => Object.entries(state).filter(([kind, n]) => ITEMS[kind] && n > 0),
  };
}
