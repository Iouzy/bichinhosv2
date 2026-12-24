import * as THREE from 'three';
import { ball, lathe, put, ring } from './shapes.js';
import { plain } from './fabric.js';
import { HEAD_R as R } from './body.js';

const AX = R * 1.0;
const AY = R * 1.02;
const AZ = R * 0.96;

/** Um grupo assente na superfície da cara, virado para fora. `out` afasta-o. */
function spot(head, x, y, out = 0) {
  const g = new THREE.Group();
  const z = AZ * Math.sqrt(Math.max(0.02, 1 - (x / AX) ** 2 - (y / AY) ** 2));
  const n = new THREE.Vector3(x / AX ** 2, y / AY ** 2, z / AZ ** 2).normalize();
  g.position.set(x, y, z).addScaledVector(n, out);
  g.rotation.set(-Math.asin(n.y), Math.atan2(n.x, n.z), 0, 'YXZ');
  head.add(g);
  return g;
}

const arc = (r, tube, angle) => new THREE.TorusGeometry(r, tube, 8, 20, angle).rotateZ(Math.PI / 2 - angle / 2); // arco com a barriga para cima

const EYES = { redondos: [0.024, 0.031], amendoa: [0.029, 0.024], grandes: [0.031, 0.038], sono: [0.028, 0.026] };

function eye(head, look, side) {
  const g = spot(head, side * 0.076, 0.004, 0.0015);
  const ink = plain('#241c1e', 0.3);
  if (look.eyes === 'felizes') put(g, arc(0.026, 0.0062, 2.5), ink, 0, -0.012);
  else {
    const [w, h] = EYES[look.eyes];
    put(g, ball(1, 20, 14).scale(w, h, 0.008), ink);
    put(g, ball(1, 18, 12).scale(w * 0.74, h * 0.74, 0.005), plain(look.eyeColor, 0.25), 0, -h * 0.13, 0.0055);
    put(g, ball(1, 14, 10).scale(w * 0.42, h * 0.46, 0.004), ink, 0, -h * 0.04, 0.009);
    const light = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    put(g, ball(1, 10, 8).scale(w * 0.27, w * 0.27, 0.003), light, w * 0.28, h * 0.36, 0.0125);
    put(g, ball(1, 8, 6).scale(w * 0.13, w * 0.13, 0.002), light, -w * 0.3, -h * 0.34, 0.011);
    if (look.eyes === 'sono') put(g, ball(1, 18, 12).scale(w * 1.12, h * 0.55, 0.013), plain(look.skin, 0.68), 0, h * 0.72, 0.003);
    if (look.lashes) {
      put(g, arc(w * 1.02, 0.0045, 2.3).scale(1, h / w, 1), ink, 0, look.eyes === 'sono' ? -h * 0.55 : 0, 0.007);
      for (const [a, l] of [[0.5, 0.016], [0.9, 0.013]]) {
        const lash = put(g, new THREE.CapsuleGeometry(0.0028, l, 3, 6), ink, side * Math.cos(a) * (w + 0.007), Math.sin(a) * (h + 0.007), 0.006);
        lash.rotation.z = side * (a - Math.PI / 2);
      }
    }
  }
  return g;
}

function brows(head, look) {
  if (look.brows === 'nenhuma') return;
  const thick = { suaves: 0.0055, grossas: 0.0105, retas: 0.0075, atrevidas: 0.0072 }[look.brows];
  const hair = plain(look.hairStyle === 'careca' ? '#5a4032' : look.hair);
  for (const side of [-1, 1]) {
    const g = spot(head, side * 0.076, 0.062, 0.002);
    if (look.brows === 'retas') put(g, new THREE.CapsuleGeometry(thick, 0.034, 4, 8).rotateZ(Math.PI / 2), hair);
    else put(g, arc(0.034, thick, 1.5), hair, 0, -0.03);
    g.rotateZ(side * (look.brows === 'atrevidas' ? 0.32 : -0.06));
  }
}

