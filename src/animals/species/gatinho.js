import { layer, noise, smooth, spot, tint } from '../coats.js';
import { legBones, legShapes, tailRig } from './common.js';

const legs = legBones({ x: 0.05, front: 0.078, back: -0.088, hip: 0.145, ankle: 0.03 });
const tail = tailRig([[0.19, -0.14, 0.022], [0.212, -0.188, 0.021], [0.252, -0.222, 0.022], [0.302, -0.234, 0.024], [0.35, -0.225, 0.025], [0.388, -0.2, 0.021]]);

function coat(ctx, look) {
  const { x, y, z, nx, ny, nz, color, w } = ctx;
  const head = w('head') + w('ear'), limb = w('FL') + w('FR') + w('BL') + w('BR'), tailW = w('tail');
  const torso = Math.max(0, 1 - head - limb - tailW);
  const n = noise(x * 34 + 7, y * 34, z * 34 + 3);
  color.copy(tint(look.base));
  layer(ctx, look.shade, 0.55 * smooth(0.1, 0.9, ny) * (torso + head * 0.4));

  if (look.stripes) {
    const wob = (n - 0.5) * 1.6;
    const flank = smooth(0.62, 0.86, Math.sin(z * 118 + wob + Math.abs(x) * 26)) * smooth(0.15, 0.2, y) * torso;
    const legRings = smooth(0.6, 0.9, Math.sin(y * 150 + wob)) * smooth(0.055, 0.075, y) * limb * smooth(-0.3, 0.4, Math.abs(nx));
    const crown = head * smooth(0.352, 0.375, y) * (
      smooth(0.0075, 0.0035, Math.abs(x)) + smooth(0.0065, 0.003, Math.abs(Math.abs(x) - 0.026 - (y - 0.36) * 0.25)) * smooth(0.075, 0.12, z));
    const cheek = head * smooth(0.075, 0.09, Math.abs(x)) * smooth(0.55, 0.85, Math.sin(y * 170 + 1.2)) * smooth(0.345, 0.325, y) * smooth(0.25, 0.27, y);
    layer(ctx, look.stripes, Math.min(1, flank + legRings + crown + cheek * 0.8) * 0.85);
    const along = Math.atan2(z + 0.12, y - 0.24);
    layer(ctx, look.stripes, tailW * smooth(0.35, 0.8, Math.sin(along * 15 + 1)) * 0.85);
  }
  if (look.patches) {
    const m = noise(x * 13 + (look.patchSeed ?? 0), y * 11 + 4, z * 12);
    const cut = 0.56 + 0.12 * limb;
    layer(ctx, look.patches[0], smooth(cut, cut + 0.035, m));
    if (look.patches[1]) layer(ctx, look.patches[1], smooth(0.6, 0.635, noise(x * 12 + 31, y * 12, z * 11 + (look.patchSeed ?? 0))));
  }
  if (look.points) {
    layer(ctx, look.points, 0.9 * Math.max(w('ear') * 1.4 - 0.2, tailW, limb * smooth(0.1, 0.03, y), head * spot(ctx, 0, 0.29, 0.25, 0.062, 0.5)));
  }
  if (look.white) {
    const muzzle = Math.max(spot(ctx, 0, 0.268, 0.258, 0.058, 0.2), smooth(0.02, 0.006, Math.abs(x) + Math.max(0, y - 0.3) * 0.25) * smooth(0.36, 0.33, y) * smooth(0.18, 0.2, z)) * head;
    const bib = smooth(0.1, 0.5, nz - ny * 0.7) * smooth(0.075, 0.1, z) * smooth(0.27, 0.24, y) * (torso + head);
    const belly = smooth(-0.25, -0.6, ny) * torso;
    const socks = limb * smooth(0.052 + 0.012 * n, 0.04 + 0.012 * n, y);
    const tip = tailW * smooth(0.352, 0.366, y);
    layer(ctx, look.white, Math.max(muzzle, bib, belly, socks, tip * (look.whiteTip ?? 1)));
  }
  layer(ctx, look.ear, head * smooth(0.004, -0.002, ctx.cut('orelha')) * 0.95);
  layer(ctx, look.blush, head * 0.55 * Math.max(spot(ctx, 0.077, 0.272, 0.215, 0.022, 0.8), spot(ctx, -0.077, 0.272, 0.215, 0.022, 0.8)));
}

