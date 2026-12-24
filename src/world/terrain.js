import * as THREE from 'three';
import { BARE, BIOMES, FLAT, FRESH_LEVEL, PATHS, PLACES, RIVER, SEA_LEVEL, WORLD_SIZE } from './layout.js';
import { fadeWithIsland } from './materials.js';
import { clamp01, createNoise, lerp, smoothstep } from './noise.js';

const SEGMENTS = 256;
const CELL = WORLD_SIZE / SEGMENTS;
const HALF = WORLD_SIZE / 2;
const SIDE = SEGMENTS + 1;
const PIECES = 4;

const color = (hex) => new THREE.Color(hex);
const GROUND = {
  prado: color('#7fb544'),
  pradoSeco: color('#a9c254'),
  pinhal: color('#4c7f45'),
  cerejeiras: color('#93c25e'),
  outono: color('#c19a45'),
  alfazema: color('#86ad5c'),
  areia: color('#f0d9a0'),
  areiaMolhada: color('#c9a873'),
  terra: color('#c79c67'),
  rocha: color('#8d8a93'),
  rochaClara: color('#aca6a5'),
  neve: color('#f4f8ff'),
  fundo: color('#5f9a93'),
};

/** Curva suave que passa pelos pontos, partida em segmentos curtos. */
export function sampleCurve(points, step = 1.5) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const count = Math.ceil(curve.getLength() / step);
  return curve.getSpacedPoints(count).map((p) => [p.x, p.z]);
}

const RUN = 8; // troços por caixa

/** Devolve `(x, z) => distância` à mais próxima de várias linhas. Salta as caixas de troços que já estão mais longe do que o melhor. */
export function distanceToLines(lines) {
  const runs = lines.flatMap((line) => {
    const list = [];
    for (let i = 0; i < line.length - 1; i += RUN) {
      const points = line.slice(i, i + RUN + 1);
      const [xs, zs] = [points.map((p) => p[0]), points.map((p) => p[1])];
      list.push({ points, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) });
    }
    return list;
  });
  let last = runs[0]; // pontos seguidos costumam ficar perto do mesmo troço
  return (x, z) => {
    let best = Infinity;
    const visit = ({ points }) => {
      let closer = false;
      for (let i = 1; i < points.length; i++) {
        const [ax, az] = points[i - 1];
        const dx = points[i][0] - ax;
        const dz = points[i][1] - az;
        const t = clamp01(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
        const d = (ax + dx * t - x) ** 2 + (az + dz * t - z) ** 2;
        if (d >= best) continue;
        best = d;
        closer = true;
      }
      return closer;
    };
    const first = last;
    visit(first);
    for (const run of runs) {
      if (run === first) continue;
      const out = Math.max(run.x0 - x, 0, x - run.x1) ** 2 + Math.max(run.z0 - z, 0, z - run.z1) ** 2;
      if (out < best && visit(run)) last = run;
    }
    return Math.sqrt(best);
  };
}

