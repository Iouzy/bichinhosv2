/** O que se faz no forno da Benedita e no tear do moinho. */
export const RECIPES = {
  forno: [
    { id: 'biscoito', n: 3, cost: { baga: 3 }, text: 'Todos os bichos gostam' },
    { id: 'racao', n: 3, cost: { peixe: 1 }, text: 'Para o gatinho e o cachorro' },
    { id: 'sopa', n: 1, cost: { cenoura: 3, cogumelo: 1 }, text: 'Vende-se muito bem' },
    { id: 'tarte', n: 1, cost: { maca: 2, baga: 2 }, text: 'A preferida da Benedita' },
    { id: 'pao', n: 1, cost: { milho: 2, cogumelo: 2 }, text: 'Pão de milho recheado' },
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
