import { layer, noise, smooth, spot, tint } from '../coats.js';
import { legBones, legShapes, tailRig } from './common.js';

const legs = legBones({ x: 0.088, front: 0.092, back: -0.092, hip: 0.09, ankle: 0.024, knee: 0.012, paw: 0.01 });
const tail = tailRig([[0.075, -0.15, 0.022], [0.062, -0.19, 0.014], [0.056, -0.218, 0.006]]);

// Centros das placas da carapaça, vistos de cima: uma fila ao meio e uma de cada lado.
const PLATES = [];
for (const z of [-0.11, -0.037, 0.037, 0.11]) PLATES.push([0, z]);
for (const z of [-0.082, 0, 0.082]) PLATES.push([0.094, z], [-0.094, z]);

/** 0 no sulco entre placas, a crescer para o meio de cada uma. */
function plate(x, z) {
  let a = 1e9, b = 1e9;
  for (const [px, pz] of PLATES) {
    const d = Math.hypot(x - px, z - pz);
    if (d < a) { b = a; a = d; } else if (d < b) b = d;
  }
  return b - a;
}

function coat(ctx, look) {
  const { x, y, z, ny, color, w } = ctx;
  const head = w('head') + w('neck'), limb = w('FL') + w('FR') + w('BL') + w('BR');
  const shell = w('casco');
  color.copy(tint(look.skin));
  layer(ctx, look.skinShade, 0.5 * smooth(0.3, 0.95, ny) * (1 - shell));
  layer(ctx, look.skinShade, (limb + head * 0.6) * smooth(0.64, 0.7, noise(x * 48, y * 48, z * 48)) * 0.7);
  layer(ctx, look.belly, head * smooth(0.215, 0.195, y) * 0.8);
  const on = smooth(0.4, 0.6, shell);
  layer(ctx, look.shell, on);
  const inner = plate(x * 1.1, z);
  layer(ctx, look.shellLight, on * smooth(0.016, 0.036, inner) * smooth(0.125, 0.14, y));
  layer(ctx, look.shellDark, on * smooth(0.0095, 0.004, inner) * smooth(0.125, 0.14, y));
  // Aba clara a toda a volta e barriga lisa.
  layer(ctx, look.rim, on * smooth(0.131, 0.124, y));
  layer(ctx, look.belly, on * smooth(-0.35, -0.7, ny));
  layer(ctx, look.blush, w('head') * 0.6 * Math.max(spot(ctx, 0.07, 0.218, 0.268, 0.02, 0.8), spot(ctx, -0.07, 0.218, 0.268, 0.02, 0.8)));
}

export default {
  id: 'tartaruga',
  name: 'Tartaruga',
  sound: 'Hmmm…',
  food: 'cogumelo',
  treats: ['flor', 'baga'],
  height: 0.33,
  radius: 0.2,
  gait: 'quatro',
  walk: 0.32,
  runSpeed: 1.7,
  swims: true,
  fit: { hatZ: 0.222, neckMax: 1.1, sleeve: 0.5 },
  body: { bow: 0.3, hipR: 0.085, bellyR: 0.092, run: 0.6, sitTilt: 0.3, tailFlat: 0.02 },
  bones: {
    body: [null, 0, 0.115, 0],
    casco: ['body', 0, 0.13, 0],
    hips: ['body', 0, 0.105, -0.085],
    chest: ['body', 0, 0.11, 0.085],
    neck: ['chest', 0, 0.135, 0.145],
    head: ['neck', 0, 0.185, 0.195],
    ...legs, ...tail.bones,
  },
  shapes: [
    { bone: 'casco', c: [0, 0.128, -0.005], r: [0.136, 0.108, 0.16], k: 0.01, soft: 0.006 },
    { bone: 'casco', c: [0, 0.113, -0.005], r: [0.156, 0.026, 0.18], k: 0.018, soft: 0.006 },
    { bone: 'hips', c: [0, 0.092, -0.085], r: [0.09, 0.05, 0.07], k: 0.015 },
    { bone: 'chest', c: [0, 0.098, 0.09], r: [0.085, 0.052, 0.072], k: 0.015 },
    { bone: 'neck', a: [0, 0.115, 0.13], b: [0, 0.18, 0.205], ra: 0.044, rb: 0.046, k: 0.016, soft: 0.02 },
    { bone: 'head', c: [0, 0.236, 0.224], r: [0.086, 0.074, 0.08], k: 0.03 },
    { bone: 'head', c: [0.036, 0.214, 0.25], r: [0.046, 0.036, 0.046], k: 0.03, mirror: true },
    { bone: 'head', c: [0, 0.214, 0.288], r: [0.036, 0.026, 0.026], k: 0.024 },
    ...legShapes(legs, { top: 0.034, wrist: 0.027, paw: [0.034, 0.02, 0.037], thigh: [0.036, 0.038, 0.042], k: 0.016 }),
    ...tail.shapes,
  ],
  face: {
    eye: { at: [0.043, 0.247, 0.29], dir: [0.42, 0.1, 1], w: 0.0225, h: 0.0265, bulge: 0.0035 },
    pupil: 1.1,
    mouth: { at: [0, 0.21, 0.31], dir: [0, -0.1, 1], w: 0.036, h: 0.024 },
  },
  coat,
  looks: {
    folha: { name: 'Folha', skin: '#a9cf72', skinShade: '#83b356', belly: '#f3efc4', shell: '#b9793f', shellLight: '#d79a55', shellDark: '#7d4b2a', rim: '#e8bd78', blush: '#f0a07c', eyes: ['#5a3d24', '#2a1b10'], line: '#4a5a2c' },
    mar: { name: 'Mar', skin: '#8fd3c8', skinShade: '#62b3ab', belly: '#eefaf0', shell: '#3f7f9c', shellLight: '#62a6bf', shellDark: '#28566f', rim: '#a9dbe0', blush: '#f3a4a4', eyes: ['#2f5a78', '#152c3d'], line: '#2c5f63' },
    rosa: { name: 'Pétala', skin: '#f6d3bf', skinShade: '#eab49c', belly: '#fff6ea', shell: '#dd7f96', shellLight: '#f2a5b4', shellDark: '#ab566f', rim: '#fbd3d6', blush: '#f58f92', eyes: ['#7a4a5e', '#3c222e'], line: '#8a5550' },
    noite: { name: 'Noite', skin: '#8f8fbd', skinShade: '#7070a3', belly: '#e6e4f4', shell: '#454570', shellLight: '#6a68a0', shellDark: '#2a2a4a', rim: '#a5a2d2', blush: '#dd8fb0', eyes: ['#ffd257', '#d08b22'], line: '#34345a' },
    sol: { name: 'Girassol', skin: '#d8c26a', skinShade: '#bfa348', belly: '#fff5cf', shell: '#5f8f4a', shellLight: '#86b562', shellDark: '#3d6330', rim: '#c9dd8a', blush: '#f0a06c', eyes: ['#6b4a24', '#33220f'], line: '#665421' },
  },
};
