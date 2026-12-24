import * as THREE from 'three';
import { AROUND, DOORWAY, EAVE, EDGES, SLOPE, THICK, WALL, cell, edge, ends, parse, regions, roofHeights, sides } from './plan.js';
import { CUT, HINGE, base, ceiling, flame, flue, frame, gatePost, glass, half, hearth, leaf, outdoor, pillar, post, potTop, tile } from './pieces.js';
import { surface } from './surfaces.js';

const SINK = 0.02; // as paredes entram um pouco no chão e no teto, para nunca haver fresta
const TOP = 0.16; // espessura do telhado
const STONE = '#a59a95';
const TRIM = '#fff4e2';
const TREAD = 0.32; // fundo de cada degrau
const RISER = 0.2;
const JAMB = (1 - DOORWAY) / 2;

const glassLook = new THREE.MeshStandardMaterial({ color: '#cfeef5', transparent: true, opacity: 0.3, roughness: 0.08, depthWrite: false });
const plain = new THREE.MeshStandardMaterial({ roughness: 0.75 });
const leafy = new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true });
const fire = new THREE.MeshBasicMaterial({ color: '#ffb347', toneMapped: false });

const matrix = new THREE.Matrix4();
const color = new THREE.Color();
const shear = (a, b) => new THREE.Matrix4().set(1, 0, 0, 0, a, 1, b, 0, 0, 0, 1, 0, 0, 0, 0, 1);

