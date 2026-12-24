/** A planta do que se constrói, numa grelha de 1 m. Só contas: não desenha nada. */
export const WALL = 2.5; // altura das paredes
export const THICK = 0.14;
export const SLOPE = 0.62; // subida do telhado por metro
export const EAVE = 0.3;
export const DOORWAY = 0.84; // largura do vão
const MAX_RISE = 8; // em meios metros
export const STEP = 0.14; // altura do chão de casa acima da relva
const MAX_STEP = 1.3; // desnível que os alicerces ainda tapam
const LIMIT = 2500; // quadrados e arestas que se aceitam de uma gravação

/** O que se põe nas arestas. `high` vai até ao teto, `gap` deixa passar e `out` não é de dentro de casa. */
export const EDGES = {
  parede: { name: 'Parede', icon: '🧱', high: true },
  porta: { name: 'Porta', icon: '🚪', high: true, gap: true },
  arco: { name: 'Passagem', icon: '🔲', high: true, gap: true },
  janela: { name: 'Janela', icon: '🪟', high: true },
  janelao: { name: 'Janelão', icon: '🌇', high: true },
  meia: { name: 'Meia parede', icon: '📏' },
  vedacao: { name: 'Vedação', icon: '🪵', out: true, color: '#c98a4b' },
  muro: { name: 'Muro', icon: '🪨', out: true, color: '#b9aea6' },
  sebe: { name: 'Sebe', icon: '🌳', out: true, color: '#4f9a52' },
  portao: { name: 'Portão', icon: '🚧', gap: true, out: true, color: '#c98a4b' },
};
/** Acabamentos: um padrão, que depois leva qualquer cor. */
export const WALLS = { liso: 'Liso', tabuas: 'Tábuas', tijolo: 'Tijolo', azulejo: 'Azulejo', riscas: 'Riscas', flores: 'Flores' };
export const FLOORS = { soalho: 'Soalho', mosaico: 'Mosaico', xadrez: 'Xadrez', pedra: 'Pedra', alcatifa: 'Alcatifa' };

export const cell = (x, z) => `${x},${z}`;
/** `h` corre para +x e `v` para +z, a partir do canto (x, z). */
export const edge = (x, z, dir) => `${x},${z},${dir}`;
export const parse = (key) => {
  const [x, z, dir] = key.split(',');
  return { x: Number(x), z: Number(z), dir };
};

const color = (v, def) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : def);
const paint = (v, patterns, def) => ({ p: Object.hasOwn(patterns, v?.p ?? '') ? v.p : Object.keys(patterns)[0], c: color(v?.c, def) });
const CELL = /^-?\d{1,4},-?\d{1,4}$/;
const EDGE = /^-?\d{1,4},-?\d{1,4},[hv]$/;
const each = (v, shape, fn) => Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).filter(([k]) => shape.test(k)).slice(0, LIMIT).map(([k, it]) => [k, fn(it)]).filter(([, it]) => it));

/** Planta guardada ou recebida pela rede: o que vier estragado sai. */
export function cleanPlan(v) {
  return {
    floors: each(v?.floors, CELL, (f) => ({ ...paint(f, FLOORS, '#c98a4b'), y: Number.isFinite(f?.y) ? Math.min(40, Math.max(-2, f.y)) : 0 })),
    walls: each(v?.walls, EDGE, (w) => (Object.hasOwn(EDGES, w?.k ?? '') ? { k: w.k, a: paint(w.a, WALLS, EDGES[w.k].color ?? '#fff4e2'), b: paint(w.b, WALLS, EDGES[w.k].color ?? '#fff4e2'), ...(w.k === 'porta' ? { c: color(w.c, '#c8553d') } : {}) } : null)),
    roofs: each(v?.roofs, CELL, (r) => ({ c: color(r?.c, '#d8654c') })),
    plots: each(v?.plots, CELL, () => ({})),
    hearths: each(v?.hearths, CELL, (h) => ({ yaw: [0, 1, 2, 3].includes(h?.yaw) ? h.yaw : 0 })),
  };
}

