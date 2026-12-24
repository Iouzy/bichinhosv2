import { layer, noise, smooth, spot, tint } from '../coats.js';

function coat(ctx, look) {
  const { x, y, z, ny, nz, color, w } = ctx;
  const head = w('head') + w('ear'), wing = w('wing'), leg = w('BL') + w('BR');
  const body = Math.max(0, 1 - head - wing - leg);
  color.copy(tint(look.base));
  layer(ctx, look.shade, 0.5 * smooth(0.5, 0.75, noise(x * 45, y * 45, z * 45)));
  // Peito claro com peninhas em V, em filas desencontradas.
  const chest = body * smooth(0.25, 0.55, nz - Math.max(0, ny) * 0.5) * smooth(0.262, 0.245, y);
  layer(ctx, look.belly, chest);
  const row = Math.floor(y / 0.027), u = (((x / 0.034 + (row % 2) * 0.5) % 1) + 1) % 1 - 0.5, v = y / 0.027 - row;
  layer(ctx, look.feather, chest * smooth(0.13, 0.05, Math.abs(v - 0.3 - Math.abs(u) * 0.9)) * smooth(0.36, 0.28, Math.abs(u)));
  // Disco da cara em forma de coração.
  const disc = Math.max(spot(ctx, 0.041, 0.318, 0.128, 0.062, 0.1), spot(ctx, -0.041, 0.318, 0.128, 0.062, 0.1)) * smooth(0.04, 0.06, z);
  layer(ctx, look.disc, head * disc);
  layer(ctx, look.wing, wing * (0.7 + 0.3 * smooth(0.4, 0.6, Math.sin(y * 190 + z * 60))));
  layer(ctx, look.tuft, w('ear') * smooth(0.385, 0.4, y));
  layer(ctx, look.beak, Math.max(leg * smooth(0.04, 0.03, y), head * smooth(0.019, 0.015, Math.hypot(x, (y - 0.292) * 0.75)) * smooth(0.135, 0.139, z)));
  layer(ctx, look.blush, head * 0.55 * Math.max(spot(ctx, 0.077, 0.28, 0.105, 0.018, 0.8), spot(ctx, -0.077, 0.28, 0.105, 0.018, 0.8)));
}