/** Junta peças iguais numa só chamada de desenho. */
class Batches {
  constructor(group) {
    this.group = group;
    this.map = new Map();
  }
  begin() {
    for (const b of this.map.values()) b.n = 0;
  }
  add(geometry, material, tint, m, shadow = true) {
    const key = `${geometry.uuid}|${material.uuid}`;
    let b = this.map.get(key);
    if (!b || b.n === b.room) {
      const room = b ? b.room * 2 : 16;
      const mesh = new THREE.InstancedMesh(geometry, material, room);
      mesh.setColorAt(0, color.set('#ffffff'));
      mesh.castShadow = shadow;
      mesh.receiveShadow = true;
      if (b) {
        mesh.instanceMatrix.array.set(b.mesh.instanceMatrix.array);
        mesh.instanceColor.array.set(b.mesh.instanceColor.array);
        this.group.remove(b.mesh);
        b.mesh.dispose();
      }
      this.group.add(mesh);
      b = { mesh, room, n: b?.n ?? 0 };
      this.map.set(key, b);
    }
    b.mesh.setMatrixAt(b.n, m);
    b.mesh.setColorAt(b.n, color.set(tint));
    b.n++;
  }
  end() {
    for (const { mesh, n } of this.map.values()) {
      mesh.count = n;
      mesh.visible = n > 0;
      if (!n) continue;
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }
}

/** Desenha uma planta e diz onde se anda, onde se bate e que divisões tem. */
export function createHouse(groundAt) {
  const group = new THREE.Group();
  group.name = 'casa construída';
  const batches = new Batches(group);
  let plan = null;
  let walls = []; // { key, x, z, dir, w, spec, mid, y, h, roofs, slope }
  let byKey = new Map();
  let nodes = [];
  let hearths = [];
  let roofs = []; // { cells, y, mesh, hidden }
  let roofOf = new Map();
  let rises = new Map();
  let doors = [];
  let steps = new Map();
  let signature = '';
  let hidden = new Set();

  const floorY = (k) => plan.floors[k]?.y;

  function setPlan(next) {
    plan = next;
    roofOf = regions(plan.roofs);
    rises = roofHeights(split(plan.roofs));
    for (const r of roofs) {
      group.remove(r.mesh);
      r.mesh.geometry.dispose();
    }
    const groups = [];
    for (const [k, id] of roofOf) (groups[id] ??= []).push(k);
    roofs = groups.map((cells) => {
      const floors = cells.map(floorY).filter((y) => y !== undefined);
      const y = (floors.length ? Math.max(...floors) : Math.max(...cells.map((k) => groundAt(parse(k).x + 0.5, parse(k).z + 0.5)))) + WALL;
      const mesh = new THREE.Mesh(roofGeometry(cells, plan.roofs, rises, y), surface('telha', { vertexColors: true, side: THREE.DoubleSide }));
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
      return { cells, y, mesh };
    });

    walls = Object.entries(plan.walls).map(([key, w]) => {
      const at = parse(key);
      const spec = EDGES[w.k];
      const near = sides(at);
      const [[x0, z0], [x1, z1]] = ends(at);
      const floors = near.map(floorY).filter((y) => y !== undefined);
      const [g0, g1] = [groundAt(x0, z0), groundAt(x1, z1)];
      const cover = [...new Set(near.map((k) => roofOf.get(k)).filter((id) => id !== undefined))];
      const level = floors.length > 0;
      // Na rua, muros e vedações acompanham o terreno; o resto fica de nível.
      const slope = !level && spec.out ? g1 - g0 : 0;
      const y = level ? Math.max(...floors) : slope ? g0 : Math.max(g0, g1);
      const roofY = cover.length ? Math.max(...cover.map((id) => roofs[id].y)) : null;
      const h = roofY !== null && spec.high ? Math.max(1.8, roofY - y) : WALL;
      return { key, ...at, w, spec, near, cover, y, h, slope, ground: Math.min(g0, g1), mid: { x: (x0 + x1) / 2, z: (z0 + z1) / 2 } };
    });
    byKey = new Map(walls.map((w) => [w.key, w]));

    const corners = new Map();
    for (const wall of walls) for (const [x, z] of ends(wall)) {
      const k = cell(x, z);
      if (!corners.has(k)) corners.set(k, { x, z, walls: [] });
      corners.get(k).walls.push(wall);
    }
    nodes = [...corners.values()].map((n) => {
      const inner = n.walls.filter((w) => !w.spec.out);
      // Numa parede a direito não é preciso remate nenhum.
      const straight = inner.length === 2 && inner[0].dir === inner[1].dir && inner[0].y === inner[1].y && inner[0].h === inner[1].h && inner.every((w) => w.spec.high);
      const outer = n.walls.filter((w) => w.spec.out);
      const along = outer.length === 2 && outer[0].dir === outer[1].dir && outer[0].w.k === outer[1].w.k;
      return { ...n, inner, straight, outer, along };
    });

    hearths = Object.entries(plan.hearths).map(([k, { yaw }]) => {
      const { x, z } = parse(k);
      return { k, x: x + 0.5, z: z + 0.5, turn: yaw, yaw: (yaw * Math.PI) / 2, y: floorY(k) ?? groundAt(x + 0.5, z + 0.5), roof: roofOf.get(k) };
    });

    steps = new Map();
    for (const wall of walls) {
      if (!wall.spec.gap || wall.spec.out) continue;
      const [a, b] = wall.near.map(floorY);
      if ((a === undefined) === (b === undefined)) continue;
      const out = a === undefined ? -1 : 1;
      const [dx, dz] = wall.dir === 'h' ? [0, out] : [out, 0];
      const low = groundAt(wall.mid.x + dx, wall.mid.z + dz);
      const n = Math.ceil((wall.y - low - 0.13) / RISER);
      if (n > 0) steps.set(wall.key, { wall, dx, dz, n, rise: (wall.y - low) / (n + 1) });
    }

    group.remove(...doors.map((d) => d.pivot));
    doors = walls.filter((w) => w.w.k === 'porta' || w.w.k === 'portao').map((wall) => {
      const gate = wall.w.k === 'portao';
      const mesh = new THREE.Mesh(gate ? outdoor('portao') : leaf(), plain.clone());
      mesh.material.color.set(gate ? wall.w.a.c : wall.w.c);
      mesh.castShadow = mesh.receiveShadow = true;
      if (!gate) mesh.scale.y = wall.h / WALL;
      const pivot = new THREE.Group();
      pivot.add(mesh);
      const yaw = wall.dir === 'h' ? 0 : -Math.PI / 2;
      pivot.position.set(wall.x + Math.cos(yaw) * HINGE, wall.y, wall.z - Math.sin(yaw) * HINGE);
      pivot.rotation.y = yaw;
      group.add(pivot);
      return { wall, pivot, yaw, open: 0, gate };
    });
    signature = '';
  }

  /** Põe na cena tudo o que é paredes, chão e remates; `cut(wall)` diz quais ficam baixas. */
  function draw(cut) {
    batches.begin();
    const stone = surface('liso');
    const rock = surface('pedra');
    for (const [k, f] of Object.entries(plan.floors)) {
      const { x, z } = parse(k);
      batches.add(tile(), surface(f.p), f.c, matrix.makeTranslation(x, f.y, z));
      const deep = Math.max(0.05, f.y - Math.min(groundAt(x, z), groundAt(x + 1, z), groundAt(x, z + 1), groundAt(x + 1, z + 1)) + 0.25);
      batches.add(base(), stone, STONE, matrix.makeScale(1, deep, 1).setPosition(x, f.y - 0.004, z));
    }
    const turn = (dir) => (dir === 'h' ? new THREE.Matrix4() : new THREE.Matrix4().makeRotationY(-Math.PI / 2));
    for (const wall of walls) {
      const { w, x, z, dir, y, h, spec } = wall;
      const place = new THREE.Matrix4().makeTranslation(x, y, z).multiply(turn(dir));
      if (spec.out) {
        const look = w.k === 'sebe' ? leafy : w.k === 'muro' ? rock : plain;
        batches.add(w.k === 'portao' ? gatePost() : outdoor(w.k), look, w.a.c, place.multiply(shear(wall.slope, 0)));
        continue;
      }
      const low = !!spec.high && cut.has(wall.key);
      const stretch = low || !spec.high ? 1 : h / WALL;
      const body = place.clone().multiply(new THREE.Matrix4().makeScale(1, stretch, 1)).multiply(new THREE.Matrix4().makeTranslation(0, -SINK, 0));
      const [front, back] = dir === 'h' ? [w.b, w.a] : [w.a, w.b];
      batches.add(half(w.k, low, true), surface(front.p), front.c, body);
      batches.add(half(w.k, low, false), surface(back.p), back.c, body);
      // Alicerce por baixo da parede, até entrar na terra.
      const deep = y - wall.ground + 0.3;
      batches.add(base(), stone, STONE, place.clone().multiply(new THREE.Matrix4().makeScale(1, deep, THICK + 0.04).setPosition(0, -0.012, -THICK / 2 - 0.02)));
      if (low) continue;
      if (spec.high && w.k !== 'parede') batches.add(frame(w.k), plain, TRIM, body);
      if (w.k === 'janela' || w.k === 'janelao') batches.add(glass(w.k), glassLook, '#ffffff', body, false);
    }
    for (const n of nodes) {
      // A direito só há remate onde uma parede alta pega com uma baixa.
      if (n.inner.length && !(n.straight && cut.has(n.inner[0].key) === cut.has(n.inner[1].key))) {
        const y = Math.min(...n.inner.map((w) => w.y));
        const up = n.inner.map((w) => (w.spec.high ? (cut.has(w.key) ? CUT : w.h) : 1.05) + w.y);
        // Um canto entre uma parede alta e uma baixa fica alto, para fechar a ponta da alta.
        const top = Math.max(...up) - SINK;
        batches.add(post(), plain, TRIM, matrix.makeScale(1, top + 0.012 - y + SINK, 1).setPosition(n.x, y - SINK, n.z));
        const deep = y - groundAt(n.x, n.z) + 0.3;
        batches.add(base(), stone, STONE, matrix.makeScale(THICK + 0.06, deep, THICK + 0.06).setPosition(n.x - THICK / 2 - 0.03, y - 0.01, n.z - THICK / 2 - 0.03));
      }
      for (const w of n.outer.slice(0, 1)) {
        const k = w.w.k === 'portao' ? 'vedacao' : w.w.k;
        // Muros e sebes seguem direitos: só levam remate nas pontas e nos cantos.
        if (n.along && (k === 'muro' || k === 'sebe')) continue;
        const y = n.outer.some((o) => o.near.some((c) => floorY(c) !== undefined)) ? w.y : groundAt(n.x, n.z);
        batches.add(pillar(k), k === 'sebe' ? leafy : k === 'muro' ? rock : plain, w.w.a.c, matrix.makeTranslation(n.x, y, n.z));
      }
    }
    for (const k of Object.keys(plan.roofs)) {
      if (hidden.has(roofOf.get(k))) continue;
      const { x, z } = parse(k);
      batches.add(ceiling(), plain, TRIM, matrix.makeTranslation(x, roofs[roofOf.get(k)].y, z));
    }
    const brick = surface('tijolo');
    for (const h of hearths) {
      const m = new THREE.Matrix4().makeRotationY(h.yaw).setPosition(h.x, h.y, h.z);
      batches.add(hearth(), brick, '#d9886a', m);
      batches.add(flame(), fire, '#ffffff', m, false);
      const roof = roofs[h.roof];
      const back = [edge(h.x - 0.5, h.z - 0.5, 'h'), edge(h.x - 0.5, h.z - 0.5, 'v'), edge(h.x - 0.5, h.z + 0.5, 'h'), edge(h.x + 0.5, h.z - 0.5, 'v')][h.turn];
      if (cut.has(back)) continue; // com a parede baixa, a chaminé também não tapa
      let top = WALL - 0.03;
      if (!roof) top = 3.1;
      else if (!hidden.has(h.roof)) top = roof.y - h.y + TOP + riseAt(h.x, h.z) + 0.75;
      const long = top - 1.14;
      batches.add(flue(), brick, '#d9886a', m.clone().multiply(new THREE.Matrix4().makeScale(1, long, 1).setPosition(0, 1.14, 0)));
      if (!hidden.has(h.roof)) batches.add(potTop(), brick, '#d9886a', m.clone().multiply(new THREE.Matrix4().makeTranslation(0, top, 0)));
    }
    for (const { wall, dx, dz, n, rise } of steps.values()) {
      for (let i = 1; i <= n; i++) {
        const y = wall.y - rise * i;
        const deep = y - groundAt(wall.mid.x + dx * i * TREAD, wall.mid.z + dz * i * TREAD) + 0.3;
        const off = THICK / 2 + (i - 0.5) * TREAD;
        const [sx, sz] = dx ? [TREAD, 1.06] : [1.06, TREAD];
        batches.add(base(), stone, '#cfc3b6', matrix.makeScale(sx, deep, sz).setPosition(wall.mid.x + dx * off - sx / 2, y, wall.mid.z + dz * off - sz / 2));
      }
    }
    batches.end();
    roofs.forEach((r, i) => (r.mesh.visible = !hidden.has(i)));
    for (const d of doors) d.pivot.visible = d.gate || !cut.has(d.wall.key);
  }

  const riseAt = (x, z) => SLOPE * (rises.get(cell(Math.round(x * 2), Math.round(z * 2))) ?? 0) * 0.5;

  /**
   * `eye` e `head` são a câmara e a cabeça de quem joga; `open` abre a casa toda (modo de construção):
   * `'teto'` mostra tudo, `'baixo'` baixa todas as paredes.
   */
  function update(dt, player, eye, open = null) {
    if (!plan) return;
    const active = new Set();
    let cut = new Set();
    if (open === 'baixo') {
      roofs.forEach((_, i) => active.add(i));
      cut = new Set(byKey.keys());
    } else if (open !== 'teto') {
      const head = { x: player.x, y: player.y + 1.2, z: player.z };
      const far = Math.hypot(eye.x - head.x, eye.y - head.y, eye.z - head.z);
      const n = Math.max(1, Math.ceil(far / 0.4));
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const [x, y, z] = ['x', 'y', 'z'].map((k) => head[k] + (eye[k] - head[k]) * t);
        const id = roofOf.get(cell(Math.floor(x), Math.floor(z)));
        if (id !== undefined && y < roofs[id].y + riseAt(x, z) + 0.5) active.add(id);
      }
      const [dx, dz] = [eye.x - head.x, eye.z - head.z];
      const len = Math.hypot(dx, dz) || 1;
      for (const wall of walls) {
        if (!wall.spec.high) continue;
        const mx = wall.mid.x - head.x;
        const mz = wall.mid.z - head.z;
        const toward = (mx * dx + mz * dz) / len;
        // Do lado da câmara baixam-se as paredes da casa onde se está, ou que tapam quem joga.
        const mine = wall.cover.some((id) => active.has(id));
        const side = Math.abs(mx * dz - mz * dx) / len;
        if (toward > 0.35 && (mine || (!wall.cover.length && toward < len && side < 2.5))) cut.add(wall.key);
      }
    }
    const now = `${[...active].sort()}|${[...cut].sort()}`;
    if (now !== signature) {
      signature = now;
      hidden = active;
      draw(cut);
    }
    for (const d of doors) {
      const mx = player.x - d.wall.mid.x;
      const mz = player.z - d.wall.mid.z;
      const near = Math.hypot(mx, mz) < 1.35;
      if (near && Math.abs(d.open) < 0.1) d.away = (d.wall.dir === 'h' ? mz : -mx) > 0 ? 1 : -1;
      d.open = THREE.MathUtils.damp(d.open, near ? (d.away ?? 1) * 1.65 : 0, 7, dt);
      d.pivot.rotation.y = d.yaw + d.open;
    }
  }

