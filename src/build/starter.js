import { cell, cleanPlan, edge, line, outline, rectangle } from './plan.js';

/**
 * A casa com que toda a gente começa: 8 × 6 m, com sala e cozinha juntas, quarto
 * e casa de banho. É feita das mesmas peças, por isso muda-se ou deita-se abaixo.
 * `at` é o canto de noroeste e `y` a altura do chão.
 */
export function starterHouse(at, y) {
  const floors = {};
  const walls = {};
  const roofs = {};
  const box = (x0, z0, x1, z1) => rectangle({ x: at.x + x0, z: at.z + z0 }, { x: at.x + x1 - 1, z: at.z + z1 - 1 });
  const all = box(0, 0, 8, 6);
  for (const k of all) {
    floors[k] = { p: 'soalho', c: '#c98a4b', y };
    roofs[k] = { c: '#d8654c' };
  }
  for (const k of box(5, 4, 8, 6)) floors[k] = { p: 'mosaico', c: '#dfeeee', y };

  const outside = { p: 'tabuas', c: '#fbeed6' };
  const inside = { p: 'liso', c: '#fff6e6' };
  const bath = { p: 'azulejo', c: '#bfe3df' };
  for (const k of outline(all)) {
    const [x, z, dir] = k.split(',');
    // O primeiro lado é o de norte ou oeste: lá fora, nas paredes de norte e oeste.
    const first = dir === 'h' ? Number(z) === at.z : Number(x) === at.x;
    walls[k] = { k: 'parede', a: first ? outside : inside, b: first ? inside : outside };
  }
  const p = (x, z) => ({ x: at.x + x, z: at.z + z });
  for (const k of [...line(p(5, 0), p(5, 6)), ...line(p(5, 4), p(8, 4))]) walls[k] = { k: 'parede', a: inside, b: inside };
  const at2 = (x, z, dir) => edge(at.x + x, at.z + z, dir);
  // Azulejo só do lado da casa de banho.
  for (const x of [5, 6, 7]) {
    walls[at2(x, 4, 'h')].b = bath;
    walls[at2(x, 6, 'h')].a = bath;
  }
  for (const z of [4, 5]) {
    walls[at2(5, z, 'v')].b = bath;
    walls[at2(8, z, 'v')].a = bath;
  }
  const put = (kind, x, z, dir, extra) => Object.assign(walls[at2(x, z, dir)], { k: kind, ...extra });
  put('porta', 2, 6, 'h', { c: '#2f8f95' });
  put('porta', 5, 2, 'v', { c: '#fff4e2' });
  put('porta', 5, 4, 'v', { c: '#fff4e2' });
  for (const [x, z, dir] of [[0, 6, 'h'], [4, 6, 'h'], [1, 0, 'h'], [6, 0, 'h'], [0, 1, 'v'], [8, 2, 'v'], [7, 6, 'h']]) put('janela', x, z, dir);
  return cleanPlan({ floors, walls, roofs, hearths: { [cell(at.x, at.z + 3)]: { yaw: 1 } } });
}
