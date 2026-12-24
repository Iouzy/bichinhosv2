import * as THREE from 'three';
import { fadeWithIsland } from './materials.js';
import { clamp01 } from './noise.js';

const PIECES = 4;

/**
 * Um quadrado de chão com `size` metros de lado e um ponto por metro, à volta de (`cx`, `cz`).
 * `shape(x, z)` dá a altura; `paint(cor, { x, z, h, slope })` pinta o ponto e devolve quanta relva lá nasce, de 0 a 1.
 */
export function createRelief({ size, cx = 0, cz = 0, shape, paint }) {
  const SIDE = size + 1;
  const [x0, z0] = [cx - size / 2, cz - size / 2];
  const heights = new Float32Array(SIDE * SIDE);
  for (let iz = 0; iz < SIDE; iz++) {
    for (let ix = 0; ix < SIDE; ix++) heights[iz * SIDE + ix] = shape(ix + x0, iz + z0);
  }

  /** Altura do chão, exatamente em cima dos triângulos desenhados. */
  function groundHeightAt(x, z) {
    const gx = Math.min(size - 1e-6, Math.max(0, x - x0));
    const gz = Math.min(size - 1e-6, Math.max(0, z - z0));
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

  const tint = new Float32Array(SIDE * SIDE * 4);
  const color = new THREE.Color();
  for (let iz = 0; iz < SIDE; iz++) {
    for (let ix = 0; ix < SIDE; ix++) {
      const i = iz * SIDE + ix;
      const [x, z] = [ix + x0, iz + z0];
      const grass = paint(color, { x, z, h: heights[i], slope: slopeAt(x, z) });
      tint.set([color.r, color.g, color.b, clamp01(grass)], i * 4);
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
    const span = size / PIECES;
    for (let iz = 0; iz < SIDE; iz++) {
      for (let ix = 0; ix < SIDE; ix++) {
        const i = iz * SIDE + ix;
        positions.set([ix + x0, heights[i], iz + z0], i * 3);
        colors.set([tint[i * 4], tint[i * 4 + 1], tint[i * 4 + 2]], i * 3);
        if (ix < size && iz < size) {
          const piece = Math.floor(iz / span) * PIECES + Math.floor(ix / span);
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

  /** Tira a relva à volta dos pontos `[x, z]` desta lista e devolve-a a todos os outros. */
  function setBare(points) {
    const { data } = tintTexture.image;
    for (let i = 0; i < SIDE * SIDE; i++) data[i * 4 + 3] = THREE.DataUtils.toHalfFloat(tint[i * 4 + 3]);
    for (const [x, z] of points) {
      const [ix, iz] = [Math.round(x - x0), Math.round(z - z0)];
      if (ix >= 0 && iz >= 0 && ix < SIDE && iz < SIDE) data[(iz * SIDE + ix) * 4 + 3] = 0;
    }
    tintTexture.needsUpdate = true;
  }

  return { size, cx, cz, heightTexture, tintTexture, groundHeightAt, slopeAt, createMesh, setBare };
}