export default {
  id: 'coruja',
  name: 'Corujinha',
  sound: 'Uh-uh!',
  food: 'baga',
  treats: ['cogumelo', 'peixe', 'biscoito'],
  height: 0.42,
  radius: 0.14,
  cell: 0.0068,
  gait: 'bamboleio',
  walk: 0.4,
  runSpeed: 1.7,
  biped: true,
  nocturnal: true,
  earBack: 0.5,
  fit: { upright: true, hatZ: 0.05, neckMax: 1.1, sleeve: 0.62 },
  body: { hipR: 0.088, bellyR: 0.1, run: 0.8 },
  bones: {
    body: [null, 0, 0.15, 0],
    hips: ['body', 0, 0.14, -0.03],
    chest: ['body', 0, 0.175, 0.015],
    neck: ['chest', 0, 0.232, 0.018],
    head: ['neck', 0, 0.265, 0.02],
    earL: ['head', 0.058, 0.372, 0.03],
    wingL: ['chest', 0.085, 0.21, 0],
    tail0: ['hips', 0, 0.1, -0.075],
    BL1: ['hips', 0.04, 0.07, 0.01],
    BL2: ['BL1', 0.041, 0.042, 0.016],
    BL3: ['BL2', 0.041, 0.014, 0.01],
  },
  shapes: [
    { bone: 'body', c: [0, 0.147, 0], r: [0.092, 0.093, 0.083], k: 0.05, soft: 0.03 },
    { bone: 'hips', c: [0, 0.122, -0.012], r: [0.082, 0.07, 0.076], k: 0.05, soft: 0.03 },
    { bone: 'chest', c: [0, 0.19, 0.008], r: [0.087, 0.075, 0.076], k: 0.05, soft: 0.03 },
    { bone: 'neck', a: [0, 0.22, 0.012], b: [0, 0.27, 0.018], ra: 0.076, rb: 0.08, k: 0.03, soft: 0.02 },
    { bone: 'head', c: [0, 0.312, 0.022], r: [0.107, 0.083, 0.086], k: 0.03 },
    { bone: 'head', c: [0.041, 0.316, 0.066], r: [0.053, 0.053, 0.045], k: 0.025, mirror: true },
    { bone: 'head', a: [0, 0.306, 0.118], b: [0, 0.284, 0.138], ra: 0.016, rb: 0.0065, k: 0.008 },
    { bone: 'earL', a: [0.06, 0.362, 0.032], b: [0.084, 0.418, 0.028], ra: 0.026, rb: 0.006, flat: [1, 1, 0.6], k: 0.022, mirror: true },
    { bone: 'wingL', c: [0.095, 0.158, -0.008], r: [0.018, 0.067, 0.052], rot: [0.12, 0, 0.12], k: 0.012, mirror: true },
    { bone: 'tail0', a: [0, 0.1, -0.07], b: [0, 0.066, -0.112], ra: 0.032, rb: 0.018, flat: [1, 1, 1], k: 0.025 },
    { bone: 'BL1', a: [0.04, 0.072, 0.01], b: [0.041, 0.04, 0.016], ra: 0.025, rb: 0.015, k: 0.02, mirror: true },
    { bone: 'BL2', a: [0.041, 0.04, 0.016], b: [0.041, 0.014, 0.01], ra: 0.013, rb: 0.012, k: 0.006, mirror: true },
    ...[-0.35, 0, 0.35].map((a) => ({ bone: 'BL3', a: [0.041, 0.011, 0.014], b: [0.041 + Math.sin(a) * 0.034, 0.0095, 0.014 + Math.cos(a) * 0.034], ra: 0.011, rb: 0.0095, k: 0.006, mirror: true })),
    { bone: 'BL3', a: [0.041, 0.011, 0.012], b: [0.041, 0.0095, -0.014], ra: 0.011, rb: 0.009, k: 0.006, mirror: true },
  ],
  face: {
    slit: 0,
    eye: { at: [0.041, 0.32, 0.11], dir: [0.24, 0.02, 1], w: 0.0335, h: 0.0345, bulge: 0.004 },
    pupil: 0.92,
  },
  coat,
  looks: {
    bosque: { name: 'Bosque', base: '#a5764f', shade: '#875a3a', belly: '#f8e6c8', feather: '#c08a58', disc: '#fdf0da', wing: '#855837', tuft: '#6d452c', beak: '#f2a22f', blush: '#f0957c', eyes: ['#ffc83d', '#e88b1e'], line: '#4c2f22' },
    neve: { name: 'Neve', base: '#fbf8f3', shade: '#e3ddd6', belly: '#ffffff', feather: '#b9b2b4', disc: '#ffffff', wing: '#e8e2dc', tuft: '#a29aa0', beak: '#e8a544', blush: '#f5b2aa', eyes: ['#ffe05a', '#e8a81f'], line: '#5e5058' },
    crepusculo: { name: 'Crepúsculo', base: '#7a74b8', shade: '#5f589e', belly: '#f0e6f7', feather: '#a497d4', disc: '#fbf3fb', wing: '#554e94', tuft: '#423b7c', beak: '#f7a94a', blush: '#e893b6', eyes: ['#7fe0d0', '#2f9c98'], line: '#3a3460' },
    cereja: { name: 'Flor de cerejeira', base: '#eeb0bb', shade: '#dc93a2', belly: '#fff3ee', feather: '#e59aa9', disc: '#fff8f4', wing: '#d07f93', tuft: '#b0607a', beak: '#f2a23a', blush: '#f58c9c', eyes: ['#8fd06a', '#43883c'], line: '#6e3c4c' },
    musgo: { name: 'Musgo', base: '#8d9a66', shade: '#707e4c', belly: '#f4efcf', feather: '#adb77f', disc: '#fbf7e2', wing: '#66743f', tuft: '#4d5a2f', beak: '#eea433', blush: '#ee9d80', eyes: ['#ffb94a', '#d97a1e'], line: '#3c4527' },
  },
};