  /** Empurra `pos` para fora das paredes, das lareiras e dos móveis de obra. */
  function resolve(pos, radius) {
    const [cx, cz] = [Math.floor(pos.x), Math.floor(pos.z)];
    for (let x = cx - 1; x <= cx + 2; x++) for (let z = cz - 1; z <= cz + 2; z++) for (const dir of ['h', 'v']) {
      const wall = byKey.get(edge(x, z, dir));
      if (!wall) continue;
      const thick = (wall.spec.out ? (wall.w.k === 'sebe' ? 0.22 : wall.w.k === 'muro' ? 0.17 : 0.06) : THICK / 2) + (wall.spec.gap ? Math.min(radius, 0.26) : radius);
      for (const [a, b] of wall.spec.gap ? [[0, JAMB], [1 - JAMB, 1]] : [[0, 1]]) {
        const [px, pz] = dir === 'h' ? [Math.min(x + b, Math.max(x + a, pos.x)), z] : [x, Math.min(z + b, Math.max(z + a, pos.z))];
        push(pos, px, pz, thick);
      }
    }
    for (const h of hearths) {
      const px = Math.min(h.x + 0.44, Math.max(h.x - 0.44, pos.x));
      const pz = Math.min(h.z + 0.44, Math.max(h.z - 0.44, pos.z));
      push(pos, px, pz, radius);
    }
    return pos;
  }

