import { layer, noise, smooth, spot, tint } from '../coats.js';
import { legBones, legShapes } from './common.js';

const legs = legBones({ x: 0.056, front: 0.075, back: -0.085, hip: 0.14, ankle: 0.028, knee: 0.024 });

/** Caracóis de lã espalhados por uma elipse, como um pompom. */
function curls(bone, [cx, cy, cz], [rx, ry, rz], n, size, keep = () => true) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996;
    const p = [Math.cos(a) * r, y, Math.sin(a) * r];
    if (!keep(...p)) continue;
    const s = size * (0.9 + 0.2 * ((i * 0.618) % 1));
    out.push({ bone, c: [cx + p[0] * rx, cy + p[1] * ry, cz + p[2] * rz], r: [s, s, s], k: 0.012, soft: 0.03 });
  }
  return out;
}

function coat(ctx, look) {
  const { x, y, z, color, w } = ctx;
  const head = w('head'), ear = w('ear'), limb = w('FL') + w('FR') + w('BL') + w('BR');
  color.copy(tint(look.wool));
  layer(ctx, look.woolShade, 0.6 * smooth(0.45, 0.75, noise(x * 48, y * 48, z * 48)));
  // A cara e as patas não têm lã.
  const cap = smooth(0.372, 0.362, y - Math.max(0, 0.2 - z) * 0.45);
  const face = head * cap * smooth(0.142, 0.158, z + Math.max(0, 0.3 - y) * 0.2);
  layer(ctx, look.face, Math.max(face, ear, limb * smooth(0.098, 0.088, y)));
  layer(ctx, look.muzzle, head * spot(ctx, 0, 0.278, 0.27, 0.05, 0.35));
  layer(ctx, look.hoof, limb * smooth(0.026, 0.021, y));
  layer(ctx, look.ear, smooth(0.003, -0.002, ctx.cut('orelha')));
  layer(ctx, look.blush, head * 0.6 * Math.max(spot(ctx, 0.066, 0.292, 0.222, 0.02, 0.8), spot(ctx, -0.066, 0.292, 0.222, 0.02, 0.8)));
}

export default {
  id: 'ovelha',
  name: 'Ovelhinha',
  sound: 'Mé-é-é!',
  food: 'flor',
  treats: ['cenoura', 'maca', 'biscoito'],
  height: 0.46,
  radius: 0.18,
  cell: 0.008,
  fuzz: 0.5,
  gait: 'quatro',
  walk: 0.5,
  runSpeed: 2.4,
  earBack: 0.3,
  earDrop: 0.4,
  fit: { hatZ: 0.17, neckMax: 1.3, sleeve: 0.55 },
  body: { hipR: 0.105, bellyR: 0.112, run: 0.9, sitTilt: 0.5 },
  bones: {
    body: [null, 0, 0.196, 0],
    hips: ['body', 0, 0.195, -0.075],
    chest: ['body', 0, 0.2, 0.062],
    neck: ['chest', 0, 0.248, 0.105],
    head: ['neck', 0, 0.282, 0.13],
    earL: ['head', 0.08, 0.338, 0.15],
    tail0: ['hips', 0, 0.22, -0.16],
    ...legs,
  },
  shapes: [
    { bone: 'body', c: [0, 0.195, 0], r: [0.096, 0.09, 0.115], k: 0.04, soft: 0.03 },
    { bone: 'hips', c: [0, 0.195, -0.08], r: [0.09, 0.088, 0.07], k: 0.04, soft: 0.03 },
    { bone: 'chest', c: [0, 0.2, 0.072], r: [0.088, 0.088, 0.064], k: 0.04, soft: 0.03 },
    ...curls('body', [0, 0.196, 0], [0.098, 0.092, 0.12], 46, 0.032, (x, y, z) => Math.abs(z) < 0.62),
    ...curls('hips', [0, 0.196, -0.055], [0.093, 0.09, 0.1], 46, 0.032, (x, y, z) => z < -0.25),
    ...curls('chest', [0, 0.2, 0.05], [0.09, 0.09, 0.09], 40, 0.031, (x, y, z) => z > 0.2),
    { bone: 'neck', a: [0, 0.23, 0.09], b: [0, 0.3, 0.14], ra: 0.066, rb: 0.062, k: 0.03, soft: 0.02 },
    { bone: 'head', c: [0, 0.325, 0.168], r: [0.084, 0.082, 0.082], k: 0.026 },
    { bone: 'head', c: [0, 0.292, 0.218], r: [0.05, 0.043, 0.052], k: 0.035 },
    ...curls('head', [0, 0.372, 0.142], [0.066, 0.034, 0.062], 22, 0.026, (x, y) => y > -0.35),
    { bone: 'earL', c: [0.112, 0.33, 0.146], r: [0.043, 0.02, 0.025], rot: [0.2, 0.15, -0.35], k: 0.016, mirror: true },
    { bone: 'earL', tag: 'orelha', cut: true, c: [0.118, 0.327, 0.168], r: [0.028, 0.011, 0.011], rot: [0.2, 0.15, -0.35], k: 0.006, mirror: true },
    { bone: 'tail0', c: [0, 0.215, -0.19], r: [0.034, 0.038, 0.032], k: 0.012 },
    ...legShapes(legs, { top: 0.034, wrist: 0.021, paw: [0.025, 0.022, 0.027], thigh: [0.036, 0.05, 0.045] }),
  ],
  face: {
    eye: { at: [0.043, 0.334, 0.23], dir: [0.42, 0.08, 1], w: 0.0255, h: 0.03, bulge: 0.0035 },
    pupil: 1.02,
    nose: { at: [0, 0.301, 0.28], r: [0.0115, 0.0075, 0.006] },
    mouth: { at: [0, 0.279, 0.28], dir: [0, -0.2, 1], w: 0.025, h: 0.021 },
  },
  coat,
  looks: {
    nuvem: { name: 'Nuvem', wool: '#fff6e8', woolShade: '#eadccb', face: '#f3cfae', muzzle: '#fbe3cb', hoof: '#6d5148', ear: '#f3a9a0', blush: '#f49a8c', nose: '#d97f80', eyes: ['#7a4d33', '#3b2318'], line: '#6b4236' },
    carvao: { name: 'Fuligem', wool: '#5c566b', woolShade: '#464156', face: '#d8b796', muzzle: '#ecd2b6', hoof: '#362f3b', ear: '#d99a94', blush: '#dd8b80', nose: '#7e4c50', eyes: ['#c98d3e', '#6d4317'], line: '#4a3430' },
    algodao: { name: 'Algodão-doce', wool: '#f9c3d6', woolShade: '#efa7c2', face: '#fff0e2', muzzle: '#fffaf2', hoof: '#a56f7d', ear: '#f6a4b4', blush: '#f78fa6', nose: '#e67a92', eyes: ['#5f92d8', '#2e528f'], line: '#7a4a58' },
    menta: { name: 'Menta', wool: '#c4ead6', woolShade: '#a3d6bf', face: '#fbe9d6', muzzle: '#fff7ec', hoof: '#6d8478', ear: '#f5b0a4', blush: '#f59f90', nose: '#dd8580', eyes: ['#4f8a6c', '#254a38'], line: '#4e6458' },
    lavanda: { name: 'Lavanda', wool: '#d6cbf2', woolShade: '#bcaee0', face: '#f7e2da', muzzle: '#fff4ee', hoof: '#776a94', ear: '#f2acb8', blush: '#f096a8', nose: '#d47d94', eyes: ['#7a62b5', '#3d2f63'], line: '#564a72' },
  },
};
