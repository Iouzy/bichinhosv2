import * as THREE from 'three';
import { EDGES, STEP, cell, edge, floorLevel, line, outline, parse, rectangle, regions, sides } from './plan.js';

/** O que se pode ter na mão. `how` é como o dedo desenha. */
export const TOOLS = {
  divisao: { name: 'Divisão', icon: '🏠', how: 'area', text: 'Arrasta para fazer chão, paredes e telhado de uma vez' },
  chao: { name: 'Chão', icon: '🟫', how: 'area', text: 'Arrasta para pôr chão' },
  parede: { name: 'Paredes', icon: '🧱', how: 'linha', kinds: ['parede', 'porta', 'janela', 'janelao', 'arco', 'meia'], text: 'Arrasta para fazer uma parede. Toca numa parede para pôr porta ou janela' },
  telhado: { name: 'Telhado', icon: '⛺', how: 'area', text: 'Arrasta por cima do que queres tapar' },
  lareira: { name: 'Lareira', icon: '🔥', how: 'toque', text: 'Toca ao pé de uma parede. A chaminé sai pelo telhado' },
  mobilia: { name: 'Mobília', icon: '🛋️', how: 'mobilia', text: 'Escolhe uma peça e arrasta-a para o sítio' },
  horta: { name: 'Horta', icon: '🥕', how: 'area', text: 'Arrasta para lavrar a terra em quadrados. Depois semeia-se a pé' },
  quintal: { name: 'Quintal', icon: '🌳', how: 'linha', kinds: ['vedacao', 'portao', 'muro', 'sebe'], text: 'Arrasta para vedar. O portão põe-se com um toque' },
  pintar: { name: 'Pintar', icon: '🎨', how: 'toque', text: 'Toca numa parede ou no chão' },
  apagar: { name: 'Apagar', icon: '🧽', how: 'area', kinds: ['tudo', 'paredes', 'chao', 'telhado'], text: 'Toca numa coisa, ou arrasta para apagar tudo o que está dentro' },
};
/** Peças de uma aresta só: põem-se com um toque, mesmo que o dedo escorregue. */
const SINGLE = ['porta', 'arco', 'portao'];
const UNDO = 60;