function mouth(head, look) {
  const g = spot(head, 0, -0.083, look.beard === 'cheia' ? 0.006 : 0.001);
  const color = look.lipstick ? look.lips : '#94423c';
  const line = plain(color, 0.45);
  const fat = look.lipstick ? 1.7 : 1;
  const smile = (r, a, x = 0) => (put(g, arc(r, 0.0044 * fat, a).rotateZ(Math.PI), line, x, r * 0.85, 0.002));
  if (look.mouth === 'sorriso') smile(0.036, 1.9);
  if (look.mouth === 'maroto') smile(0.034, 1.5, 0.012).rotation.z = 0.35;
  if (look.mouth === 'calma') put(g, new THREE.CapsuleGeometry(0.0046 * fat, 0.028, 4, 8).rotateZ(Math.PI / 2), line, 0, 0, 0.002);
  if (look.mouth === 'beicinho') {
    put(g, ball(1, 14, 10).scale(0.017, 0.0085, 0.008), line, 0, 0.006, 0.001);
    put(g, ball(1, 14, 10).scale(0.02, 0.0095, 0.009), line, 0, -0.007, 0.001);
  }
  if (look.mouth === 'riso') {
    const open = new THREE.Shape();
    open.absarc(0, 0.012, 0.036, Math.PI, Math.PI * 2);
    put(g, new THREE.ExtrudeGeometry(open, { depth: 0.004, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.002, curveSegments: 18 }), plain(look.lipstick ? look.lips : '#7a2a2c'), 0, 0, 0);
    put(g, new THREE.CapsuleGeometry(0.0055, 0.046, 4, 8).rotateZ(Math.PI / 2), plain('#fffaf2', 0.4), 0, 0.006, 0.0065);
    put(g, ball(1, 12, 8).scale(0.017, 0.01, 0.004), plain('#e4737a'), 0, -0.013, 0.0055);
  }
}

function beard(head, look) {
  const hair = plain(look.hair, 0.95);
  const full = look.beard === 'cheia' || look.beard === 'curta';
  if (full) {
    const big = look.beard === 'cheia' ? 1 : 0.62;
    for (let i = 0; i <= 26; i++) {
      const a = -1.42 + (i / 26) * 2.84; // de orelha a orelha, pelo queixo
      const low = Math.cos(a);
      const r = (0.034 + low * 0.026) * big;
      const y = -0.035 - low * 0.112;
      const k = Math.sqrt(1 - (y / AY) ** 2);
      put(head, ball(1, 14, 10).scale(r, r * 1.15, r * 0.8), hair, Math.sin(a) * AX * k * 0.98, y, Math.max(0, Math.cos(a)) * AZ * k * 0.97);
    }
  }
  if (look.beard === 'pera') put(spot(head, 0, -0.135, 0.002), ball(1, 16, 10).scale(0.034, 0.03, 0.018), hair);
  if (look.beard !== 'nenhuma' && look.beard !== 'pera') {
    for (const s of [-1, 1]) {
      const m = put(spot(head, s * 0.026, -0.056, 0.002), ball(1, 16, 10).scale(0.032, 0.0115, 0.011), hair);
      m.rotation.z = -s * 0.28;
    }
  }
}

/** Cabeça e cara. Devolve os olhos, para piscarem. */
export function buildFace(head, look, skin) {
  put(head, ball(1, 40, 28).scale(AX, AY, AZ), skin);
  for (const s of [-1, 1]) {
    put(head, ball(1, 14, 10).scale(0.022, 0.042, 0.032), skin, s * AX * 0.99, -0.012, -0.008);
  }
  put(spot(head, 0, -0.034), ball(1, 12, 8).scale(0.0165, 0.0135, 0.014), skin);
  const eyes = [-1, 1].map((s) => eye(head, look, s));
  brows(head, look);
  if (look.cheeks) {
    const blush = plain('#ee6a62', 1, { transparent: true, opacity: 0.38, depthWrite: false });
    for (const s of [-1, 1]) put(spot(head, s * 0.119, -0.052, 0.0005), ball(1, 16, 8).scale(0.03, 0.02, 0.004), blush).castShadow = false;
  }
  if (look.freckles) {
    const dot = plain('#a2613b', 1);
    for (const s of [-1, 1]) for (const [x, y] of [[0.06, -0.038], [0.08, -0.047], [0.1, -0.036], [0.07, -0.06], [0.093, -0.063]]) put(spot(head, s * x, y, 0.0005), ball(1, 8, 6).scale(0.0036, 0.0036, 0.0018), dot);
  }
  beard(head, look);
  mouth(head, look);
  return eyes;
}