export const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** A altura a que fica um chão novo: a dos quadrados vizinhos, ou a do terreno. `null` se for íngreme demais. */
export function floorLevel(plan, x, z, groundAt) {
  const corners = [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]].map(([dx, dz]) => groundAt(x + dx, z + dz));
  const next = AROUND.map(([dx, dz]) => plan.floors[cell(x + dx, z + dz)]?.y).find((y) => y !== undefined);
  const y = next ?? Math.round((Math.max(...corners) + STEP) * 50) / 50;
  return Math.max(...corners) > y + 0.02 || Math.min(...corners) < y - MAX_STEP ? null : y;
}

/** Os dois quadrados de cada lado de uma aresta: o primeiro é o de norte ou oeste. */
export const sides = ({ x, z, dir }) => (dir === 'h' ? [cell(x, z - 1), cell(x, z)] : [cell(x - 1, z), cell(x, z)]);

/** As pontas de uma aresta. */
export const ends = ({ x, z, dir }) => [[x, z], dir === 'h' ? [x + 1, z] : [x, z + 1]];

/** Todos os quadrados de um retângulo dado por dois cantos opostos. */
export function rectangle(a, b) {
  const out = [];
  for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x); x++) for (let z = Math.min(a.z, b.z); z <= Math.max(a.z, b.z); z++) out.push(cell(x, z));
  return out;
}

/** As arestas à volta de um conjunto de quadrados. */
export function outline(cells) {
  const inside = new Set(cells);
  const out = [];
  for (const k of cells) {
    const { x, z } = parse(k);
    if (!inside.has(cell(x, z - 1))) out.push(edge(x, z, 'h'));
    if (!inside.has(cell(x, z + 1))) out.push(edge(x, z + 1, 'h'));
    if (!inside.has(cell(x - 1, z))) out.push(edge(x, z, 'v'));
    if (!inside.has(cell(x + 1, z))) out.push(edge(x + 1, z, 'v'));
  }
  return out;
}

/** As arestas em linha reta entre dois cantos da grelha, pelo lado mais comprido. */
export function line(a, b) {
  const out = [];
  if (Math.abs(b.x - a.x) >= Math.abs(b.z - a.z)) for (let x = Math.min(a.x, b.x); x < Math.max(a.x, b.x); x++) out.push(edge(x, a.z, 'h'));
  else for (let z = Math.min(a.z, b.z); z < Math.max(a.z, b.z); z++) out.push(edge(a.x, z, 'v'));
  return out;
}

/** Junta os quadrados que se tocam, sem passar por `blocked(aresta)`. Devolve `Map(quadrado → número da mancha)`. */
export function regions(cells, blocked = () => false) {
  const id = new Map();
  let n = 0;
  for (const start of Object.keys(cells)) {
    if (id.has(start)) continue;
    const todo = [start];
    id.set(start, n);
    while (todo.length) {
      const { x, z } = parse(todo.pop());
      for (const [dx, dz] of AROUND) {
        const k = cell(x + dx, z + dz);
        if (!cells[k] || id.has(k) || blocked(dx ? edge(Math.max(x, x + dx), z, 'v') : edge(x, Math.max(z, z + dz), 'h'))) continue;
        id.set(k, n);
        todo.push(k);
      }
    }
    n++;
  }
  return id;
}

/** Quanto sobe o telhado em cada canto da grelha, em metros de recuo: 0 na borda, como um telhado de quatro águas. */
export function roofHeights(roofs) {
  const has = (x, z) => !!roofs[cell(x, z)];
  const corners = new Set();
  for (const k of Object.keys(roofs)) {
    const { x, z } = parse(k);
    for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) corners.add(cell(x + dx, z + dz));
  }
  const rise = new Map();
  let front = [];
  for (const k of corners) {
    const { x, z } = parse(k);
    if (has(x, z) && has(x - 1, z) && has(x, z - 1) && has(x - 1, z - 1)) continue;
    rise.set(k, 0);
    front.push(k);
  }
  for (let d = 1; front.length; d++) {
    const next = [];
    for (const k of front) {
      const { x, z } = parse(k);
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
        const n = cell(x + dx, z + dz);
        if (!corners.has(n) || rise.has(n)) continue;
        rise.set(n, Math.min(d, MAX_RISE));
        next.push(n);
      }
    }
    front = next;
  }
  return rise;
}
