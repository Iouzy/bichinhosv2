import { layer, smooth, spot, tint } from '../coats.js';
import { legBones, legShapes, tailRig } from './common.js';

const legs = legBones({ x: 0.052, front: 0.1, back: -0.105, hip: 0.098, ankle: 0.021, knee: 0.024 });
const tail = tailRig([[0.12, -0.17, 0.042], [0.102, -0.235, 0.036], [0.085, -0.3, 0.029], [0.078, -0.36, 0.021], [0.082, -0.41, 0.011]]);

function coat(ctx, look) {
  const { x, y, z, ny, nz, color, w } = ctx;
  const head = w('head'), ear = w('ear'), limb = w('FL') + w('FR') + w('BL') + w('BR'), tailW = w('tail');
  const torso = Math.max(0, 1 - head - ear - limb - tailW);
  color.copy(tint(look.base));
  layer(ctx, look.shade, 0.6 * smooth(0.2, 0.95, ny) * (torso + tailW + head * 0.4));
  layer(ctx, look.belly, torso * Math.max(smooth(-0.1, -0.55, ny), smooth(0.35, 0.7, nz) * smooth(0.1, 0.13, z)));
  layer(ctx, look.belly, head * smooth(0.253, 0.241, y - Math.max(0, z - 0.2) * 0.42) * smooth(0.12, 0.165, z));
  layer(ctx, look.shade, limb * smooth(0.035, 0.02, y) * 0.9);
  layer(ctx, look.shade, tailW * smooth(-0.3, -0.38, z));
  layer(ctx, look.ear, smooth(0.003, -0.002, ctx.cut('orelha')));
  layer(ctx, look.blush, head * 0.5 * Math.max(spot(ctx, 0.078, 0.232, 0.222, 0.021, 0.8), spot(ctx, -0.078, 0.232, 0.222, 0.021, 0.8)));
}

export default {
  id: 'lontra',
  name: 'Lontra',
  sound: 'Uíc, uíc!',
  food: 'peixe',
  treats: ['concha', 'biscoito'],
  height: 0.36,
  radius: 0.17,
  gait: 'quatro',
  walk: 0.6,
  runSpeed: 2.6,
  swims: true,
  earBack: 0.3,
  fit: { hatZ: 0.165 },
  body: { hipR: 0.07, bellyR: 0.074, run: 0.8, sitTilt: 0.62, tailFlat: 0.02 },
  bones: {
    body: [null, 0, 0.128, 0],
    hips: ['body', 0, 0.126, -0.095],
    chest: ['body', 0, 0.134, 0.08],
    neck: ['chest', 0, 0.175, 0.122],
    head: ['neck', 0, 0.21, 0.145],
    earL: ['head', 0.078, 0.308, 0.145],
    ...legs, ...tail.bones,
  },
  shapes: [
    { bone: 'body', c: [0, 0.124, 0], r: [0.071, 0.069, 0.12], k: 0.05, soft: 0.03 },
    { bone: 'hips', c: [0, 0.122, -0.108], r: [0.069, 0.068, 0.08], k: 0.05, soft: 0.03 },
    { bone: 'chest', c: [0, 0.134, 0.09], r: [0.066, 0.07, 0.07], k: 0.05, soft: 0.03 },
    { bone: 'neck', a: [0, 0.16, 0.11], b: [0, 0.22, 0.15], ra: 0.062, rb: 0.064, k: 0.04, soft: 0.02 },
    { bone: 'head', c: [0, 0.262, 0.165], r: [0.097, 0.077, 0.086], k: 0.03 },
    { bone: 'head', c: [0.044, 0.234, 0.19], r: [0.05, 0.038, 0.052], k: 0.035, mirror: true },
    { bone: 'head', c: [0.021, 0.235, 0.243], r: [0.031, 0.025, 0.026], k: 0.02, mirror: true },
    { bone: 'head', c: [0, 0.216, 0.228], r: [0.024, 0.014, 0.024], k: 0.018 },
    { bone: 'earL', c: [0.083, 0.311, 0.146], r: [0.02, 0.02, 0.012], rot: [0, 0.3, -0.5], k: 0.01, mirror: true },
    { bone: 'earL', tag: 'orelha', cut: true, c: [0.087, 0.313, 0.158], r: [0.011, 0.011, 0.008], k: 0.005, mirror: true },
    ...legShapes(legs, { top: 0.032, wrist: 0.0195, paw: [0.0265, 0.0155, 0.034], thigh: [0.035, 0.044, 0.046] }),
    ...tail.shapes,
  ],
  face: {
    eye: { at: [0.045, 0.274, 0.24], dir: [0.36, 0.1, 1], w: 0.0225, h: 0.026, bulge: 0.0035 },
    pupil: 1.12,
    nose: { at: [0, 0.254, 0.27], r: [0.016, 0.0105, 0.008] },
    mouth: { at: [0, 0.228, 0.27], dir: [0, -0.15, 1], w: 0.033, h: 0.023 },
    whiskers: { at: [0.038, 0.234, 0.26], length: 0.062, spread: 0.2 },
  },
  coat,
  looks: {
    rio: { name: 'Rio', base: '#8d6549', shade: '#6d4b38', belly: '#f0d9b8', ear: '#d99a86', blush: '#e78f78', nose: '#3b2a2e', eyes: ['#4d3226', '#251712'], line: '#4d2f28' },
    mel: { name: 'Mel', base: '#d9a066', shade: '#bb7f48', belly: '#fff0d6', ear: '#eeaa94', blush: '#f29580', nose: '#5a3a38', eyes: ['#6b432b', '#352016'], line: '#683f2f' },
    prata: { name: 'Prata', base: '#8c93a6', shade: '#6d7489', belly: '#eef0f5', ear: '#d6a0ac', blush: '#dd8f9f', nose: '#2f3040', eyes: ['#3e4c66', '#1e2636'], line: '#3d4052' },
    chocolate: { name: 'Chocolate', base: '#5a4038', shade: '#432e29', belly: '#e3bf98', ear: '#c08474', blush: '#cf7a6a', nose: '#1f1719', eyes: ['#9a6a35', '#4c3115'], line: '#2f1f1d' },
    neve: { name: 'Neve', base: '#f6efe6', shade: '#e0d5cb', belly: '#ffffff', ear: '#f3b3aa', blush: '#f7a49c', nose: '#8a5560', eyes: ['#5aa0c8', '#27597c'], line: '#6b5450' },
  },
};
