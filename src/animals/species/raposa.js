import { layer, noise, smooth, spot, tint } from '../coats.js';
import { legBones, legShapes, tailRig } from './common.js';

const legs = legBones({ x: 0.048, front: 0.084, back: -0.092, hip: 0.158, ankle: 0.031, knee: 0.034 });
const tail = tailRig([[0.2, -0.145, 0.024], [0.196, -0.2, 0.04], [0.206, -0.262, 0.056], [0.236, -0.325, 0.05], [0.272, -0.375, 0.016]]);

function coat(ctx, look) {
  const { x, y, z, ny, nz, color, w } = ctx;
  const ear = w('ear'), head = w('head'), limb = w('FL') + w('FR') + w('BL') + w('BR'), tailW = w('tail');
  const torso = Math.max(0, 1 - head - ear - limb - tailW);
  const n = noise(x * 36 + 2, y * 36, z * 36 + 9);
  color.copy(tint(look.base));
  layer(ctx, look.shade, 0.5 * smooth(0.2, 0.95, ny) * (torso + tailW + head * 0.35));
  // Bochechas brancas até ao focinho, peito e barriga.
  const cheeks = head * smooth(0.302, 0.288, y - Math.abs(x) * 0.42 + Math.max(0, z - 0.2) * 0.12 + n * 0.006) * smooth(0.12, 0.17, z);
  const bib = smooth(0.1, 0.5, nz - ny * 0.6) * smooth(0.075, 0.105, z) * smooth(0.275, 0.25, y) * torso;
  layer(ctx, look.white, Math.max(cheeks, bib, smooth(-0.25, -0.6, ny) * torso));
  layer(ctx, look.socks, limb * smooth(0.088 + 0.02 * n, 0.066 + 0.02 * n, y));
  layer(ctx, look.white, tailW * smooth(-0.302, -0.318, z + n * 0.02));
  layer(ctx, look.socks, ear * smooth(0.425, 0.448, y));
  layer(ctx, look.ear, (head + ear) * smooth(0.004, -0.002, ctx.cut('orelha')) * 0.95);
  layer(ctx, look.blush, head * 0.5 * Math.max(spot(ctx, 0.08, 0.284, 0.2, 0.021, 0.8), spot(ctx, -0.08, 0.284, 0.2, 0.021, 0.8)));
}

export default {
  id: 'raposa',
  name: 'Raposinha',
  sound: 'Iap, iap!',
  food: 'baga',
  treats: ['peixe', 'biscoito'],
  height: 0.49,
  radius: 0.17,
  gait: 'quatro',
  walk: 0.65,
  runSpeed: 3.1,
  tailSway: 1.1,
  body: { tailFlat: 0.1, hipR: 0.076, bellyR: 0.079, run: 1 },
  bones: {
    body: [null, 0, 0.19, 0],
    hips: ['body', 0, 0.188, -0.08],
    chest: ['body', 0, 0.196, 0.064],
    neck: ['chest', 0, 0.236, 0.1],
    head: ['neck', 0, 0.274, 0.118],
    earL: ['head', 0.058, 0.378, 0.126],
    ...legs, ...tail.bones,
  },
  shapes: [
    { bone: 'body', c: [0, 0.184, -0.005], r: [0.071, 0.074, 0.112], k: 0.05, soft: 0.03 },
    { bone: 'hips', c: [0, 0.185, -0.09], r: [0.073, 0.076, 0.076], k: 0.05, soft: 0.03 },
    { bone: 'chest', c: [0, 0.195, 0.076], r: [0.068, 0.08, 0.068], k: 0.05, soft: 0.03 },
    { bone: 'neck', a: [0, 0.218, 0.088], b: [0, 0.282, 0.126], ra: 0.06, rb: 0.059, k: 0.04, soft: 0.02 },
    { bone: 'head', c: [0, 0.322, 0.138], r: [0.106, 0.087, 0.09], k: 0.03 },
    // Bochechas em bico, tufadas para os lados.
    { bone: 'head', a: [0.05, 0.296, 0.15], b: [0.112, 0.272, 0.13], ra: 0.046, rb: 0.012, k: 0.035, mirror: true },
    { bone: 'head', a: [0, 0.298, 0.205], b: [0, 0.282, 0.27], ra: 0.041, rb: 0.018, k: 0.035 },
    { bone: 'head', c: [0, 0.264, 0.232], r: [0.019, 0.011, 0.024], k: 0.016 },
    { bone: 'earL', a: [0.058, 0.368, 0.132], b: [0.084, 0.468, 0.122], ra: 0.047, rb: 0.009, flat: [1, 1, 0.46], k: 0.022, mirror: true },
    { bone: 'earL', tag: 'orelha', cut: true, a: [0.066, 0.394, 0.158], b: [0.081, 0.45, 0.143], ra: 0.025, rb: 0.006, flat: [1, 1, 0.55], k: 0.008, mirror: true },
    ...legShapes(legs, { top: 0.031, wrist: 0.0185, paw: [0.025, 0.0205, 0.032], thigh: [0.036, 0.057, 0.05] }),
    ...tail.shapes,
  ],
  face: {
    slit: 0.7,
    eye: { at: [0.048, 0.327, 0.2], dir: [0.36, 0.06, 1], w: 0.027, h: 0.0295, bulge: 0.0035 },
    nose: { at: [0, 0.291, 0.29], r: [0.0125, 0.0095, 0.009] },
    mouth: { at: [0, 0.272, 0.29], dir: [0, -0.2, 1], w: 0.028, h: 0.021 },
    whiskers: { at: [0.03, 0.281, 0.262], length: 0.062 },
  },
  coat,
  looks: {
    ruiva: { name: 'Ruiva', base: '#ee8240', shade: '#d9652a', white: '#fff4e4', socks: '#4b2e35', ear: '#f6b3a2', blush: '#ee7f68', nose: '#3a2429', eyes: ['#f5b83d', '#b8701f'], line: '#5a2a22' },
    artica: { name: 'Ártica', base: '#f3f6fb', shade: '#dbe3ef', white: '#ffffff', socks: '#c3cede', ear: '#f5bcc4', blush: '#f6a9b4', nose: '#4a5066', eyes: ['#7cc7f0', '#2f78b8'], line: '#5d6780' },
    prateada: { name: 'Prateada', base: '#5b6078', shade: '#444960', white: '#e9ebf3', socks: '#2d2f42', ear: '#c794a4', blush: '#b8748c', nose: '#1f1f2c', eyes: ['#ffd25a', '#d58a22'], line: '#2a2b3c' },
    fogo: { name: 'Pôr do sol', base: '#f7a58a', shade: '#ee8878', white: '#fff3ea', socks: '#a5506a', ear: '#fbc3b8', blush: '#f27f86', nose: '#6e3348', eyes: ['#a98be0', '#5d3f9e'], line: '#7a3f4c' },
    areia: { name: 'Deserto', base: '#ecc991', shade: '#dcb173', white: '#fff8ea', socks: '#b98a5a', ear: '#f5bfa8', blush: '#f0a186', nose: '#5a3a34', eyes: ['#8a5a34', '#432818'], line: '#6b4833' },
  },
};
