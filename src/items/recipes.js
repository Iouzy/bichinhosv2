/** O que se faz no forno da Benedita e no tear do moinho. */
export const RECIPES = {
  forno: [
    { id: 'biscoito', n: 3, cost: { baga: 3 }, text: 'Todos os bichos gostam' },
    { id: 'racao', n: 3, cost: { peixe: 1 }, text: 'Para o gatinho e o cachorro' },
    { id: 'sopa', n: 1, cost: { cenoura: 3, cogumelo: 1 }, text: 'Vende-se muito bem' },
    { id: 'tarte', n: 1, cost: { maca: 2, baga: 2 }, text: 'A preferida da Benedita' },
    { id: 'pao', n: 1, cost: { milho: 2, cogumelo: 2 }, text: 'Pão de milho recheado' },
  ],
  /** No fogão de casa: `level` 1 faz-se nas bocas, 2 pede forno e 3 as duas coisas em grande. `pot` é o que fica por lavar. */
  casa: [
    { id: 'pipocas', level: 1, n: 2, pot: 'tacho', cost: { milho: 1 }, text: 'Saltam tanto como os bichos' },
    { id: 'compota', level: 1, n: 2, pot: 'panela', cost: { baga: 4 }, text: 'Para o pão e para os dedos' },
    { id: 'espetada', level: 1, n: 1, pot: 'grelha', cost: { peixe: 1, cogumelo: 1 }, text: 'Cheira a férias na praia' },
    { id: 'pure', level: 1, n: 1, pot: 'panela', cost: { cenoura: 2, milho: 1 }, text: 'Macio e cor de laranja' },
    { id: 'sopa', level: 1, n: 1, pot: 'panela', cost: { cenoura: 3, cogumelo: 1 }, text: 'A de sempre' },
    { id: 'caldeirada', level: 1, n: 1, pot: 'tacho', cost: { peixe: 2, cenoura: 1 }, text: 'Sem mexer, só abanar' },
    { id: 'biscoito', level: 2, n: 3, pot: 'tabuleiro', cost: { baga: 3 }, text: 'Todos os bichos gostam' },
    { id: 'assada', level: 2, n: 1, pot: 'tabuleiro', cost: { maca: 2, baga: 1 }, text: 'Com uma baga no lugar do caroço' },
    { id: 'tarte', level: 2, n: 1, pot: 'forma', cost: { maca: 2, baga: 2 }, text: 'Arrefece à janela' },
    { id: 'pao', level: 2, n: 1, pot: 'forma', cost: { milho: 2, cogumelo: 2 }, text: 'Pão de milho recheado' },
    { id: 'lasanha', level: 2, n: 1, pot: 'pirex', cost: { cogumelo: 3, cenoura: 1, milho: 1 }, text: 'Seis camadas, conta-as' },
    { id: 'bolo', level: 3, n: 1, pot: 'forma', cost: { maca: 2, baga: 3, milho: 2 }, text: 'Três andares e um laço de açúcar' },
    { id: 'empadao', level: 3, n: 1, pot: 'pirex', cost: { peixe: 2, cenoura: 2, milho: 1 }, text: 'Puré por cima, surpresa por baixo' },
    { id: 'banquete', level: 3, n: 1, pot: 'travessa', cost: { peixe: 2, cogumelo: 2, cenoura: 2, maca: 2 }, text: 'Chega para a ilha inteira' },
  ],
  tear: [
    { id: 'novelo', n: 1, cost: { flor: 4 }, text: 'Lã tingida com flores, para brincar e construir' },
    { id: 'manta', n: 1, cost: { novelo: 1, flor: 2 }, text: 'Quentinha. Na banca vale bom dinheiro' },
  ],
};

export const canMake = (bag, recipe) => Object.entries(recipe.cost).every(([k, n]) => bag.count(k) >= n);

export function make(bag, recipe) {
  if (!canMake(bag, recipe)) return false;
  for (const [k, n] of Object.entries(recipe.cost)) bag.take(k, n);
  bag.add(recipe.id, recipe.n);
  return true;
}
