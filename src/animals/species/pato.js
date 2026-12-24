import { layer, noise, smooth, spot, tint } from '../coats.js';

function coat(ctx, look) {
  const { x, y, z, ny, color, w } = ctx;
  const head = w('head') + w('beak'), wing = w('wing'), leg = w('BL') + w('BR');
  const n = noise(x * 40, y * 40, z * 40);
  color.copy(tint(look.base));
  layer(ctx, look.belly, smooth(0.05, -0.6, ny) * (1 - head - wing));
  if (look.head) layer(ctx, look.head, Math.max(head, w('neck') * smooth(0.2, 0.225, y)));
  if (look.collar) layer(ctx, look.collar, smooth(0.01, 0.006, Math.abs(y - 0.207)) * smooth(0.0, 0.03, z) * (1 - w('wing')));
  if (look.back) layer(ctx, look.back, (1 - head) * smooth(0.12, 0.145, y + n * 0.02) * smooth(0.055, 0.02, z) * (1 - leg));
  layer(ctx, look.wing, wing * (0.65 + 0.35 * smooth(0.45, 0.6, n)));
  layer(ctx, look.wingTip, wing * smooth(-0.035, -0.06, z) * 0.9);
  layer(ctx, look.beak, Math.max(leg * smooth(0.055, 0.047, y), head * smooth(0.005, -0.001, beakDistance(x, y, z))));
  layer(ctx, look.blush, head * 0.6 * Math.max(spot(ctx, 0.056, 0.262, 0.118, 0.018, 0.8), spot(ctx, -0.056, 0.262, 0.118, 0.018, 0.8)));
}

/** Tudo o que sai para a frente da cara é bico. */
function beakDistance(x, y, z) {
  const along = Math.max(0, z - 0.148);
  return 0.148 - z + Math.max(0, Math.hypot(x / 1.25, (y - 0.262) * 1.6) - 0.032) * 1.5 - along * 0.2;
}

export default {
  id: 'pato',
  name: 'Patinho',
  sound: 'Quá, quá!',
  food: 'milho',
  treats: ['peixe', 'biscoito'],
  height: 0.36,
  radius: 0.13,
  cell: 0.0065,
  gait: 'bamboleio',
  walk: 0.45,
  runSpeed: 1.8,
  biped: true,
  swims: true,
  wag: true,
  body: { hipR: 0.072, bellyR: 0.078, run: 0.8 },
  bones: {
    body: [null, 0, 0.13, 0],
    hips: ['body', 0, 0.13, -0.04],
    chest: ['body', 0, 0.14, 0.04],
    neck: ['chest', 0, 0.185, 0.055],
    head: ['neck', 0, 0.235, 0.07],
    beak: ['head', 0, 0.252, 0.14],
    wingL: ['chest', 0.07, 0.165, 0.015],
    tail0: ['hips', 0, 0.155, -0.1],
    BL1: ['hips', 0.035, 0.082, 0],
    BL2: ['BL1', 0.036, 0.05, 0.008],
    BL3: ['BL2', 0.036, 0.014, 0],
  },
  shapes: [
    { bone: 'body', c: [0, 0.13, -0.005], r: [0.079, 0.074, 0.095], k: 0.05, soft: 0.03 },
    { bone: 'hips', c: [0, 0.137, -0.058], r: [0.064, 0.06, 0.058], k: 0.045, soft: 0.03 },
    { bone: 'chest', c: [0, 0.139, 0.045], r: [0.069, 0.069, 0.057], k: 0.045, soft: 0.03 },
    { bone: 'neck', a: [0, 0.17, 0.05], b: [0, 0.24, 0.074], ra: 0.05, rb: 0.048, k: 0.035, soft: 0.02 },
    { bone: 'head', c: [0, 0.279, 0.082], r: [0.076, 0.071, 0.074], k: 0.03 },
    { bone: 'head', c: [0.034, 0.262, 0.1], r: [0.038, 0.034, 0.038], k: 0.03, mirror: true },
    { bone: 'head', a: [0, 0.345, 0.07], b: [0, 0.366, 0.045], ra: 0.012, rb: 0.006, k: 0.018 },
    { bone: 'head', c: [0, 0.264, 0.165], r: [0.033, 0.0125, 0.036], rot: [-0.1, 0, 0], k: 0.012 },
    { bone: 'beak', c: [0, 0.2495, 0.158], r: [0.0265, 0.0075, 0.03], rot: [0.05, 0, 0], k: 0.003 },
    { bone: 'wingL', c: [0.081, 0.138, -0.012], r: [0.017, 0.04, 0.064], rot: [0.32, 0.1, 0.12], k: 0.01, mirror: true },
    { bone: 'tail0', a: [0, 0.155, -0.1], b: [0, 0.186, -0.138], ra: 0.03, rb: 0.009, flat: [1, 1, 1], k: 0.03 },
    { bone: 'BL1', a: [0.035, 0.085, 0], b: [0.036, 0.05, 0.008], ra: 0.022, rb: 0.011, k: 0.02, mirror: true },
    { bone: 'BL2', a: [0.036, 0.05, 0.008], b: [0.036, 0.014, 0], ra: 0.0095, rb: 0.009, k: 0.006, mirror: true },
    { bone: 'BL3', c: [0.038, 0.0085, 0.022], r: [0.026, 0.0088, 0.032], rot: [0, 0.18, 0], k: 0.01, mirror: true },
  ],
  fit: { hat: 0.92, neckMax: 1.12, sleeve: 0.62 },
  face: {
    eye: { at: [0.036, 0.295, 0.14], dir: [0.55, 0.08, 1], w: 0.0195, h: 0.0235, bulge: 0.003 },
    pupil: 1.1,
  },
  coat,
  looks: {
    amarelo: { name: 'Amarelinho', base: '#ffd84d', belly: '#fff0a8', wing: '#f7b92e', wingTip: '#ee9f22', beak: '#ff8a2b', blush: '#ff9a5c', eyes: ['#4a2f28', '#241614'], line: '#6b3a1c' },
    lagoa: { name: 'Lagoa', base: '#cbb79c', belly: '#ece2d0', head: '#2f9a72', collar: '#ffffff', back: '#8b6b52', wing: '#a88a6d', wingTip: '#3f7fd0', beak: '#ffb52e', blush: '#6fcf9c', eyes: ['#3b2a26', '#1d1413'], line: '#3a2c22' },
    branco: { name: 'Branquinho', base: '#fffaf0', belly: '#ffffff', wing: '#f2e8d8', wingTip: '#e6d8c2', beak: '#ffa03a', blush: '#ffb3a1', eyes: ['#3e6fb5', '#1f3d70'], line: '#7a5236' },
    pessego: { name: 'Pêssego', base: '#ffc3a0', belly: '#ffe9da', wing: '#fba582', wingTip: '#ee8566', beak: '#f7a02f', blush: '#ff8f7a', eyes: ['#5b3430', '#2c1917'], line: '#74402f' },
    ceu: { name: 'Céu', base: '#a9d6ec', belly: '#e9f7fc', wing: '#83bfdf', wingTip: '#4f93c4', beak: '#ffb13b', blush: '#f7a6b0', eyes: ['#2f4a6d', '#172739'], line: '#355069' },
  },
};
