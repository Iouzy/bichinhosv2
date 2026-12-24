import * as THREE from 'three';
import { BIOMES, HOME, PLACES, WORLD_SIZE } from './layout.js';
import { merge, paint } from './builder.js';
import { leafTexture, plantMaterial, solidMaterial } from './materials.js';

const ZONE = 44;
const FINE_ZONE = 20;
const LIMB_SIDES = 6;
const UP = new THREE.Vector3(0, 1, 0);

/** Copa feita de cartões com folhas, espalhados à superfície de umas bolas. */
export function canopy(rng, canopies, blobs, cards, size) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const colors = [];
  const middle = blobs.reduce((sum, b) => sum.add(new THREE.Vector3(b[0], b[1], b[2])), new THREE.Vector3()).divideScalar(blobs.length);
  const low = Math.min(...blobs.map((b) => b[1] - b[3]));
  const high = Math.max(...blobs.map((b) => b[1] + b[3]));
  const total = blobs.reduce((sum, b) => sum + b[3] ** 2, 0);
  const quaternion = new THREE.Quaternion();
  const quads = [];
  for (const [bx, by, bz, r] of blobs) {
    const count = Math.round((cards * r * r) / total);
    for (let i = 0; i < count; i++) {
      // Pontos bem distribuídos na esfera (espiral de Fibonacci).
      const y = 1 - (2 * (i + 0.5)) / count;
      const turn = i * 2.39996 + rng() * 0.5;
      const flat = Math.sqrt(1 - y * y);
      const out = new THREE.Vector3(Math.cos(turn) * flat, y, Math.sin(turn) * flat);
      const center = new THREE.Vector3(bx, by, bz).addScaledVector(out, r * (0.72 + rng() * 0.25));
      const facing = out.clone().add(new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).multiplyScalar(1.3)).normalize();
      quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), facing);
      const spin = new THREE.Quaternion().setFromAxisAngle(facing, rng() * Math.PI * 2);
      const s = size * (0.8 + rng() * 0.45);
      quads.push({ out, center, spin, s, facing: quaternion.clone() });
    }
  }
  // Baralhados, para se poder desenhar só uma parte e a copa continuar inteira.
  for (let i = quads.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [quads[i], quads[j]] = [quads[j], quads[i]];
  }
  for (const { out, center, spin, s, facing } of quads) {
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      const corner = new THREE.Vector3((u - 0.5) * s, (v - 0.5) * s, 0).applyQuaternion(facing).applyQuaternion(spin).add(center);
      const normal = corner.clone().sub(middle).normalize().addScaledVector(out, 0.7).addScaledVector(UP, 0.25).normalize();
      const light = 0.5 + 0.55 * THREE.MathUtils.smoothstep(corner.y, low, high);
      positions.push(...corner);
      normals.push(...normal);
      uvs.push(u, v);
      colors.push(light, light, light);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  canopies.push(geometry);
  return geometry;
}

function limb(points, thick, thin, bottom, top) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const steps = points.length * 2;
  const geometry = new THREE.TubeGeometry(curve, steps, 1, LIMB_SIDES);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const t = Math.floor(i / (LIMB_SIDES + 1)) / steps;
    const c = curve.getPointAt(t);
    const flare = t < 0.12 ? 1 + (0.12 - t) * 5 : 1;
    const r = THREE.MathUtils.lerp(thick, thin, t) * flare;
    position.setXYZ(i, c.x + (position.getX(i) - c.x) * r, c.y + (position.getY(i) - c.y) * r, c.z + (position.getZ(i) - c.z) * r);
  }
  return paint(geometry, bottom, top);
}