export default {
  id: 'gatinho',
  name: 'Gatinho',
  sound: 'Miau!',
  food: 'racao',
  treats: ['peixe', 'biscoito'],
  height: 0.46,
  radius: 0.16,
  gait: 'quatro',
  walk: 0.55,
  runSpeed: 2.6,
  body: { tailFlat: 0.43, hipR: 0.078, bellyR: 0.082, run: 0.9 },
  bones: {
    body: [null, 0, 0.178, 0],
    hips: ['body', 0, 0.175, -0.075],
    chest: ['body', 0, 0.183, 0.06],
    neck: ['chest', 0, 0.222, 0.098],
    head: ['neck', 0, 0.262, 0.118],
    earL: ['head', 0.062, 0.372, 0.128],
    ...legs, ...tail.bones,
  },
  shapes: [
    { bone: 'body', c: [0, 0.172, -0.005], r: [0.078, 0.078, 0.108], k: 0.05, soft: 0.03 },
    { bone: 'hips', c: [0, 0.172, -0.085], r: [0.078, 0.08, 0.078], k: 0.05, soft: 0.03 },
    { bone: 'chest', c: [0, 0.184, 0.072], r: [0.069, 0.077, 0.068], k: 0.05, soft: 0.03 },
    { bone: 'neck', a: [0, 0.205, 0.085], b: [0, 0.27, 0.125], ra: 0.058, rb: 0.06, k: 0.04, soft: 0.02 },
    { bone: 'head', c: [0, 0.312, 0.14], r: [0.119, 0.095, 0.098], k: 0.03 },
    { bone: 'head', c: [0.058, 0.283, 0.165], r: [0.056, 0.046, 0.058], k: 0.04, mirror: true },
    { bone: 'head', c: [0.018, 0.27, 0.232], r: [0.026, 0.021, 0.022], k: 0.022, mirror: true },
    { bone: 'head', c: [0, 0.254, 0.222], r: [0.022, 0.015, 0.02], k: 0.02 },
    { bone: 'earL', a: [0.064, 0.356, 0.134], b: [0.092, 0.436, 0.126], ra: 0.05, rb: 0.012, flat: [1, 1, 0.46], k: 0.022, mirror: true },
    { bone: 'earL', tag: 'orelha', cut: true, a: [0.075, 0.386, 0.162], b: [0.089, 0.424, 0.148], ra: 0.025, rb: 0.007, flat: [1, 1, 0.55], k: 0.008, mirror: true },
    ...legShapes(legs, { top: 0.034, wrist: 0.0205, paw: [0.0275, 0.021, 0.033], thigh: [0.038, 0.056, 0.05] }),
    ...tail.shapes,
  ],
  face: {
    slit: 1,
    eye: { at: [0.05, 0.313, 0.2], dir: [0.3, 0.05, 1], w: 0.0335, h: 0.036, bulge: 0.0035 },
    nose: { at: [0, 0.287, 0.24], r: [0.0098, 0.0068, 0.006] },
    mouth: { at: [0, 0.265, 0.24], dir: [0, -0.12, 1], w: 0.032, h: 0.024 },
    whiskers: { at: [0.036, 0.272, 0.24], length: 0.085 },
  },
  coat,
  looks: {
    alperce: { name: 'Alperce', base: '#f6b26b', shade: '#ee9a4d', stripes: '#d9762f', white: '#fff4e3', ear: '#f7a9a0', blush: '#f58f7c', nose: '#e8707a', eyes: ['#5fd0b4', '#1f8f86'], line: '#6b3a2c' },
    neblina: { name: 'Neblina', base: '#9fb0c8', shade: '#8296b4', stripes: '#5f7394', white: '#f7f8fb', ear: '#f3b3b8', blush: '#e79aa8', nose: '#d97f8e', eyes: ['#ffd25e', '#e5932a'], line: '#3f465a' },
    meianoite: { name: 'Meia-noite', base: '#3c3a52', shade: '#2e2c42', white: '#fbf3ea', ear: '#c98a9c', blush: '#b0647e', nose: '#d98a96', eyes: ['#b6e35c', '#5fa53a'], line: '#2a1f2c', whisker: '#e9e6f2' },
    nata: { name: 'Nata', base: '#fff3df', shade: '#fbe3c3', points: '#b98a6c', ear: '#eeb0a4', blush: '#f7a99c', nose: '#c77f78', eyes: ['#7cc4f4', '#3a78c9'], line: '#6b463c' },
    trevo: { name: 'Três-cores', base: '#fff6ea', shade: '#fbe9d4', patches: ['#f09a4a', '#4b3f4a'], patchSeed: 5, white: '#fff6ea', whiteTip: 0, ear: '#f4aba6', blush: '#f59a8e', nose: '#e77d86', eyes: ['#9ad35f', '#4d9440'], line: '#5a3a38' },
    mel: { name: 'Olhos de duas cores', base: '#fffaf2', shade: '#f3ece4', ear: '#f7b4b6', blush: '#f8a8a6', nose: '#ee8a96', eyes: [['#74c6f2', '#3277c4'], ['#ffc957', '#dd8a24']], line: '#6a4a50' },
  },
};
