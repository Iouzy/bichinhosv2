/**
 * Os peixes da ilha. `where` é onde vivem, `hours` quando mordem (a janela pode
 * passar da meia-noite), `odds` quão comuns são e `worth` quantos peixes valem.
 */
export const FISH = {
  prateado: { name: 'Prateado-comum', where: ['mar', 'lago'], hours: [0, 24], odds: 10, size: [9, 20], worth: 1 },
  riscado: { name: 'Riscadinho', where: ['mar'], hours: [6, 19], odds: 7, size: [12, 26], worth: 1 },
  dorminhoco: { name: 'Dorminhoco', where: ['lago'], hours: [6, 19], odds: 7, size: [15, 32], worth: 1 },
  bolacha: { name: 'Peixe-bolacha', where: ['mar'], hours: [10, 17], odds: 4, size: [20, 38], worth: 2 },
  nenufar: { name: 'Salta-nenúfares', where: ['lago'], hours: [5, 10], odds: 4, size: [14, 24], worth: 2 },
  lanterna: { name: 'Lanterninha', where: ['mar', 'lago'], hours: [19, 5], odds: 5, size: [8, 16], worth: 2 },
  novelo: { name: 'Peixe-novelo', where: ['mar'], hours: [17, 21], odds: 1.5, size: [30, 55], worth: 4 },
  avo: { name: 'Avó do lago', where: ['lago'], hours: [20, 6], odds: 1, size: [60, 95], worth: 5 },
};

export function bites(fish, where, hour) {
  const [from, to] = fish.hours;
  return fish.where.includes(where) && (from < to ? hour >= from && hour < to : hour >= from || hour < to);
}

/** Escolhe o peixe que morde. `random` devolve um número de 0 a 1. */
export function pickFish(where, hour, random = Math.random) {
  const options = Object.entries(FISH).filter(([, f]) => bites(f, where, hour));
  let roll = random() * options.reduce((sum, [, f]) => sum + f.odds, 0);
  const [id, fish] = options.find(([, f]) => (roll -= f.odds) < 0) ?? options[0];
  const [min, max] = fish.size;
  return { id, cm: Math.round(min + (max - min) * random() ** 1.6) };
}

/** Aponta o peixe no diário. Diz se é uma espécie nova e se é um recorde. */
export function recordFish(log, { id, cm }) {
  const before = log[id];
  log[id] = { n: (before?.n ?? 0) + 1, best: Math.max(before?.best ?? 0, cm) };
  return { fresh: !before, record: !!before && cm > before.best };
}
