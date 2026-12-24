/** O que se pode pintar na casa do jogador. Cada escolha guarda-se em `save.home`. */
export const HOME = {
  wall: { name: 'Paredes', colors: ['#f3d9b0', '#fff1d6', '#f7c4bd', '#f28fa5', '#c9b3e6', '#a9cfe8', '#8fc7c4', '#b9d8a4', '#ffd27a', '#8a94a6'] },
  pattern: { name: 'Papel de parede', options: { liso: 'Liso', riscas: 'Riscas', bolinhas: 'Bolinhas', rosas: 'Rosas antigas', lambrim: 'Madeira em baixo' } },
  second: { name: 'Cor do desenho', colors: ['#fff3dc', '#ffb627', '#f2545b', '#f28fa5', '#7b5ea7', '#3f8fd6', '#2f8f95', '#4b8f6b', '#a9774b', '#27476e'] },
  floor: { name: 'Chão', colors: ['#c08d5c', '#8a5a3a', '#e0bd8c', '#d9a7a0', '#9fb7b0', '#7d86a0', '#efe2cc', '#5d4a44'] },
  rug: { name: 'Tapete grande', colors: ['#c9405a', '#f0a04b', '#4b8f6b', '#2f8f95', '#3f8fd6', '#7b5ea7', '#f28fa5', '#24262e'] },
  bed: { name: 'Colcha', colors: ['#e8685f', '#ffb627', '#7db54a', '#2f8f95', '#3f8fd6', '#7b5ea7', '#f28fa5', '#fff4e2'] },
};

export const HOME_DEFAULT = { wall: '#f3d9b0', pattern: 'liso', second: '#fff3dc', floor: '#c08d5c', rug: '#c9405a', bed: '#e8685f' };

/** Completa e corrige o que estava gravado. */
export function normalizeHome(raw) {
  const out = {};
  for (const [k, def] of Object.entries(HOME)) {
    const ok = def.options ? Object.hasOwn(def.options, raw?.[k] ?? '') : /^#[0-9a-f]{6}$/i.test(raw?.[k] ?? '');
    out[k] = ok ? raw[k] : HOME_DEFAULT[k];
  }
  return out;
}