  function push(pos, px, pz, reach) {
    const dx = pos.x - px;
    const dz = pos.z - pz;
    const d = Math.hypot(dx, dz);
    if (d >= reach || d < 1e-6) return;
    pos.x = px + (dx / d) * reach;
    pos.z = pz + (dz / d) * reach;
  }

  /** Altura do que está construído em (x, z), ou `null`. */
  function heightAt(x, z) {
    const y = plan?.floors[cell(Math.floor(x), Math.floor(z))]?.y;
    if (y !== undefined) return y;
    for (const { wall, dx, dz, n, rise } of steps.values()) {
      const along = (x - wall.mid.x) * dx + (z - wall.mid.z) * dz;
      const across = Math.abs((x - wall.mid.x) * dz + (z - wall.mid.z) * dx);
      if (across > 0.55 || along < 0 || along > THICK / 2 + n * TREAD) continue;
      return wall.y - rise * Math.max(1, Math.ceil((along - THICK / 2) / TREAD));
    }
    return null;
  }

  /** Está debaixo de telha? */
  const covered = (x, z) => roofOf.has(cell(Math.floor(x), Math.floor(z)));

  return { group, setPlan, update, resolve, heightAt, covered, fires: () => hearths, get walls() { return walls; } };
}

/** Cada quadrado de telhado em quatro: a cumeeira fica ao centro também nas larguras ímpares. */
function split(roofs) {
  const out = {};
  for (const k of Object.keys(roofs)) {
    const { x, z } = parse(k);
    for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) out[cell(x * 2 + dx, z * 2 + dz)] = 1;
  }
  return out;
}

