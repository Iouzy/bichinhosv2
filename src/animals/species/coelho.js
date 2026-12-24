import { layer, noise, smooth, spot, tint } from '../coats.js';
import { legBones, legShapes } from './common.js';

const legs = legBones({ x: 0.04, front: 0.068, back: -0.062, hip: 0.105, ankle: 0.024, knee: 0.034 });

function coat(ctx, look) {
  const { x, y, z, ny, nz, color, w } = ctx;
  const ears = w('ear'), head = w('head') + ears, limb = w('FL') + w('FR') + w('BL') + w('BR'), tail = w('tail');
  const torso = Math.max(0, 1 - head - limb - tail);
  const n = noise(x * 38 + 2, y * 38, z * 38 + 9);
  color.copy(tint(look.base));
  layer(ctx, look.shade, 0.5 * smooth(0.1, 0.95, ny) * (1 - ears));
  if (look.patches) layer(ctx, look.patches, smooth(0.55, 0.59, noise(x * 12 + look.patchSeed, y * 11, z * 12 + 5)) * (1 - ears) + ears * smooth(0.4, 0.44, y + n * 0.02));
  if (look.tips) layer(ctx, look.tips, ears * smooth(0.43, 0.49, y + n * 0.015) + head * 0.8 * spot(ctx, 0, 0.255, 0.21, 0.035, 0.6));
  if (look.white) {
    const belly = smooth(-0.15, -0.55, ny) * torso;
    const bib = smooth(0.3, 0.75, nz) * smooth(0.06, 0.09, z) * smooth(0.205, 0.17, y) * torso;
    const muzzle = head * Math.max(spot(ctx, 0, 0.228, 0.205, 0.047, 0.25), spot(ctx, 0, 0.3, 0.19, 0.016, 0.7));
    const socks = limb * smooth(0.034 + 0.01 * n, 0.024 + 0.01 * n, y);
    layer(ctx, look.white, Math.max(belly, bib, muzzle, socks, tail));
  }
  layer(ctx, look.ear, ears * smooth(0.003, -0.002, ctx.cut('orelha')) * 0.95);
  layer(ctx, look.blush, head * 0.55 * Math.max(spot(ctx, 0.068, 0.232, 0.165, 0.021, 0.8), spot(ctx, -0.068, 0.232, 0.165, 0.021, 0.8)));
}

