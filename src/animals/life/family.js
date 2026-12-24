// Ninhadas: dois grandes amigos adultos da mesma espécie podem ter uma cria que sai aos dois.
// Regras puras, sem nada de 3D.
import { FRIENDS_AT, newAnimal, stage } from './needs.js';

/** Ligação que os dois pais têm de ter contigo. */
export const FAMILY_BOND = 45;
const PER_PAIR = 2;
const REST_DAYS = 3;
const MAX_HOME = 18; // para a ilha continuar leve

const hex = (c) => /^#[0-9a-f]{6}$/i.test(c);

/** Mistura duas cores e aviva o resultado, para não ficar baço quando são muito diferentes. */
function blend(a, b, t) {
  const part = (c, i) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
  const mix = [0, 1, 2].map((i) => part(a, i) + (part(b, i) - part(a, i)) * t);
  const grey = (mix[0] + mix[1] + mix[2]) / 3;
  return `#${mix.map((v) => Math.round(Math.min(255, Math.max(0, grey + (v - grey) * 1.35))).toString(16).padStart(2, '0')).join('')}`;
}

/** O desenho do pelo vem de um dos pais, as cores ficam a meio caminho e os olhos são de um ou de outro. */
export function mixLooks(a, b, random = Math.random) {
  const [main, other] = random() < 0.5 ? [a, b] : [b, a];
  const t = 0.25 + random() * 0.35;
  const look = { ...main, name: 'Só seu' };
  for (const key of Object.keys(main)) {
    if (key === 'eyes' || !hex(main[key]) || !hex(other[key])) continue;
    look[key] = blend(main[key], other[key], t);
  }
  const plain = (eyes, i) => (Array.isArray(eyes[0]) ? eyes[i] : eyes);
  // De vez em quando sai com um olho de cada um.
  look.eyes = random() < 0.12 ? [plain(a.eyes, 0), plain(b.eyes, 1)] : random() < 0.5 ? a.eyes : b.eyes;
  return look;
}

/** O par que está pronto para ter uma cria neste dia, ou null. */
export function readyPair(list, litters, day) {
  const home = list.filter((a) => a.adopted);
  if (home.length >= MAX_HOME) return null;
  const grown = home.filter((a) => stage(a) === 'adulto' && a.bond >= FAMILY_BOND);
  for (const a of grown) for (const b of grown) {
    if (a.id >= b.id || a.species !== b.species || (a.friends?.[b.id] ?? 0) < FRIENDS_AT) continue;
    if (a.parents?.includes(b.id) || b.parents?.includes(a.id) || (a.parents && b.parents && a.parents.some((p) => b.parents.includes(p)))) continue;
    const before = litters.filter((l) => l.parents.includes(a.id) || l.parents.includes(b.id));
    if (before.length >= PER_PAIR || before.some((l) => day - l.day < REST_DAYS)) continue;
    return [a, b];
  }
  return null;
}

/** Cria o estado de uma cria já da família, com o feitio de um dos pais. */
export function birth(a, b, id, looksOf, random = Math.random) {
  const child = newAnimal(a.species, id, mixLooks(looksOf(a), looksOf(b), random), random);
  child.nature = random() < 0.5 ? a.nature : b.nature;
  Object.assign(child, { adopted: true, trust: 100, bond: 10, growth: 0, parents: [a.id, b.id], friends: { [a.id]: 70, [b.id]: 70 } });
  for (const p of [a, b]) (p.friends ??= {})[id] = 70;
  return child;
}