/** O telhado de uma mancha: águas por cima, beiral com espessura à volta. */
function roofGeometry(cells, roofs, rises, y) {
  const pos = [];
  const uv = [];
  const tint = [];
  const c = new THREE.Color();
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const n = new THREE.Vector3();
  const tri = (p, q, r) => {
    n.crossVectors(a.subVectors(q, p), b.subVectors(r, p));
    if (n.lengthSq() < 1e-9) return;
    n.normalize();
    // As telhas correm sempre no sentido da água.
    const flat = Math.abs(n.y) > 0.999;
    const acrossX = Math.abs(n.z) >= Math.abs(n.x);
    const steep = Math.hypot(1, SLOPE);
    for (const v of [p, q, r]) {
      pos.push(v.x, v.y, v.z);
      tint.push(c.r, c.g, c.b);
      if (flat) uv.push(v.x, v.z);
      else if (Math.abs(n.y) < 0.01) uv.push(v.x + v.z, v.y);
      else uv.push(acrossX ? v.x : v.z, (acrossX ? -Math.sign(n.z) * v.z : -Math.sign(n.x) * v.x) * Math.sign(n.y) * steep);
    }
  };
  const V = (x, h, z) => new THREE.Vector3(x, h, z);
  const top = y + TOP;
  const drop = SLOPE * EAVE;
  const rise = (hx, hz) => (rises.get(cell(hx, hz)) ?? 0) * 0.5 * SLOPE;
  const has = (x, z) => !!roofs[cell(x, z)];
  for (const k of cells) {
    const { x, z } = parse(k);
    c.set(roofs[k].c);
    for (const [ix, iz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const [hx, hz] = [x * 2 + ix, z * 2 + iz];
      const p = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([dx, dz]) => V((hx + dx) / 2, top + rise(hx + dx, hz + dz), (hz + dz) / 2));
      // A dobra segue a diagonal que sobe mais: é assim que nascem os rincões e os espigões.
      if (Math.abs(p[0].y - p[2].y) >= Math.abs(p[1].y - p[3].y)) {
        tri(p[0], p[3], p[2]);
        tri(p[0], p[2], p[1]);
      } else {
        tri(p[0], p[3], p[1]);
        tri(p[1], p[3], p[2]);
      }
    }
    for (const [dx, dz] of AROUND) {
      if (has(x + dx, z + dz)) continue;
      // Os dois cantos desta borda e para onde o beiral ainda se estende em cada um.
      const [p, q] = dx ? [[x + (dx > 0 ? 1 : 0), z], [x + (dx > 0 ? 1 : 0), z + 1]] : [[x, z + (dz > 0 ? 1 : 0)], [x + 1, z + (dz > 0 ? 1 : 0)]];
      const [sx, sz] = dx ? [0, 1] : [1, 0];
      const reach = (s) => (has(x + sx * s, z + sz * s) || has(x + sx * s + dx, z + sz * s + dz) ? 0 : EAVE);
      const [e0, e1] = [reach(-1), reach(1)];
      const at = ([px, pz], along, out, h) => V(px + sx * along + dx * out, h, pz + sz * along + dz * out);
      const quad = (P, Q, R, S, flip) => {
        const f = flip ? (u, v, w) => tri(u, w, v) : tri;
        f(P, Q, R);
        f(P, R, S);
      };
      const flip = dx ? dx < 0 : dz > 0;
      const [P, Q] = [at(p, 0, 0, top), at(q, 0, 0, top)];
      const [R, S] = [at(q, e1, EAVE, top - drop), at(p, -e0, EAVE, top - drop)];
      const low = (v) => V(v.x, v.y - 0.14, v.z);
      quad(P, Q, R, S, !flip);
      quad(low(P), low(Q), low(R), low(S), flip);
      quad(S, R, low(R), low(S), !flip);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
  g.computeVertexNormals();
  return g;
}