function pineCrown(rng) {
  const tiers = [];
  for (let n = 0; n < 6; n++) {
    const r = 1.75 - n * 0.26;
    const points = 9;
    const positions = [];
    const colors = [];
    const y = 1.2 + n * 0.78;
    const dark = new THREE.Color('#1f5a3d');
    const light = new THREE.Color('#5fae62');
    const turn = rng() * 3;
    for (let i = 0; i < points * 2; i++) {
      const edge = (k) => {
        const angle = turn + (k / (points * 2)) * Math.PI * 2;
        const reach = k % 2 ? r * 0.72 : r;
        return [Math.cos(angle) * reach, y - (k % 2 ? 0 : 0.28), Math.sin(angle) * reach];
      };
      positions.push(0, y + 1.35, 0, ...edge(i + 1), ...edge(i));
      const a = dark.clone().lerp(light, 0.1 + n * 0.09);
      const tip = dark.clone().lerp(light, 0.55 + n * 0.08);
      colors.push(...a, ...((i + 1) % 2 ? a : tip), ...(i % 2 ? a : tip));
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    const normals = [];
    for (let i = 0; i < positions.length; i += 3) {
      normals.push(...new THREE.Vector3(positions[i], 0.55, positions[i + 2]).normalize());
    }
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    tiers.push(geometry);
  }
  return merge(tiers);
}

function palmCrown() {
  const positions = [];
  const normals = [];
  const colors = [];
  const dark = new THREE.Color('#3b8a45');
  const light = new THREE.Color('#a5d45c');
  for (let n = 0; n < 11; n++) {
    const angle = (n / 11) * Math.PI * 2 + (n % 2) * 0.2;
    const lift = n % 2 ? 1.1 : 0.45;
    const at = (t, side) => {
      const out = t * 2.5;
      const w = side * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)) * 0.42;
      return [
        0.55 + Math.cos(angle) * out - Math.sin(angle) * w,
        4.6 + lift * t * 1.6 - t * t * 2.3 - Math.abs(side) * 0.16,
        Math.sin(angle) * out + Math.cos(angle) * w,
      ];
    };
    for (let i = 0; i < 6; i++) {
      for (const side of [-1, 1]) {
        const [a, b] = [i / 6, (i + 1) / 6];
        for (const [t, s] of [[a, 0], [b, 0], [a, side], [b, 0], [b, side], [a, side]]) {
          positions.push(...at(t, s));
          normals.push(Math.cos(angle) * 0.4, 0.9, Math.sin(angle) * 0.4);
          colors.push(...dark.clone().lerp(light, t * 0.7 + (s ? 0 : 0.3)));
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

function flowerGeometry(petals, petalLength) {
  const parts = [paint(new THREE.CylinderGeometry(0.012, 0.016, 0.34, 3, 1, true).translate(0, 0.17, 0), '#6fa04a')];
  for (let i = 0; i < petals; i++) {
    parts.push(
      paint(
        new THREE.CircleGeometry(petalLength / 2, 5)
          .scale(0.62, 1, 1)
          .translate(0, petalLength * 0.55, 0)
          .rotateX(-1.15)
          .rotateY((i / petals) * Math.PI * 2)
          .translate(0, 0.34, 0),
        '#ffffff',
      ),
    );
  }
  parts.push(paint(new THREE.SphereGeometry(0.028, 5, 3).translate(0, 0.35, 0), '#ffd23e'));
  return merge(parts);
}

function lavenderGeometry() {
  const parts = [];
  for (let i = 0; i < 5; i++) {
    const lean = 0.28;
    const turn = (i / 5) * Math.PI * 2;
    const place = (g) => g.rotateX(lean).rotateY(turn);
    parts.push(paint(place(new THREE.CylinderGeometry(0.01, 0.015, 0.4, 3, 1, true).translate(0, 0.2, 0)), '#7d9f6a'));
    parts.push(paint(place(new THREE.ConeGeometry(0.05, 0.34, 5, 1, true).translate(0, 0.52, 0)), '#7a5cc4', '#b698f0'));
  }
  return merge(parts);
}

export function rockGeometry(rng, bottom, top) {
  const geometry = new THREE.IcosahedronGeometry(1, 2);
  const position = geometry.attributes.position;
  const [a, b, c] = [rng() * 9, rng() * 9, rng() * 9];
  const v = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i);
    v.multiplyScalar(1 + 0.16 * Math.sin(v.x * 2.7 + a) + 0.13 * Math.sin(v.y * 3.3 + b) + 0.12 * Math.sin(v.z * 3.1 + c));
    position.setXYZ(i, v.x, v.y * 0.72, v.z);
  }
  // As normais saem da posição, para a pedra ficar redonda e sem arestas.
  const normals = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) v.fromBufferAttribute(position, i).normalize().toArray(normals, i * 3);
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  return paint(geometry, bottom, top);
}

const palette = (...list) => list.map((hex) => new THREE.Color(hex));

export function createFlora(terrain, rng, colliders) {
  const group = new THREE.Group();
  group.name = 'plantas';
  const homeGroup = new THREE.Group();
  homeGroup.name = 'plantas da tua ilha';
  const { groundHeightAt, slopeAt, riverDistance, pathDistance, biomeAt } = terrain;
  const wood = solidMaterial();
  const leafMap = leafTexture(rng, { leaves: 75, length: 0.13, width: 0.062 });
  const leaves = plantMaterial({ sway: 0.012, map: leafMap });
  const changing = plantMaterial({ sway: 0.012, map: leafMap, seasonal: true });
  const blossom = plantMaterial({ sway: 0.012, map: leafTexture(rng, { leaves: 130, length: 0.075, width: 0.06 }) });
  const needles = plantMaterial({ sway: 0.012 });
  const petals = plantMaterial({ sway: 0.16, greenStems: true });

  const free = (x, z, margin) =>
    pathDistance(x, z) > 1.2 + margin &&
    riverDistance(x, z) > 0.8 + margin &&
    Object.values(PLACES).every((p) => p === PLACES.montanha || Math.hypot(x - p.x, z - p.z) > Math.min(p.r, 11) + margin);

  /** Espalha pontos numa grelha irregular e fica com os que `accept` aceitar. */
  const scatter = (spacing, accept, area = { x: 0, z: 0, r: WORLD_SIZE / 2 - 8 }) => {
    const spots = [];
    for (let gx = area.x - area.r; gx < area.x + area.r; gx += spacing) {
      for (let gz = area.z - area.r; gz < area.z + area.r; gz += spacing) {
        const x = gx + rng() * spacing;
        const z = gz + rng() * spacing;
        const spot = { x, z, y: groundHeightAt(x, z), s: 0.8 + rng() * 0.45, turn: rng() * Math.PI * 2 };
        if (spot.y > 0 && accept(spot)) spots.push(spot);
      }
    }
    return spots;
  };

  const canopies = [];
  let share = 1;
  const dummy = new THREE.Object3D();
  const shades = []; // sombras de que se prescinde nos gráficos rápidos
  const small = []; // plantas miúdas, que ao longe nem se veem
  const plant = (geometry, material, spots, { colors = null, shadow = true, sink = 0.08, reach = Infinity, light = false, when = null, into = group, keep = null } = {}) => {
    // Por zonas, para não se desenhar o que está fora da vista.
    // O que só se vê de perto vai em zonas mais pequenas, para aparecer menos de cada vez.
    const size = reach < Infinity ? FINE_ZONE : ZONE;
    const zones = new Map();
    for (const spot of spots) {
      const id = `${Math.floor(spot.x / size)},${Math.floor(spot.z / size)}`;
      if (!zones.has(id)) zones.set(id, []);
      zones.get(id).push(spot);
    }
    const shade = new THREE.Color();
    for (const members of zones.values()) {
      const mesh = new THREE.InstancedMesh(geometry, material, members.length);
      members.forEach((spot, i) => {
        dummy.position.set(spot.x, spot.y - sink, spot.z);
        dummy.rotation.set(0, spot.turn, 0);
        dummy.scale.setScalar(spot.s);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        keep?.push({ mesh, i, spot, sink });
        if (colors) {
          const pick = Math.floor(rng() * colors.length);
          mesh.setColorAt(i, shade.copy(colors[pick]).lerp(colors[(pick + 1) % colors.length], rng() * 0.5));
        }
      });
      mesh.castShadow = shadow;
      mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      if (reach < Infinity) small.push({ mesh, reach, when, sphere: mesh.boundingSphere });
      if (light) shades.push(mesh);
      into.add(mesh);
    }
  };

  /** Uma planta feita de uma ou mais malhas: devolve a função que a planta nos sítios dados. */
  const kind = (...parts) => (spots, extra = {}) => {
    for (const [geometry, material, options] of parts) plant(geometry, material, spots, { ...options, ...extra });
  };

  const trunk = (...args) => merge([
    limb([[0, -0.2, 0], [0.08, 1, 0.04], [-0.05, 2.1, 0.02], [0.05, 3.2, 0]], 0.24, 0.12, ...args),
    limb([[0, 1.5, 0], [0.5, 2.1, 0.15], [0.95, 2.8, 0.2]], 0.1, 0.05, ...args),
    limb([[0, 1.7, 0], [-0.5, 2.3, -0.25], [-0.8, 2.9, -0.4]], 0.1, 0.05, ...args),
  ]);
  const roundBlobs = [[0, 3.7, 0, 1.35], [1, 3.1, 0.2, 0.95], [-0.95, 3.2, -0.35, 1], [0.1, 3.0, 0.95, 0.9], [0.05, 3.1, -1, 0.85]];
  const wideBlobs = [[0, 3.5, 0, 1.2], [1.35, 3.1, 0.3, 0.95], [-1.3, 3.15, -0.4, 1], [0.2, 2.95, 1.2, 0.85], [-0.1, 3.0, -1.25, 0.85]];

  const treeSpot = (biomes) => (spot) =>
    spot.y > 1.9 && spot.y < 16 && slopeAt(spot.x, spot.z) < 0.7 && biomes.includes(biomeAt(spot.x, spot.z)) && free(spot.x, spot.z, 1.6);
  const block = (spots, radius) => {
    for (const spot of spots) colliders.push({ x: spot.x, z: spot.z, r: radius * spot.s });
    return spots;
  };

  const oaks = block(scatter(9.5, (s) => treeSpot(['prado', 'montanha'])(s) && rng() < 0.62), 0.42);
  const growOaks = kind([trunk('#6b4a35', '#94694a'), wood], [canopy(rng, canopies, roundBlobs, 150, 1.15), changing, { colors: palette('#6fb03f', '#4f9a3f', '#8cc24a', '#5ba84c') }]);
  growOaks(oaks);

  const cherries = block(scatter(6.6, (s) => treeSpot(['cerejeiras'])(s) && rng() < 0.85, BIOMES.cerejeiras), 0.42);
  const growCherries = kind([trunk('#5a3c3c', '#80585a'), wood], [canopy(rng, canopies, wideBlobs, 170, 1.05), blossom, { colors: palette('#ffb3cf', '#ff9cc2', '#ffd2e2', '#fbe3ec') }]);
  growCherries(cherries);

  const maples = block(scatter(6.8, (s) => treeSpot(['outono'])(s) && rng() < 0.85, BIOMES.outono), 0.42);
  plant(trunk('#5f4636', '#8a6a50'), wood, maples);
  plant(canopy(rng, canopies, roundBlobs, 150, 1.15), leaves, maples, { colors: palette('#f08a2c', '#e2562b', '#f7b733', '#cc3f33') });

  const pines = block(
    scatter(4.9, (s) => (treeSpot(['pinhal'])(s) && rng() < 0.85) || (treeSpot(['montanha'])(s) && rng() < 0.16)).map((s) => ({ ...s, s: s.s * 1.35 })),
    0.34,
  );
  const growPines = kind([limb([[0, -0.2, 0], [0, 1.2, 0], [0, 2.6, 0]], 0.2, 0.12, '#553a2c', '#7a543c'), wood], [pineCrown(rng), needles, { colors: palette('#ffffff', '#d8f0d0', '#c5e6dc') }]);
  growPines(pines);

  const palms = block(
    scatter(8, (s) => s.y > 0.9 && s.y < 1.9 && s.z > 30 && slopeAt(s.x, s.z) < 0.5 && free(s.x, s.z, 2) && riverDistance(s.x, s.z) > 8 && rng() < 0.6),
    0.3,
  );
  const growPalms = kind([limb([[0, -0.2, 0], [0.05, 1.6, 0], [0.22, 3.2, 0], [0.55, 4.6, 0]], 0.2, 0.12, '#8f6d4b', '#c0996b'), wood], [palmCrown(), needles]);
  growPalms(palms);

  const bushes = scatter(6.4, (s) => s.y > 1.9 && s.y < 13 && slopeAt(s.x, s.z) < 0.8 && biomeAt(s.x, s.z) !== 'alfazema' && free(s.x, s.z, 0.6) && rng() < 0.42);
  const growBushes = kind([canopy(rng, canopies, [[0, 0.45, 0, 0.62], [0.55, 0.32, 0.15, 0.45], [-0.45, 0.34, -0.25, 0.48]], 62, 0.72), changing, {
    light: true,
    colors: palette('#5f9f45', '#7db551', '#4b8a4a'),
  }]);
  growBushes(bushes);

  const rocks = scatter(7, (s) => (slopeAt(s.x, s.z) > 0.6 || rng() < 0.12) && s.y > 0.4 && free(s.x, s.z, 0.4) && rng() < 0.6).map((s) => ({
    ...s,
    s: 0.25 + rng() ** 2 * 1.3,
  }));
  block(rocks.filter((s) => s.s > 0.5), 0.95);
  const half = rocks.length >> 1;
  const growRocks = kind([rockGeometry(rng, '#6f6c78', '#b9b3b0'), wood, { sink: 0.15 }]);
  growRocks(rocks.slice(0, half));
  plant(rockGeometry(rng, '#77706f', '#c4bdb2'), wood, rocks.slice(half), { sink: 0.15 });

  // As flores nascem em manchas, não espalhadas por igual.
  const meadow = (s) => ['prado', 'cerejeiras', 'lagoa'].includes(biomeAt(s.x, s.z)) && s.y > 1.7 && s.y < 11 && slopeAt(s.x, s.z) < 0.6;
  const patchy = (s, phase) => Math.sin(s.x * 0.21 + phase) + Math.sin(s.z * 0.24 - phase * 2) + Math.sin((s.x + s.z) * 0.13 + phase) > 1.05;
  const flowers = [
    [flowerGeometry(8, 0.14), palette('#ffffff', '#fff3d6'), 0.6],
    [flowerGeometry(5, 0.17), palette('#ff6f91', '#ff9671', '#ffc75f'), 2.7],
    [flowerGeometry(6, 0.15), palette('#7fb4ff', '#a99bff', '#d5b3ff'), 4.4],
  ];
  const flowerLook = { shadow: false, sink: 0.02, reach: 55, when: (season) => season.winter < 0.4 };
  for (const [geometry, colors, phase] of flowers) {
    const spots = scatter(1.5, (s) => patchy(s, phase) && meadow(s) && free(s.x, s.z, 0.1) && rng() < 0.75);
    plant(geometry, petals, spots.map((s) => ({ ...s, s: s.s * 1.25 })), { ...flowerLook, colors });
  }

  // Alfazema em filas, à volta do moinho.
  const lavender = [];
  const field = BIOMES.alfazema;
  for (let row = -24; row <= 24; row += 1.5) {
    for (let along = -24; along <= 24; along += 0.62) {
      const x = field.x + row + (rng() - 0.5) * 0.2;
      const z = field.z + along;
      if (Math.hypot(row, along) > 24 || Math.hypot(x - PLACES.moinho.x, z - PLACES.moinho.z) < 8) continue;
      const y = groundHeightAt(x, z);
      if (y < 1.9 || pathDistance(x, z) < 1.7 || slopeAt(x, z) > 0.8) continue;
      lavender.push({ x, y, z, s: 0.95 + rng() * 0.4, turn: rng() * 6 });
    }
  }
  plant(lavenderGeometry(), petals, lavender, { shadow: false, sink: 0.02, reach: 110 });

  // Juncos e nenúfares na lagoa.
  const lake = { ...PLACES.lagoa, r: 20 };
  const reed = merge(
    Array.from({ length: 6 }, (_, i) => {
      const lean = (g) => g.rotateX(0.13).rotateY(i * 1.05).translate(Math.cos(i * 1.05) * 0.1, 0, Math.sin(i * 1.05) * 0.1);
      const h = 1.1 + (i % 3) * 0.25;
      const stem = paint(lean(new THREE.ConeGeometry(0.025, h, 4).translate(0, h / 2, 0)), '#4f8743', '#a4c05a');
      return i % 2 ? stem : merge([stem, paint(lean(new THREE.CapsuleGeometry(0.045, 0.2, 3, 6).translate(0, h * 0.92, 0)), '#7a4d2f')]);
    }),
  );
  plant(reed, petals, scatter(1.3, (s) => s.y > 0.45 && s.y < 1.15 && riverDistance(s.x, s.z) < 4 && pathDistance(s.x, s.z) > 2 && rng() < 0.4, lake), { shadow: false, reach: 70 });
  const pads = scatter(1.8, (s) => riverDistance(s.x, s.z) < -1 && rng() < 0.38, { ...lake, r: 12 });
  const pad = paint(new THREE.CircleGeometry(0.42, 18, 0.25, 5.8).rotateX(-Math.PI / 2), '#4f9d56');
  const lily = merge(
    [0, 1].flatMap((ring) =>
      Array.from({ length: 7 }, (_, i) =>
        paint(new THREE.CircleGeometry(0.1, 6).scale(0.55, 1, 1).translate(0, 0.1, 0).rotateX(ring ? -0.5 : -1.1).rotateY(i * 0.9 + ring * 0.45), '#ffd9ea', ring ? '#fff6fa' : '#ff9ecb'),
      ),
    ),
  );
  const floating = pads.map((s) => ({ ...s, y: 1.04 }));
  plant(merge([pad]), solidDouble(), floating, { shadow: false, sink: 0 });
  plant(lily, solidDouble(), floating.filter((_, i) => i % 3 === 0), { shadow: false, sink: -0.01 });

  // A tua ilha: árvores só à beira, e o meio livre para construir.
  const wildflowers = [];
  {
    const into = { into: homeGroup };
    const area = { x: HOME.x, z: HOME.z, r: HOME.size / 2 - 2 };
    /** Metros para fora do quadrado onde se constrói. */
    const beyond = (s) => Math.max(Math.abs(s.x - HOME.x), Math.abs(s.z - HOME.z)) - HOME.build;
    // A sul fica aberto, para se ver o mar e quem chega de barco.
    const edge = (s, margin) => beyond(s) > margin && s.y > 1.9 && s.z < HOME.z + HOME.build && slopeAt(s.x, s.z) < 0.7;
    const north = (s) => s.z < HOME.z - HOME.build;
    const spread = (spots, gap, taken = []) => spots.filter((s) => {
      if (taken.some((t) => Math.hypot(t.x - s.x, t.z - s.z) < gap)) return false;
      return taken.push(s);
    });
    const taken = [];
    growPines(block(spread(scatter(3.4, (s) => edge(s, 2.2) && north(s) && rng() < 0.75, area).map((s) => ({ ...s, s: s.s * 1.3 })), 2.9, taken), 0.34), into);
    growCherries(block(spread(scatter(5, (s) => edge(s, 2.4) && !north(s) && s.x > HOME.x, area), 4.6, taken), 0.42), into);
    growOaks(block(spread(scatter(5, (s) => edge(s, 2.4) && !north(s) && s.x < HOME.x, area), 4.6, taken), 0.42), into);
    const sand = (s) => s.y > 0.9 && s.y < 1.9 && s.z > HOME.z + 12 && Math.abs(s.x - HOME.x) > 6 && slopeAt(s.x, s.z) < 0.5;
    growPalms(block(spread(scatter(4.5, (s) => sand(s) && rng() < 0.7, area), 5, taken), 0.3), into);
    growBushes(spread(scatter(3, (s) => edge(s, 1) && rng() < 0.5, area), 1.7, taken), into);
    const stones = scatter(5, (s) => beyond(s) > 1 && s.y > 0.3 && s.y < 2.3 && Math.abs(s.x - HOME.x) > 5 && rng() < 0.45, area).map((s) => ({ ...s, s: 0.2 + rng() ** 2 * 0.9 }));
    growRocks(block(spread(stones, 1.6, taken), 0.95), into);
    for (const [geometry, colors, phase] of flowers) {
      const spots = scatter(1.5, (s) => patchy(s, phase) && s.y > 2.2 && slopeAt(s.x, s.z) < 0.6 && rng() < 0.75, area);
      plant(geometry, petals, spots.map((s) => ({ ...s, s: s.s * 1.25 })), { ...flowerLook, ...into, colors, keep: wildflowers });
    }
  }

  /** Esconde as flores da tua ilha onde `covered(x, z)` for verdade; as outras voltam. */
  function clearFlowers(covered) {
    const touched = new Set();
    for (const { mesh, i, spot, sink } of wildflowers) {
      dummy.position.set(spot.x, spot.y - sink, spot.z);
      dummy.rotation.set(0, spot.turn, 0);
      dummy.scale.setScalar(covered(spot.x, spot.z) ? 0 : spot.s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      touched.add(mesh);
    }
    for (const mesh of touched) mesh.instanceMatrix.needsUpdate = true;
  }

  function update(position, season) {
    for (const { mesh, reach, sphere, when } of small) mesh.visible = (!when || when(season)) && sphere.center.distanceTo(position) - sphere.radius < reach * share;
  }

  /** `level` de 0 a 1: quantas folhas e até onde se veem as plantas miúdas. */
  function setDetail(level) {
    share = level;
    for (const mesh of shades) mesh.castShadow = level === 1;
    for (const geometry of canopies) geometry.setDrawRange(0, Math.round((geometry.attributes.position.count / 6) * level) * 6);
  }

  return { group, homeGroup, clearFlowers, update, setDetail, scatter, free, plant, spots: { oaks, pines, cherries, maples, pads: floating } };
}

function solidDouble() {
  const material = solidMaterial();
  material.side = THREE.DoubleSide;
  return material;
}
