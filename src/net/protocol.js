import { cleanPlan } from '../build/plan.js';
import { cleanGarden } from '../items/garden.js';
import { normalizeLook } from '../player/look.js';

/** Letras e números que não se confundem ao ditar o código. */
export const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 6;

export function newCode(random = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n) {
  return Array.from({ length: CODE_LENGTH }, () => ALPHABET[random(ALPHABET.length)]).join('');
}

/** O código como se escreve no servidor, ou `null` se não for um código. */
export function cleanCode(text) {
  const code = String(text ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return code.length === CODE_LENGTH && [...code].every((c) => ALPHABET.includes(c)) ? code : null;
}

// Tudo o que chega de outra pessoa passa por aqui antes de tocar no jogo.
const num = (v, min, max, def = 0) => (Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def);
const text = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
const FAR = 2000; // as salas ficam longe da ilha, mas não mais do que isto

export const cleanName = (v) => text(v, 16) || 'Visita';
export const cleanText = (v) => text(v, 120);

export function cleanSpot(v) {
  return { x: num(v?.x, -FAR, FAR), y: num(v?.y, -50, 200), z: num(v?.z, -FAR, FAR), yaw: num(v?.yaw, -100, 100), speed: num(v?.speed, 0, 12) };
}

export function cleanDecor(list, types) {
  return (Array.isArray(list) ? list : []).slice(0, 400).filter((d) => d && has(types, d.type) && Number.isFinite(d.x) && Number.isFinite(d.z)).map((d) => ({ type: d.type, x: num(d.x, -FAR, FAR), z: num(d.z, -FAR, FAR), yaw: num(d.yaw, -100, 100) }));
}

/** Uma pelagem: o nome de uma da espécie, ou as cores de uma cria. */
function cleanCoat(look, species) {
  if (typeof look === 'string') return has(species.looks, look) ? look : undefined;
  if (!look || typeof look !== 'object') return undefined;
  const base = Object.values(species.looks)[0];
  const out = { ...base };
  for (const [k, v] of Object.entries(look)) {
    if (!has(base, k) || typeof v !== typeof base[k]) continue;
    if (typeof v === 'string' ? /^#[0-9a-f]{6}$/i.test(v) || /^\w{1,20}$/.test(v) : Number.isFinite(v) || typeof v === 'boolean') out[k] = v;
  }
  return out;
}

export function cleanPets(list, SPECIES, max = 40) {
  return (Array.isArray(list) ? list : []).slice(0, max).filter((a) => a && has(SPECIES, a.species)).map((a) => ({
    id: text(a.id, 40), species: a.species, look: cleanCoat(a.look, SPECIES[a.species]), name: text(a.name, 16) || SPECIES[a.species].name, growth: num(a.growth, 0, 1, 1),
    wear: Object.entries(a.wear ?? {}).slice(0, 8).filter(([, p]) => p && typeof p.id === 'string' && /^#[0-9a-f]{6}$/i.test(p.color ?? '')).map(([slot, p]) => ({ slot, id: p.id.slice(0, 20), color: p.color })),
  }));
}

/** Uma pessoa: nome, aspeto e os bichos que traz ou que vivem com ela. */
export const cleanPerson = (v, SPECIES) => ({ name: cleanName(v?.name), look: normalizeLook(v?.look), pets: cleanPets(v?.pets, SPECIES) });

/** A ilha de outra pessoa, para montar um jogo à parte. */
export function cleanIsland(v, types) {
  return {
    decor: cleanDecor(v?.decor, types),
    build: cleanPlan(v?.build),
    garden: cleanGarden(v?.garden),
    clock: { day: Math.round(num(v?.clock?.day, 1, 1e6, 1)), hour: num(v?.clock?.hour, 0, 23.99, 9) },
    guesthouse: { ready: v?.guesthouse?.ready === true, day: 0 },
    party: (Array.isArray(v?.party) ? v.party : []).slice(0, 8).map((n) => text(n, 28)).filter(Boolean),
    homes: Object.fromEntries(Object.entries(v?.homes ?? {}).slice(0, 20).map(([k, n]) => [k.slice(0, 20), Math.round(num(n, 0, 3))])),
    chapter: Math.round(num(v?.chapter, 0, 99)),
    found: (Array.isArray(v?.found) ? v.found : []).filter((s) => typeof s === 'string').slice(0, 20).map((s) => s.slice(0, 20)),
  };
}