export function createTerrain(seed) {
  const { noise, fbm } = createNoise(seed);
  const river = sampleCurve(RIVER);
  const toRiver = distanceToLines([river]);
  const paths = PATHS.map((points) => sampleCurve(points));
  const near = (place, x, z) => Math.hypot(x - place.x, z - place.z);

  const riverDistance = (x, z) =>
    Math.min(toRiver(x, z) - 2.3, near(PLACES.lagoa, x, z) - 13, near(PLACES.cascata, x, z) - 4);
  const pathDistance = distanceToLines(paths);

  function shape(x, z) {
    const angle = Math.atan2(z, x);
    const coast = 104 * (1 + 0.1 * noise(Math.cos(angle) * 2.2 + 5, Math.sin(angle) * 2.2) + 0.03 * noise(x * 0.09, z * 0.09));
    const reach = Math.hypot(x, z) / coast;
    // A sul a areia desce devagar; no resto da costa a descida é mais rápida.
    const beach = smoothstep(0.35, 0.9, Math.sin(angle));
    const land = smoothstep(1.04, lerp(0.86, 0.68, beach), reach);
    let h = -7 + land * 9.6 + fbm(x * 0.025, z * 0.025) * 2.6 * land;
    if (reach < 0.68) h = Math.max(h, 1.7);

    const mountain = clamp01(1 - near(PLACES.montanha, x, z) / PLACES.montanha.r);
    if (mountain > 0) {
      const ridge = 1 - Math.abs(fbm(x * 0.06 + 3, z * 0.06, 4)) * 2;
      h += Math.pow(mountain, 1.55) * (24 + ridge * 11);
    }
    h += 6 * smoothstep(PLACES.moinho.r, 4, near(PLACES.moinho, x, z));
    h += 5.5 * smoothstep(PLACES.farol.r, 6, near(PLACES.farol, x, z));
    for (const [place, level] of FLAT) h = lerp(h, level, smoothstep(place.r + 5, place.r - 1, near(place, x, z)));

    const water = riverDistance(x, z);
    // O fundo fica acima do mar, senão via-se a água do mar por baixo da do rio.
    return Math.min(h, lerp(0.15, h, smoothstep(-0.5, 4.5, water)));
  }

  const heights = new Float32Array(SIDE * SIDE);
  for (let iz = 0; iz < SIDE; iz++) {
    for (let ix = 0; ix < SIDE; ix++) heights[iz * SIDE + ix] = shape(ix * CELL - HALF, iz * CELL - HALF);
  }

  /** Altura do chão, exatamente em cima dos triângulos desenhados. */
  function groundHeightAt(x, z) {
    const gx = Math.min(SEGMENTS - 1e-6, Math.max(0, (x + HALF) / CELL));
    const gz = Math.min(SEGMENTS - 1e-6, Math.max(0, (z + HALF) / CELL));
    const ix = Math.floor(gx);
    const iz = Math.floor(gz);
    const fx = gx - ix;
    const fz = gz - iz;
    const i = iz * SIDE + ix;
    const a = heights[i];
    const b = heights[i + 1];
    const c = heights[i + SIDE];
    const d = heights[i + SIDE + 1];
    return fx + fz <= 1 ? a + (b - a) * fx + (c - a) * fz : d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
  }

  /** 0 é plano; 1 são 45 graus. */
  function slopeAt(x, z) {
    const dx = groundHeightAt(x + 0.7, z) - groundHeightAt(x - 0.7, z);
    const dz = groundHeightAt(x, z + 0.7) - groundHeightAt(x, z - 0.7);
    return Math.hypot(dx, dz) / 1.4;
  }

  const biomeWeight = (name, x, z) => {
    const b = BIOMES[name];
    return smoothstep(b.r, b.r * 0.62, near(b, x, z) + noise(x * 0.12, z * 0.12) * 4);
  };

  function biomeAt(x, z) {
    const h = groundHeightAt(x, z);
    if (h < SEA_LEVEL) return 'mar';
    if (riverDistance(x, z) < 3) return 'lagoa';
    if (near(PLACES.montanha, x, z) < 30 && h > 6) return 'montanha';
    if (h < 1.5) return 'praia';
    return Object.keys(BIOMES).find((name) => biomeWeight(name, x, z) > 0.5) ?? 'prado';
  }

  // O mapa e os bichos perguntam isto muitas vezes, por isso fica calculado.
  const fresh = new Uint8Array(SIDE * SIDE);
  for (let iz = 0; iz < SIDE; iz++) {
    for (let ix = 0; ix < SIDE; ix++) fresh[iz * SIDE + ix] = riverDistance(ix * CELL - HALF, iz * CELL - HALF) < 5 ? 1 : 0;
  }

  /** Nível a que está (ou estaria) a água neste ponto. */
  function surfaceAt(x, z) {
    const ix = Math.round((x + HALF) / CELL);
    const iz = Math.round((z + HALF) / CELL);
    if (ix < 0 || iz < 0 || ix >= SIDE || iz >= SIDE) return SEA_LEVEL;
    return fresh[iz * SIDE + ix] ? FRESH_LEVEL : SEA_LEVEL;
  }

  /** Nível da água por cima deste ponto, ou null se for terra seca. */
  function waterLevelAt(x, z) {
    const level = surfaceAt(x, z);
    return groundHeightAt(x, z) < level ? level : null;
  }

  // Cor do chão e quanta relva nasce em cada ponto.
  const tint = new Float32Array(SIDE * SIDE * 4);
  const mixed = new THREE.Color();
  for (let iz = 0; iz < SIDE; iz++) {
    for (let ix = 0; ix < SIDE; ix++) {
      const x = ix * CELL - HALF;
      const z = iz * CELL - HALF;
      const i = iz * SIDE + ix;
      const h = heights[i];
      const slope = slopeAt(x, z);
      const patch = noise(x * 0.16, z * 0.16);
      mixed.copy(GROUND.prado).lerp(GROUND.pradoSeco, smoothstep(-0.3, 0.9, fbm(x * 0.05, z * 0.05) * 2));
      for (const name of Object.keys(BIOMES)) mixed.lerp(GROUND[name], biomeWeight(name, x, z));
      let grass = 1;

      const water = riverDistance(x, z);
      const inland = smoothstep(3, 6, water);
      const sand = smoothstep(1.9, 1.35, h + patch * 0.25) * lerp(0.75, 1, inland);
      mixed.lerp(GROUND.areia, sand);
      mixed.lerp(GROUND.areiaMolhada, smoothstep(0.35, 0, h - (inland < 0.5 ? FRESH_LEVEL : SEA_LEVEL)) * 0.8);
      mixed.lerp(GROUND.fundo, smoothstep(-0.6, -3, h));
      grass *= 1 - smoothstep(0.1, 0.6, sand);

      const trodden = Math.min(pathDistance(x, z), near(PLACES.praca, x, z) - 5.4);
      const path = smoothstep(1.7, 0.9, trodden + patch * 0.4) * (h > 0.4 ? 1 : 0);
      mixed.lerp(GROUND.terra, path * 0.9);
      grass *= 1 - path;
      if (BARE.some(([bx, bz, hw, hd]) => Math.abs(x - bx) < hw + 0.6 && Math.abs(z - bz) < hd + 0.6)) grass = 0;

      const rock = smoothstep(0.75, 1.15, slope + patch * 0.12) * (h > 1.2 ? 1 : 0);
      mixed.lerp(patch > 0 ? GROUND.rocha : GROUND.rochaClara, rock);
      const snow = smoothstep(17, 21, h + patch * 2) * smoothstep(2.4, 1.4, slope);
      mixed.lerp(GROUND.neve, snow);
      grass *= (1 - rock) * (1 - smoothstep(12, 17, h));

      tint.set([mixed.r, mixed.g, mixed.b, clamp01(grass)], i * 4);
    }
  }

  const half = (data) => Uint16Array.from(data, (v) => THREE.DataUtils.toHalfFloat(v));
  const makeTexture = (data, format) => {
    const texture = new THREE.DataTexture(half(data), SIDE, SIDE, format, THREE.HalfFloatType);
    texture.minFilter = texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return texture;
  };
  const heightTexture = makeTexture(heights, THREE.RedFormat);
  const tintTexture = makeTexture(tint, THREE.RGBAFormat);

  function createMesh() {
    const positions = new Float32Array(SIDE * SIDE * 3);
    const colors = new Float32Array(SIDE * SIDE * 3);
    // Um só relevo, desenhado em pedaços para saltar os que estão fora da vista.
    const pieces = Array.from({ length: PIECES * PIECES }, () => []);
    const coarse = pieces.map(() => []); // um quarto dos triângulos, para os gráficos rápidos
    const size = SEGMENTS / PIECES;
    for (let iz = 0; iz < SIDE; iz++) {
      for (let ix = 0; ix < SIDE; ix++) {
        const i = iz * SIDE + ix;
        positions.set([ix * CELL - HALF, heights[i], iz * CELL - HALF], i * 3);
        colors.set([tint[i * 4], tint[i * 4 + 1], tint[i * 4 + 2]], i * 3);
        if (ix < SEGMENTS && iz < SEGMENTS) {
          const piece = Math.floor(iz / size) * PIECES + Math.floor(ix / size);
          pieces[piece].push(i, i + SIDE, i + 1, i + 1, i + SIDE, i + SIDE + 1);
          if (ix % 2 === 0 && iz % 2 === 0) coarse[piece].push(i, i + SIDE * 2, i + 2, i + 2, i + SIDE * 2, i + SIDE * 2 + 2);
        }
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setIndex(pieces.flat());
    geometry.computeVertexNormals();

    const material = new THREE.MeshLambertMaterial({ vertexColors: true });
    material.onBeforeCompile = (shader) => {
      fadeWithIsland(shader);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vGround;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = position;');
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vGround;
          float gHash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
          float gNoise(vec2 p) {
            vec2 i = floor(p), f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(mix(gHash(i), gHash(i + vec2(1, 0)), f.x), mix(gHash(i + vec2(0, 1)), gHash(i + vec2(1, 1)), f.x), f.y);
          }`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float grain = gNoise(vGround.xz * 1.3 + vGround.y) * 0.6 + gNoise(vGround.xz * 6.0 + vGround.y * 3.0) * 0.4;
          diffuseColor.rgb *= 0.86 + grain * 0.28;
          float green = clamp((diffuseColor.g - max(diffuseColor.r, diffuseColor.b)) * 6.0, 0.0, 1.0);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.7, 1.02, 0.4) * diffuseColor.g, green * uAutumn * 0.6);`,
        );
    };
    const group = new THREE.Group();
    group.name = 'terreno';
    const point = new THREE.Vector3();
    const parts = [];
    pieces.forEach((indices, n) => {
      const part = new THREE.BufferGeometry();
      for (const name of ['position', 'normal', 'color']) part.setAttribute(name, geometry.attributes[name]);
      part.setIndex(indices);
      parts.push({ part, fine: part.index, coarse: new THREE.Uint32BufferAttribute(coarse[n], 1) });
      const box = new THREE.Box3();
      for (const i of indices) box.expandByPoint(point.fromArray(positions, i * 3));
      part.boundingBox = box;
      part.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
      const mesh = new THREE.Mesh(part, material);
      mesh.receiveShadow = true;
      group.add(mesh);
    });
    return {
      group,
      setDetail(fine) {
        for (const piece of parts) piece.part.setIndex(fine ? piece.fine : piece.coarse);
      },
    };
  }

  return {
    river,
    paths,
    heightTexture,
    tintTexture,
    groundHeightAt,
    slopeAt,
    biomeAt,
    waterLevelAt,
    surfaceAt,
    riverDistance,
    pathDistance,
    createMesh,
  };
}