export default {
  id: 'coelho',
  name: 'Coelho',
  sound: 'Fnif, fnif!',
  food: 'cenoura',
  treats: ['baga', 'flor', 'biscoito'],
  height: 0.5,
  radius: 0.14,
  gait: 'saltos',
  walk: 0.6,
  runSpeed: 3,
  tailSway: 0.3,
  earBack: 0.95,
  earDrop: 0.2,
  body: { hipR: 0.082, bellyR: 0.078, run: 1, sitTilt: 0.5 },
  bones: {
    body: [null, 0, 0.135, 0],
    hips: ['body', 0, 0.135, -0.055],
    chest: ['body', 0, 0.142, 0.048],
    neck: ['chest', 0, 0.178, 0.076],
    head: ['neck', 0, 0.21, 0.092],
    earL: ['head', 0.034, 0.318, 0.082],
    ear2L: ['earL', 0.045, 0.415, 0.068],
    tail0: ['hips', 0, 0.15, -0.135],
    ...legs,
  },
  shapes: [
    { bone: 'body', c: [0, 0.136, -0.004], r: [0.073, 0.075, 0.085], k: 0.05, soft: 0.03 },
    { bone: 'hips', c: [0, 0.137, -0.068], r: [0.081, 0.085, 0.078], k: 0.05, soft: 0.03 },
    { bone: 'chest', c: [0, 0.145, 0.055], r: [0.06, 0.068, 0.056], k: 0.05, soft: 0.03 },
    { bone: 'neck', a: [0, 0.165, 0.068], b: [0, 0.215, 0.095], ra: 0.05, rb: 0.052, k: 0.035, soft: 0.02 },
    { bone: 'head', c: [0, 0.258, 0.108], r: [0.09, 0.083, 0.088], k: 0.03 },
    { bone: 'head', c: [0.045, 0.236, 0.128], r: [0.047, 0.041, 0.05], k: 0.035, mirror: true },
    { bone: 'head', c: [0.014, 0.229, 0.18], r: [0.023, 0.02, 0.022], k: 0.022, mirror: true },
    { bone: 'head', c: [0, 0.213, 0.172], r: [0.018, 0.013, 0.018], k: 0.018 },
    { bone: 'earL', a: [0.034, 0.315, 0.084], b: [0.045, 0.415, 0.068], ra: 0.023, rb: 0.032, flat: [1, 1, 0.5], k: 0.02, mirror: true },
    { bone: 'ear2L', a: [0.045, 0.415, 0.068], b: [0.052, 0.487, 0.054], ra: 0.032, rb: 0.017, flat: [1, 1, 0.5], k: 0.01, mirror: true },
    { bone: 'earL', tag: 'orelha', cut: true, a: [0.038, 0.36, 0.099], b: [0.051, 0.482, 0.073], ra: 0.016, rb: 0.009, flat: [1, 1, 0.8], k: 0.012, mirror: true },
    { bone: 'tail0', c: [0, 0.158, -0.152], r: [0.036, 0.036, 0.034], k: 0.012 },
    ...legShapes(legs, { top: 0.027, wrist: 0.0165, paw: [0.021, 0.0165, 0.027], thigh: [0.036, 0.055, 0.055] }),
    { bone: 'BL3', a: [0.052, 0.0165, -0.07], b: [0.056, 0.0155, -0.012], ra: 0.0185, rb: 0.0175, k: 0.012, mirror: true },
  ],
  face: {
    eye: { at: [0.051, 0.262, 0.16], dir: [0.62, 0.06, 1], w: 0.0255, h: 0.0305, bulge: 0.004 },
    pupil: 1.02,
    nose: { at: [0, 0.243, 0.19], r: [0.0085, 0.006, 0.005] },
    mouth: { at: [0, 0.224, 0.19], dir: [0, -0.1, 1], w: 0.022, h: 0.02 },
    whiskers: { at: [0.026, 0.23, 0.19], length: 0.06 },
  },
  coat,
  looks: {
    avela: { name: 'Avelã', base: '#c9986b', shade: '#b17d50', white: '#fff3e2', tips: '#8a5a3c', ear: '#f5b1a6', blush: '#f0907f', nose: '#d9707a', eyes: ['#8a5531', '#4a2a1a'], line: '#5d3527' },
    neve: { name: 'Neve', base: '#fbf6f1', shade: '#efe6e4', ear: '#f9b7bd', blush: '#f9a8ae', nose: '#f08c9c', eyes: ['#6f7fd1', '#3b4596'], line: '#7a5560' },
    ameixa: { name: 'Ameixa', base: '#8f86a8', shade: '#786e95', white: '#f6f1f7', ear: '#efb0bd', blush: '#dd8ba2', nose: '#cf7288', eyes: ['#5b3f6e', '#30203f'], line: '#3f3350' },
    malhado: { name: 'Malhado', base: '#fff8ef', shade: '#f7ead9', patches: '#6d4c41', patchSeed: 14, ear: '#f3ada8', blush: '#f59a94', nose: '#e27e88', eyes: ['#7a4a2c', '#3e2417'], line: '#5d3a33' },
    caramelo: { name: 'Caramelo', base: '#e8a765', shade: '#d28a47', white: '#fff4e2', tips: '#b56a35', ear: '#f8b6a4', blush: '#f38f78', nose: '#d96f72', eyes: ['#4f8f6a', '#255240'], line: '#6b3c28' },
    noite: { name: 'Noite estrelada', base: '#474a68', shade: '#363953', white: '#dfe3f5', ear: '#c99bb8', blush: '#b0709a', nose: '#d58fae', eyes: ['#8fd3f0', '#3a7fb8'], line: '#24243a', whisker: '#e6e8f6' },
  },
};
