import { layer, noise, smooth, spot, tint } from '../coats.js';
import { legBones, legShapes } from './common.js';

const legs = legBones({ x: 0.04, front: 0.05, back: -0.055, hip: 0.066, ankle: 0.018, knee: 0.018, paw: 0.008 });

/** Linha que separa a cara dos picos: passa por trás das orelhas e desce pelos lados. */
const back = (x, y, z) => smooth(0.006, -0.006, z - 0.088 + Math.max(0, y - 0.13) * 0.42) * smooth(0.058, 0.072, y + Math.abs(x) * 0.1);

function coat(ctx, look) {
  const { x, y, z, ny, color, w, tip } = ctx;
  if (tip) {
    color.copy(tint(look.spine));
    layer(ctx, look.spineTip, smooth(0.3, 1, tip));
    return;
  }
  const head = w('head') + w('ear'), limb = w('FL') + w('FR') + w('BL') + w('BR');
  color.copy(tint(look.base));
  layer(ctx, look.belly, smooth(0.0, -0.6, ny) * (1 - head));
  layer(ctx, look.belly, head * spot(ctx, 0, 0.108, 0.165, 0.052, 0.4) * 0.8);
  layer(ctx, look.spine, back(x, y, z) * (1 - w('ear')) * (0.85 + 0.15 * noise(x * 60, y * 60, z * 60)));
  layer(ctx, look.paws, limb * smooth(0.026, 0.018, y));
  layer(ctx, look.ear, smooth(0.003, -0.002, ctx.cut('orelha')));
  layer(ctx, look.blush, head * 0.6 * Math.max(spot(ctx, 0.058, 0.108, 0.125, 0.018, 0.8), spot(ctx, -0.058, 0.108, 0.125, 0.018, 0.8)));
}

export default {
  id: 'ourico',
  name: 'Ouriço',
  sound: 'Fuf, fuf!',
  food: 'maca',
  treats: ['baga', 'cogumelo', 'biscoito'],
  height: 0.26,
  radius: 0.13,
  cell: 0.006,
  fuzz: 0.2,
  gait: 'quatro',
  walk: 0.35,
  runSpeed: 1.5,
  ball: 1,
  body: { hipR: 0.066, bellyR: 0.07, run: 0.6, sitTilt: 0.42 },
  bones: {
    body: [null, 0, 0.106, -0.005],
    hips: ['body', 0, 0.104, -0.05],
    chest: ['body', 0, 0.106, 0.035],
    neck: ['chest', 0, 0.114, 0.056],
    head: ['neck', 0, 0.12, 0.07],
    earL: ['head', 0.052, 0.172, 0.082],
    ...legs,
  },
  shapes: [
    { bone: 'body', c: [0, 0.11, -0.02], r: [0.088, 0.083, 0.095], k: 0.05, soft: 0.035 },
    { bone: 'hips', c: [0, 0.103, -0.062], r: [0.074, 0.07, 0.062], k: 0.05, soft: 0.03 },
    { bone: 'chest', c: [0, 0.11, 0.035], r: [0.073, 0.07, 0.055], k: 0.05, soft: 0.03 },
    { bone: 'head', c: [0, 0.128, 0.078], r: [0.072, 0.063, 0.062], k: 0.03 },
    { bone: 'head', c: [0.03, 0.11, 0.1], r: [0.034, 0.028, 0.034], k: 0.03, mirror: true },
    { bone: 'head', a: [0, 0.112, 0.12], b: [0, 0.119, 0.166], ra: 0.029, rb: 0.012, k: 0.026 },
    { bone: 'earL', c: [0.054, 0.18, 0.082], r: [0.021, 0.022, 0.011], rot: [0, 0.35, -0.35], k: 0.01, mirror: true },
    { bone: 'earL', tag: 'orelha', cut: true, c: [0.057, 0.182, 0.094], r: [0.013, 0.014, 0.009], k: 0.005, mirror: true },
    ...legShapes(legs, { top: 0.02, wrist: 0.0135, paw: [0.0175, 0.012, 0.022], thigh: [0.024, 0.03, 0.03], k: 0.02 }),
  ],
  fit: { cloth: 0.024, hat: 0.82, sleeve: 0.45 },
  spines: {
    where: (p, n) => back(p.x, p.y, p.z) > 0.6 && p.y > 0.066 && n.y > -0.35 && p.distanceTo({ x: Math.sign(p.x) * 0.054, y: 0.18, z: 0.082 }) > 0.026,
    gap: 0.0125,
    length: 0.036,
    width: 0.0062,
    lean: [0, 0.1, -0.75],
  },
  face: {
    eye: { at: [0.031, 0.137, 0.13], dir: [0.36, 0.12, 1], w: 0.0165, h: 0.019, bulge: 0.003 },
    pupil: 1.12,
    nose: { at: [0, 0.121, 0.17], r: [0.011, 0.0095, 0.009] },
    mouth: { at: [0, 0.101, 0.15], dir: [0, -0.55, 1], w: 0.019, h: 0.015 },
  },
  coat,
  looks: {
    castanha: { name: 'Castanha', base: '#e9c49a', belly: '#fbe7cb', spine: '#6f4a35', spineTip: '#f3d9ae', paws: '#c98f68', ear: '#f0a596', blush: '#f08f78', nose: '#3b2830', eyes: ['#5a3a2a', '#2b1a16'], line: '#5a372c' },
    areia: { name: 'Areia', base: '#fbe6cb', belly: '#fff6e8', spine: '#c99a68', spineTip: '#fff0d2', paws: '#eebd98', ear: '#f6b5a6', blush: '#f7a08d', nose: '#8a4a52', eyes: ['#7c4c34', '#3e251b'], line: '#6d4638' },
    ardosia: { name: 'Ardósia', base: '#c9c4d2', belly: '#efecf4', spine: '#4a4a66', spineTip: '#c4c8e8', paws: '#a199b0', ear: '#e6a3b0', blush: '#dd8ea3', nose: '#2f2a3a', eyes: ['#48466e', '#232238'], line: '#3f3a50' },
    morango: { name: 'Morango', base: '#fbd5c4', belly: '#fff0e8', spine: '#b8505a', spineTip: '#ffd3c8', paws: '#e59a8c', ear: '#f5a19c', blush: '#f07f80', nose: '#6b2c3a', eyes: ['#6a3440', '#33181f'], line: '#6b3038' },
    musgo: { name: 'Musgo', base: '#e8d9b0', belly: '#f8f0d6', spine: '#5d7348', spineTip: '#d6e3a4', paws: '#b9a878', ear: '#eeb096', blush: '#ee957c', nose: '#3a3428', eyes: ['#4c5a2e', '#252d17'], line: '#4a4a30' },
  },
};