export function createBuilder(game) {
  const { build, world } = game;
  const { home } = build;
  const level = home.level + STEP;
  const focus = new THREE.Vector3(home.x, home.level, home.z);
  const overlay = new THREE.Group();
  overlay.visible = false;
  const past = [];
  const future = [];
  const state = {
    tool: 'divisao',
    kind: { parede: 'parede', quintal: 'vedacao', apagar: 'tudo' },
    /** Acabamento escolhido para cada coisa. */
    finish: {
      dentro: { p: 'liso', c: '#fff6e6' },
      fora: { p: 'tabuas', c: '#fbeed6' },
      chao: { p: 'soalho', c: '#c98a4b' },
      telhado: { c: '#d8654c' },
      porta: { c: '#2f8f95' },
      vedacao: { c: '#fff4e2' },
      muro: { c: '#b9aea6' },
      sebe: { c: '#4f9a52' },
      pintar: { p: 'liso', c: '#f2b5bd' },
    },
    whole: true, // pintar a divisão toda
    view: 'baixo',
  };
  let active = false;
  let drag = null; // { from, to, id }
  const touches = new Map();

  // Quadrícula e o que está prestes a acontecer.
  const lines = [];
  for (let i = -home.build; i <= home.build; i++) {
    lines.push(home.x + i, 0, home.z - home.build, home.x + i, 0, home.z + home.build);
    lines.push(home.x - home.build, 0, home.z + i, home.x + home.build, 0, home.z + i);
  }
  const grid = new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lines, 3)),
    new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.28, depthWrite: false }),
  );
  grid.position.y = level + 0.02;
  const marker = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ffb627', transparent: true, opacity: 0.45, depthTest: false }), 2500);
  marker.renderOrder = 5;
  marker.frustumCulled = false;
  marker.count = 0;
  overlay.add(grid, marker);

  const inside = (x, z) => Math.abs(x + 0.5 - home.x) < home.build && Math.abs(z + 0.5 - home.z) < home.build;
  const insideEdge = (k) => sides(parse(k)).some((c) => inside(...c.split(',').map(Number)));

  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -level);
  /** O ponto do chão por baixo do dedo. */
  function pointAt(e) {
    ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), game.camera);
    const p = ray.ray.intersectPlane(plane, new THREE.Vector3());
    return p && { x: p.x, z: p.z };
  }

  /** A aresta mais perto de um ponto, e a que distância fica. */
  function nearestEdge({ x, z }) {
    const [cx, cz] = [Math.floor(x), Math.floor(z)];
    const [fx, fz] = [x - cx, z - cz];
    return [[fz, edge(cx, cz, 'h')], [1 - fz, edge(cx, cz + 1, 'h')], [fx, edge(cx, cz, 'v')], [1 - fx, edge(cx + 1, cz, 'v')]].sort((a, b) => a[0] - b[0]).map(([d, k]) => ({ d, k }))[0];
  }

  /** O que o gesto `from → to` abrange com a ferramenta que está na mão: `{ cells, edges }`. */
  function reach({ from, to }) {
    const tool = TOOLS[state.tool];
    const kind = state.kind[state.tool];
    const tap = Math.hypot(to.x - from.x, to.z - from.z) < 0.35;
    const area = () => rectangle({ x: Math.floor(from.x), z: Math.floor(from.z) }, { x: Math.floor(to.x), z: Math.floor(to.z) }).filter((k) => inside(...k.split(',').map(Number)));
    if (tool.how === 'linha') {
      const round = (p) => ({ x: Math.round(p.x), z: Math.round(p.z) });
      const edges = tap || SINGLE.includes(kind) ? [nearestEdge(to).k] : line(round(from), round(to));
      return { cells: [], edges: edges.filter(insideEdge) };
    }
    if (state.tool === 'apagar' && tap) {
      const near = nearestEdge(to);
      if (near.d < 0.28 && build.plan.walls[near.k] && (kind === 'tudo' || kind === 'paredes')) return { cells: [], edges: [near.k] };
    }
    if (state.tool === 'pintar') {
      const near = nearestEdge(to);
      if (near.d < 0.32 && build.plan.walls[near.k]) return { cells: [], edges: [near.k] };
      return { cells: [cell(Math.floor(to.x), Math.floor(to.z))], edges: [] };
    }
    return { cells: tool.how === 'toque' ? [cell(Math.floor(to.x), Math.floor(to.z))].filter((k) => inside(...k.split(',').map(Number))) : area(), edges: [] };
  }

  const put = new THREE.Matrix4();
  function mark({ cells, edges }) {
    const low = state.view === 'teto' && state.tool === 'telhado' ? 2.5 : 0;
    let n = 0;
    for (const k of cells) {
      const { x, z } = parse(k);
      marker.setMatrixAt(n++, put.makeScale(0.96, 0.05, 0.96).setPosition(x + 0.5, level + 0.04 + low, z + 0.5));
    }
    for (const k of edges) {
      const { x, z, dir } = parse(k);
      marker.setMatrixAt(n++, dir === 'h' ? put.makeScale(1, 0.35, 0.2).setPosition(x + 0.5, level + 0.18, z) : put.makeScale(0.2, 0.35, 1).setPosition(x, level + 0.18, z + 0.5));
    }
    marker.count = Math.min(n, 2500);
    marker.instanceMatrix.needsUpdate = true;
    marker.material.color.set(state.tool === 'apagar' ? '#f2545b' : '#ffb627');
  }

  function wall(plan, k, kind) {
    const spec = EDGES[kind];
    const old = plan.walls[k];
    const at = sides(parse(k)).map((c) => !!plan.floors[c]);
    const finish = (indoors) => ({ ...state.finish[indoors ? 'dentro' : 'fora'] });
    if (spec.out) {
      const c = state.finish[kind === 'portao' ? 'vedacao' : kind].c;
      plan.walls[k] = { k: kind, a: { p: 'liso', c }, b: { p: 'liso', c } };
      return;
    }
    // Quem abre uma porta numa parede não lhe muda a cor.
    const keep = old && !EDGES[old.k].out;
    // Sem chão de nenhum lado é parede de rua; com chão de um só, o outro é a fachada.
    plan.walls[k] = { k: kind, a: keep ? old.a : finish(at[0]), b: keep ? old.b : finish(at[1]) };
    if (kind === 'porta') plan.walls[k].c = state.finish.porta.c;
  }

  function hearthYaw(plan, k) {
    const { x, z } = parse(k);
    // As costas da lareira (-z) viram-se para a parede que houver.
    const back = [edge(x, z, 'h'), edge(x, z, 'v'), edge(x, z + 1, 'h'), edge(x + 1, z, 'v')];
    const found = back.findIndex((e) => plan.walls[e] && EDGES[plan.walls[e].k].high);
    return found < 0 ? 0 : found;
  }

  function apply({ cells, edges }) {
    const { plan } = build;
    const { finish, tool } = state;
    const kind = state.kind[tool];
    const lay = (k) => {
      const { x, z } = parse(k);
      const y = plan.floors[k]?.y ?? floorLevel(plan, x, z, world.groundAt);
      if (y === null) return;
      plan.floors[k] = { ...finish.chao, y };
      delete plan.plots[k];
    };
    if (tool === 'chao') cells.forEach(lay);
    if (tool === 'horta') for (const k of cells) {
      const { x, z } = parse(k);
      if (!plan.floors[k] && floorLevel({ floors: {} }, x, z, world.groundAt) !== null) plan.plots[k] = {};
    }
    if (tool === 'telhado') for (const k of cells) plan.roofs[k] = { ...finish.telhado };
    if (tool === 'parede' || tool === 'quintal') for (const k of edges) wall(plan, k, kind);
    if (tool === 'divisao') {
      cells.forEach(lay);
      for (const k of cells) plan.roofs[k] ??= { ...finish.telhado };
      for (const k of outline(cells)) if (!plan.walls[k] || EDGES[plan.walls[k].k].out) wall(plan, k, 'parede');
      // Uma parede que era fachada e ficou entre duas divisões passa a ser de dentro dos dois lados.
      const fresh = new Set(cells);
      for (const k of outline(cells)) sides(parse(k)).forEach((c, i) => {
        if (fresh.has(c)) plan.walls[k][i ? 'b' : 'a'] = { ...finish.dentro };
      });
    }
    if (tool === 'lareira') for (const k of cells) {
      if (plan.hearths[k]) plan.hearths[k].yaw = (plan.hearths[k].yaw + 1) % 4;
      else plan.hearths[k] = { yaw: hearthYaw(plan, k) };
    }
    if (tool === 'apagar') {
      for (const k of edges) delete plan.walls[k];
      const one = cells.length === 1;
      if (kind !== 'telhado' && kind !== 'chao') {
        const gone = new Set(cells);
        if (!one) for (const k of Object.keys(plan.walls)) if (sides(parse(k)).some((c) => gone.has(c))) delete plan.walls[k];
      }
      for (const k of cells) {
        // Com um toque sai só o que está por cima; arrastando sai tudo.
        if ((kind === 'tudo' || kind === 'chao') && plan.hearths[k]) {
          delete plan.hearths[k];
          if (one) continue;
        }
        if (kind === 'telhado' || (kind === 'tudo' && !one)) delete plan.roofs[k];
        if (kind === 'chao' || kind === 'tudo') {
          delete plan.floors[k];
          delete plan.plots[k];
        }
      }
    }
    if (tool === 'pintar') brush(plan, cells, edges);
  }

  function brush(plan, cells, edges) {
    const paint = state.finish.pintar;
    const rooms = regions(plan.floors, (k) => plan.walls[k] && EDGES[plan.walls[k].k].high);
    if (edges.length) {
      const [k] = edges;
      const at = parse(k);
      const w = plan.walls[k];
      if (EDGES[w.k].out) {
        w.a.c = w.b.c = paint.c;
        return;
      }
      // O lado que se pinta é o lado em que se tocou.
      const i = at.dir === 'h' ? Number(drag.to.z >= at.z) : Number(drag.to.x >= at.x);
      const room = rooms.get(sides(at)[i]);
      const finish = { p: paint.p, c: paint.c };
      if (!state.whole) {
        w[i ? 'b' : 'a'] = finish;
        return;
      }
      for (const [key, other] of Object.entries(plan.walls)) {
        if (EDGES[other.k].out) continue;
        const two = sides(parse(key));
        two.forEach((c, n) => {
          // Por fora pinta-se a fachada toda, mas não as paredes soltas do quintal.
          if (rooms.get(c) === room && (room !== undefined || plan.floors[two[1 - n]])) other[n ? 'b' : 'a'] = { ...finish };
        });
      }
      return;
    }
    const [k] = cells;
    if (state.view === 'teto' && plan.roofs[k]) {
      const cover = regions(plan.roofs);
      for (const c of state.whole ? cover.keys() : [k]) if (cover.get(c) === cover.get(k)) plan.roofs[c].c = paint.c;
      return;
    }
    if (!plan.floors[k]) return;
    for (const c of state.whole ? rooms.keys() : [k]) if (rooms.get(c) === rooms.get(k)) Object.assign(plan.floors[c], { c: paint.c, ...(paint.floor ? { p: paint.floor } : {}) });
  }

  function commit(change) {
    const before = JSON.stringify(build.plan);
    change();
    if (JSON.stringify(build.plan) === before) return;
    past.push(before);
    if (past.length > UNDO) past.shift();
    future.length = 0;
    build.changed();
    game.events.emit('obra', { tool: state.tool });
  }

  function travel(from, to) {
    if (!from.length) return;
    to.push(JSON.stringify(build.plan));
    build.sync(JSON.parse(from.pop()));
  }

  const spread = () => {
    const [a, b] = [...touches.values()];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x) };
  };

  function pan(dx, dy) {
    const k = (game.cam.dist * 1.1) / innerHeight;
    const { yaw } = game.cam;
    focus.x -= (dx * Math.cos(yaw) + dy * Math.sin(yaw)) * k;
    focus.z -= (dy * Math.cos(yaw) - dx * Math.sin(yaw)) * k;
    focus.x = THREE.MathUtils.clamp(focus.x, home.x - home.build, home.x + home.build);
    focus.z = THREE.MathUtils.clamp(focus.z, home.z - home.build, home.z + home.build);
  }

  const api = {
    group: overlay,
    state,
    focus,
    get active() {
      return active;
    },
    get view() {
      return active ? state.view : null;
    },
    get canUndo() {
      return past.length > 0;
    },
    get canRedo() {
      return future.length > 0;
    },
    open(tool) {
      if (game.visit) return game.notify(`Esta ilha é de ${game.visit.owner}. Guarda as ideias para a tua!`);
      if (world.islandAt(game.player.position.x).id !== 'minha') return game.notify('Constrói-se na tua ilha.');
      game.player.stand();
      game.input.clear();
      if (!active) {
        focus.set(game.player.position.x, home.level, game.player.position.z);
        pan(0, 0);
        api.back = { pitch: game.cam.pitch, dist: game.cam.dist };
        Object.assign(game.cam, { pitch: 0.95, dist: 17 });
      }
      active = overlay.visible = true;
      if (tool) api.use(tool);
      game.events.emit('obra:abriu');
    },
    close() {
      if (!active) return;
      game.decor.drop();
      active = overlay.visible = false;
      marker.count = 0;
      drag = null;
      touches.clear();
      Object.assign(game.cam, api.back);
      game.camera.clearViewOffset();
      // Quem ficou emparedado sai para o lado livre.
      world.resolve(game.player.position, 0.3);
      game.garden.tidy();
      game.persist();
      game.events.emit('obra:fechou');
    },
    use(tool) {
      if (state.tool === 'mobilia' && tool !== 'mobilia') game.decor.drop();
      state.tool = tool;
      state.view = tool === 'telhado' ? 'teto' : state.view === 'teto' ? 'baixo' : state.view;
      marker.count = 0;
    },
    undo: () => travel(past, future),
    redo: () => travel(future, past),
    turn: (quarters) => (game.cam.yaw += (quarters * Math.PI) / 4),
    pointerDown(e) {
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touches.size === 2) {
        // O segundo dedo é para mexer na câmara: o desenho começado não conta.
        drag = null;
        marker.count = 0;
        api.pinch = spread();
        return;
      }
      if (e.button === 2 || e.button === 1) return void (api.orbit = { x: e.clientX, y: e.clientY, pan: e.button === 1 });
      const p = pointAt(e);
      if (!p) return;
      drag = { id: e.pointerId, from: p, to: p };
      if (TOOLS[state.tool].how === 'mobilia') game.decor.grab(p);
      else mark(reach(drag));
    },
    pointerMove(e) {
      const t = touches.get(e.pointerId);
      if (!t) return void (e.pointerType === 'mouse' && active && hover(e));
      const [dx, dy] = [e.clientX - t.x, e.clientY - t.y];
      t.x = e.clientX;
      t.y = e.clientY;
      if (touches.size === 2) {
        const now = spread();
        pan(now.x - api.pinch.x, now.y - api.pinch.y);
        if (now.d > 0) game.cam.zoom(api.pinch.d / now.d, true);
        const turn = now.a - api.pinch.a;
        game.cam.yaw += Math.atan2(Math.sin(turn), Math.cos(turn));
        api.pinch = now;
        return;
      }
      if (api.orbit) return api.orbit.pan ? pan(dx, dy) : game.cam.rotate(dx, dy);
      if (drag?.id !== e.pointerId) return;
      const p = pointAt(e);
      if (!p) return;
      drag.to = p;
      if (TOOLS[state.tool].how === 'mobilia') game.decor.drag(p);
      else mark(reach(drag));
    },
    pointerUp(e) {
      touches.delete(e.pointerId);
      api.orbit = null;
      if (drag?.id !== e.pointerId) return;
      if (TOOLS[state.tool].how !== 'mobilia' && e.type === 'pointerup') commit(() => apply(reach(drag)));
      drag = null;
      marker.count = 0;
    },
    update(dt, move) {
      if (!active) return;
      // O painel tapa o fundo: o meio do que se vê sobe um pouco.
      game.camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.13, innerWidth, innerHeight);
      if (move.x || move.z) pan(-move.x * dt * 900, -move.z * dt * 900);
    },
  };

  /** Com o rato vê-se onde vai cair antes de carregar. */
  function hover(e) {
    const p = pointAt(e);
    if (p && TOOLS[state.tool].how !== 'mobilia') mark(reach({ from: p, to: p }));
  }

  return api;
}
