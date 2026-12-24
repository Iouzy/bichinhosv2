import { layer, noise, smooth, spot, tint } from '../coats.js';
import { legBones, legShapes, tailRig } from './common.js';

const legs = legBones({ x: 0.058, front: 0.09, back: -0.1, hip: 0.165, ankle: 0.033, knee: 0.034 });
const tail = tailRig([[0.225, -0.165, 0.024], [0.262, -0.2, 0.024], [0.31, -0.215, 0.022], [0.352, -0.2, 0.013]]);

function coat(ctx, look) {
  const { x, y, z, ny, nz, color, w } = ctx;
  const ears = w('ear'), head = w('head'), limb = w('FL') + w('FR') + w('BL') + w('BR'), tailW = w('tail');
  const torso = Math.max(0, 1 - head - ears - limb - tailW);
  const n = noise(x * 34 + 5, y * 34, z * 34 + 1);
  color.copy(tint(look.base));
  layer(ctx, look.shade, 0.45 * smooth(0.2, 0.95, ny) * (torso + head * 0.5));
  if (look.saddle) layer(ctx, look.saddle, Math.max(torso * smooth(0.2, 0.235, y + n * 0.03) * smooth(0.12, 0.08, z), tailW * smooth(0.35, 0.32, y)));
  if (look.spots) layer(ctx, look.spots, smooth(0.62, 0.66, noise(x * 17 + 3, y * 17, z * 17)) * (torso + limb));
  if (look.mask) layer(ctx, look.mask, head * Math.max(spot(ctx, 0.07, 0.345, 0.2, 0.066, 0.12), look.oneEye ? 0 : spot(ctx, -0.07, 0.345, 0.2, 0.066, 0.12)));
  if (look.white) {
    const blaze = head * smooth(0.022, 0.014, Math.abs(x) - Math.max(0, 0.34 - y) * 0.7) * smooth(0.19, 0.21, z);
    const muzzle = head * spot(ctx, 0, 0.292, 0.29, 0.07, 0.15);
    const bib = smooth(0.2, 0.6, nz - ny * 0.4) * smooth(0.09, 0.12, z) * smooth(0.29, 0.26, y) * torso;
    const belly = smooth(-0.25, -0.6, ny) * torso;
    const socks = limb * smooth(0.06 + 0.014 * n, 0.047 + 0.014 * n, y);
    layer(ctx, look.white, Math.max(blaze, muzzle, bib, belly, socks, tailW * smooth(0.325, 0.34, y)));
  }
  layer(ctx, look.earColor, ears * 0.95);
  layer(ctx, look.blush, head * 0.45 * Math.max(spot(ctx, 0.085, 0.293, 0.225, 0.024, 0.8), spot(ctx, -0.085, 0.293, 0.225, 0.024, 0.8)));
}