/** Cabelo. `covered` esconde o que ficaria a furar um chapéu. Devolve o que balança. */
export function buildHair(head, look, covered) {
  const style = look.hairStyle;
  const swing = [];
  if (style === 'careca') return swing;
  const hair = plain(look.hair, 0.8);
  const lock = (x, y, z, sx, sy, sz, rz = 0, parent = head) => {
    const m = put(parent, ball(1, 16, 12).scale(sx, sy, sz), hair, x, y, z);
    m.rotation.z = rz;
    return m;
  };
  /** Pano de cabelo atrás, aberto à frente, até `y`. */
  const curtain = (y, wide = 1, gap = 2.0) => {
    const g = new THREE.Group();
    head.add(g);
    put(g, lathe([[R * 0.75, R * 0.82], [R * 1.09, R * 0.25], [R * 1.13 * wide, y * 0.5], [R * 1.08 * wide, y], [R * 0.86 * wide, y - 0.012]], { gap, flat: 0.98 }), plain(look.hair, 0.8, { side: THREE.DoubleSide }), 0, 0, -0.012);
    for (let i = 0; i < 7; i++) {
      const a = gap / 2 + 0.12 + ((Math.PI * 2 - gap - 0.24) * i) / 6;
      const s = 0.62 + 0.38 * Math.sin((i / 6) * Math.PI); // pontas mais finas à frente
      lock(Math.sin(a) * R * 1.03 * wide, y + 0.014, Math.cos(a) * R * 1.0 * wide - 0.012, 0.05 * s, 0.05 * s, 0.045 * s, 0, g);
    }
    swing.push({ part: g, amount: 0.05 });
    return g;
  };

  if (style === 'afro') {
    put(head, ball(R * (covered ? 1.08 : 1.34), 30, 22), hair, 0, covered ? 0 : 0.075, covered ? -0.03 : -0.105);
    if (!covered) for (let i = 0; i < 26; i++) {
      const y = 1 - (i / 25) * 1.6;
      const a = i * 2.4;
      const k = Math.sqrt(1 - y * y);
      if (Math.cos(a) * k > 0.4 && y < 0.6) continue; // a cara fica livre
      lock(Math.sin(a) * k * R * 1.16, y * R * 1.16 + 0.075, Math.cos(a) * k * R * 1.16 - 0.1, 0.07, 0.07, 0.07);
    }
    return swing;
  }

  const thin = style === 'rapado';
  const cap = put(head, new THREE.SphereGeometry(R * (thin ? 1.022 : 1.075), 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.545), hair, 0, 0.008, thin ? -0.006 : -0.014);
  cap.rotation.x = -0.42;
  if (thin) return swing;

  if (!covered) {
    if (style === 'espetado') for (let i = 0; i < 17; i++) {
      const a = i * 2.4;
      const k = Math.sqrt(i / 17) * 0.86;
      const spike = put(head, new THREE.ConeGeometry(0.046, 0.12, 8), hair, Math.sin(a) * k * R, R * Math.sqrt(1.12 - k * k) + 0.022, Math.cos(a) * k * R - 0.03);
      spike.rotation.set(Math.cos(a) * k * 0.9 + 0.15, 0, -Math.sin(a) * k * 0.9);
    }
    if (style === 'risca') {
      lock(0.045, 0.172, 0.05, 0.135, 0.058, 0.13, -0.24);
      lock(0.1, 0.13, 0.095, 0.085, 0.045, 0.08, -0.55);
      lock(-0.1, 0.15, 0.04, 0.075, 0.05, 0.12, 0.5);
    }
    if (style === 'curto') for (const [x, z, s] of [[-0.08, 0.05, 1], [0.07, 0.07, 1.05], [0, -0.03, 1.2], [-0.03, 0.1, 0.8]]) lock(x, 0.175, z, 0.08 * s, 0.045 * s, 0.08 * s, -x * 3);
    if (style === 'carrapito') {
      lock(0, 0.235, -0.07, 0.078, 0.07, 0.078);
      put(head, ring(0.055, 0.014, 20), plain(look.hat.color2), 0, 0.19, -0.06).rotation.x = -0.3;
    }
    if (style === 'dois') for (const s of [-1, 1]) lock(s * 0.15, 0.17, -0.02, 0.072, 0.07, 0.07);
  }
  if (style === 'ondas') {
    for (let i = 0; i < 11; i++) {
      const a = 0.95 + (i / 10) * (Math.PI * 2 - 1.9);
      lock(Math.sin(a) * R * 1.04, -0.05 + (i % 2) * 0.03, Math.cos(a) * R * 1.02 - 0.015, 0.052, 0.07, 0.05);
    }
    if (!covered) for (let i = 0; i < 8; i++) lock(Math.sin(i * 0.8) * 0.12, 0.155, Math.cos(i * 0.8) * 0.11 - 0.02, 0.068, 0.052, 0.068);
  }
  if (style === 'caracois') {
    for (let i = 0; i < 34; i++) {
      const row = i % 3;
      const a = (i / 34) * Math.PI * 2;
      const front = Math.cos(a) > 0.42;
      if (row === 2 && front) continue;
      if (row === 0 && covered) continue;
      const y = [0.165, 0.09, -0.035][row];
      const r = [0.115, 0.185, 0.2][row];
      lock(Math.sin(a) * r, y - (front && row === 1 ? -0.035 : 0), Math.cos(a) * r - 0.022, 0.05, 0.05, 0.05);
    }
  }
  if (style === 'estrela') {
    // Ondas largas e volumosas, com o risco ao lado
    const g = curtain(-0.2, 1.06, 2.1);
    for (let i = 0; i < 12; i++) {
      const a = 0.98 + (i / 11) * (Math.PI * 2 - 1.96);
      const long = 0.3 + 0.06 * Math.sin((i / 11) * Math.PI);
      const points = [];
      for (let k = 0; k <= 7; k++) {
        const t = k / 7;
        const sway = Math.sin(t * 8.5 + (i % 2) * 0.5) * 0.13 * (0.3 + t);
        const r = R * (0.9 + 0.29 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.62)); // nasce rente à cabeça e só depois ganha volume
        points.push(new THREE.Vector3(Math.sin(a + sway) * r, 0.12 - t * (long + 0.04), Math.cos(a + sway) * r - 0.018));
      }
      put(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 18, 0.047, 9), hair);
      const tip = points.at(-1);
      lock(tip.x, tip.y, tip.z, 0.047, 0.04, 0.047, 0, g);
    }
    if (!covered) {
      lock(0.06, 0.18, 0.02, 0.125, 0.055, 0.135, -0.3);
      lock(-0.1, 0.155, 0.01, 0.085, 0.05, 0.13, 0.5);
    }
  }
  if (style === 'colmeia') {
    curtain(-0.12, 1.02, 2.3);
    if (!covered) {
      for (const [y, r, h] of [[0.17, 0.165, 0.08], [0.235, 0.15, 0.075], [0.3, 0.118, 0.065], [0.35, 0.075, 0.045]]) lock(0, y, -0.055, r, h, r);
      put(head, ring(0.176, 0.012, 32), plain(look.hat.color2), 0, 0.155, -0.035).rotation.x = -0.25;
    }
  }
  if (style === 'permanente') {
    for (let i = 0; i < 60; i++) {
      const row = i % 5;
      const a = (i / 60) * Math.PI * 2;
      if (Math.cos(a) > 0.35 && row > 1) continue;
      if (row === 0 && covered) continue;
      const y = [0.19, 0.115, 0.01, -0.09, -0.18][row];
      const r = [0.1, 0.19, 0.245, 0.26, 0.225][row];
      lock(Math.sin(a) * r, y, Math.cos(a) * r - 0.035, 0.062, 0.062, 0.062);
    }
  }
  if (style === 'bob') curtain(-0.15, 1.06);
  if (style === 'comprido') curtain(-0.34, 1.02, 2.2);
  if (style === 'rabo') {
    const tail = new THREE.Group();
    tail.position.set(0, covered ? 0.02 : 0.1, -R * 1.02);
    head.add(tail);
    put(tail, ring(0.036, 0.015, 18).rotateX(1.1), plain(look.hat.color2));
    [[0, -0.05, 0.05], [-0.06, -0.075, 0.058], [-0.14, -0.08, 0.055], [-0.215, -0.07, 0.042], [-0.27, -0.055, 0.026]].forEach(([y, z, r]) => lock(0, y, z, r, 0.062, r, 0, tail));
    swing.push({ part: tail, amount: 0.35 });
  }
  if (style === 'trancas') for (const s of [-1, 1]) {
    const tail = new THREE.Group();
    tail.position.set(s * R * 0.92, -0.06, 0.0);
    head.add(tail);
    for (let i = 0; i < 6; i++) lock(s * 0.012, -i * 0.052, 0.02, 0.041 - i * 0.003, 0.037, 0.038 - i * 0.003, (i % 2 ? 1 : -1) * 0.35, tail);
    put(tail, ring(0.02, 0.01, 14), plain(look.hat.color2), s * 0.012, -0.292, 0.02);
    lock(s * 0.012, -0.322, 0.02, 0.022, 0.032, 0.022, 0, tail);
    swing.push({ part: tail, amount: 0.3 });
  }
  if (style === 'rastas') {
    for (let i = 0; i < 15; i++) {
      const a = 0.85 + (i / 14) * (Math.PI * 2 - 1.7);
      const strand = new THREE.Group();
      strand.position.set(Math.sin(a) * R * 1.02, 0.05, Math.cos(a) * R - 0.015);
      head.add(strand);
      put(strand, new THREE.CapsuleGeometry(0.021, 0.2 + (i % 3) * 0.03, 4, 10).translate(0, -0.13, 0), hair).rotation.set(-Math.cos(a) * 0.14, 0, Math.sin(a) * 0.14);
      if (i % 4 === 1) put(strand, ring(0.022, 0.008, 12), plain('#ffc94d', 0.4), Math.sin(a) * 0.024, -0.19, Math.cos(a) * 0.024);
      swing.push({ part: strand, amount: 0.12 });
    }
  }

  const fringe = { madeixas: [[-0.085, 0.118, 0.052, 0.034, 0.5], [0, 0.128, 0.058, 0.034, 0], [0.088, 0.117, 0.052, 0.034, -0.5]], reta: [[-0.115, 0.082, 0.036, 0.05, 0.15], [-0.06, 0.09, 0.038, 0.047, 0], [0, 0.093, 0.038, 0.045, 0], [0.06, 0.09, 0.038, 0.047, 0], [0.115, 0.082, 0.036, 0.05, -0.15]], lado: [[-0.075, 0.13, 0.05, 0.03, 0.3], [0.02, 0.122, 0.085, 0.038, -0.3], [0.1, 0.085, 0.06, 0.036, -0.85]], cortina: [[-0.06, 0.128, 0.062, 0.03, 0.62], [-0.125, 0.07, 0.056, 0.027, 1.2], [0.06, 0.128, 0.062, 0.03, -0.62], [0.125, 0.07, 0.056, 0.027, -1.2]] }[look.fringe] ?? [];
  for (const [x, y, w, h, turn] of fringe) {
    const m = put(spot(head, x, y, 0.004), ball(1, 18, 12).scale(w, h, 0.024), hair);
    m.rotation.z = turn;
  }
  return swing;
}
