import { Animal } from './Animal.js';
import { SPECIES } from './species/index.js';

export { SPECIES };
export { createAnimals } from './herd.js';
export { WARDROBE, wool } from './wardrobe.js';

/** Cria só o corpo de um bicho, sem vida própria (galeria, retratos). Ver Animal.js. */
export function createAnimal({ species = 'gatinho', ...options } = {}) {
  const def = SPECIES[species];
  if (!def) throw new Error(`Espécie desconhecida: ${species}`);
  return new Animal(def, options);
}