export default {
  id: 'cachorro',
  name: 'Cachorrinho',
  sound: 'Ão, ão!',
  food: 'racao',
  treats: ['biscoito', 'cenoura'],
  height: 0.47,
  radius: 0.18,
  gait: 'quatro',
  walk: 0.7,
  runSpeed: 3.2,
  wag: true,
  earBack: 0.35,
  earDrop: 0.35,
  body: { tailFlat: 0.36, hipR: 0.085, bellyR: 0.088, run: 1.1 },
  bones: {
    body: [null, 0, 0.202, 0],
    hips: ['body', 0, 0.2, -0.085],
    chest: ['body', 0, 0.208, 0.068],
    neck: ['chest', 0, 0.25, 0.11],
    head: ['neck', 0, 0.29, 0.134],
    earL: ['head', 0.088, 0.385, 0.14],
    ear2L: ['earL', 0.125, 0.335, 0.146],
    ...legs, ...tail.bones,
  },
  shapes: [
    { bone: 'body', c: [0, 0.197, -0.005], r: [0.081, 0.084, 0.118], k: 0.05, soft: 0.03 },
    { bone: 'hips', c: [0, 0.198, -0.096], r: [0.082, 0.085, 0.08], k: 0.05, soft: 0.03 },
    { bone: 'chest', c: [0, 0.207, 0.082], r: [0.079, 0.09, 0.076], k: 0.05, soft: 0.03 },
    { bone: 'neck', a: [0, 0.235, 0.098], b: [0, 0.3, 0.142], ra: 0.064, rb: 0.064, k: 0.04, soft: 0.02 },
    { bone: 'head', c: [0, 0.342, 0.158], r: [0.109, 0.094, 0.099], k: 0.03 },
    { bone: 'head', c: [0.046, 0.306, 0.19], r: [0.052, 0.045, 0.055], k: 0.04, mirror: true },
    { bone: 'head', c: [0, 0.302, 0.252], r: [0.042, 0.032, 0.046], k: 0.03 },
    { bone: 'head', c: [0.02, 0.29, 0.268], r: [0.025, 0.022, 0.026], k: 0.018, mirror: true },
    { bone: 'head', c: [0, 0.27, 0.252], r: [0.024, 0.014, 0.03], k: 0.018 },
    { bone: 'earL', a: [0.082, 0.39, 0.142], b: [0.122, 0.342, 0.146], ra: 0.029, rb: 0.037, flat: [1, 1, 1], k: 0.014, mirror: true },
    { bone: 'ear2L', c: [0.129, 0.302, 0.15], r: [0.016, 0.049, 0.038], rot: [0, 0, 0.08], k: 0.02, mirror: true },
    ...legShapes(legs, { top: 0.038, wrist: 0.0235, paw: [0.031, 0.0235, 0.037], thigh: [0.04, 0.062, 0.054] }),
    ...tail.shapes,
  ],
  face: {
    eye: { at: [0.048, 0.351, 0.22], dir: [0.28, 0.08, 1], w: 0.0275, h: 0.0315, bulge: 0.0035 },
    nose: { at: [0, 0.317, 0.29], r: [0.0165, 0.0115, 0.0095] },
    mouth: { at: [0, 0.285, 0.29], dir: [0, -0.25, 1], w: 0.036, h: 0.028 },
  },
  coat,
  looks: {
    canela: { name: 'Canela', base: '#d98d4f', shade: '#c4753a', white: '#fff3e2', earColor: '#a85c2c', blush: '#ee8b6e', nose: '#4a2f33', eyes: ['#7b4a2b', '#3a2016'], line: '#5a3026' },
    pirata: { name: 'Pirata', base: '#fff8ee', shade: '#f4e6d3', mask: '#7a4b33', oneEye: true, spots: '#7a4b33', earColor: '#7a4b33', blush: '#f6a08f', nose: '#3c2a30', eyes: ['#6a4027', '#321c14'], line: '#4f3230' },
    carvao: { name: 'Carvão', base: '#4b4a5c', shade: '#3a394a', white: '#fbf4ea', earColor: '#33323f', blush: '#a9647a', nose: '#26222c', eyes: ['#a5703c', '#543217'], line: '#2b2530' },
    tosta: { name: 'Tosta', base: '#f3cf96', shade: '#e7b872', saddle: '#6b5148', white: '#fff6e6', earColor: '#6b5148', blush: '#f29c83', nose: '#3d2c30', eyes: ['#70462b', '#352016'], line: '#54342b' },
    neblina: { name: 'Neblina', base: '#a9b0c0', shade: '#8f98ab', white: '#fbfaf8', earColor: '#737d94', blush: '#e29aa4', nose: '#33333f', eyes: ['#6db6df', '#2f6d9f'], line: '#454a5c' },
    mel: { name: 'Mel', base: '#fff0d2', shade: '#f6ddb0', earColor: '#eebd74', blush: '#f7a48c', nose: '#5a3a38', eyes: ['#7a5230', '#3a2617'], line: '#6b4a34' },
  },
};
