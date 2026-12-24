import * as THREE from 'three';
import { ball, lathe, put, sleeve } from './shapes.js';
import { plain } from './fabric.js';

export const HEAD_R = 0.2;
const lerp = THREE.MathUtils.lerp;

/** As medidas do corpo a partir das barras do editor (metros, com a anca em y = 0). */
export function measure(look) {
  const wide = lerp(0.86, 1.3, look.build);
  const hip = lerp(0.118, 0.168, look.hips) * wide;
  const shoulder = lerp(0.118, 0.172, look.shoulders) * wide;
  const chest = lerp(shoulder * 0.93, shoulder, 0.5) * 0.98;
  const waist = Math.min(hip, chest) * lerp(0.93, 0.78, look.hips * 0.6 + (1 - look.build) * 0.4);
  const points = [[hip * 0.72, -0.1], [hip, -0.02], [hip * 0.95, 0.05], [waist, 0.16], [chest, 0.3], [shoulder * 0.9, 0.38], [0.062, 0.43], [0.052, 0.47]];
  const curve = new THREE.SplineCurve(points.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(80);
  /** Raio do tronco à altura `y`. */
  const radius = (y) => {
    let best = curve[0];
    for (const p of curve) if (Math.abs(p.y - y) < Math.abs(best.y - y)) best = p;
    return best.x;
  };
  const flat = 0.78;
  const bust = look.bust * 0.06;
  const swell = (y) => bust * Math.exp(-(((y - 0.268) / 0.062) ** 2));
  return {
    swell,
    /** A frente do tronco à altura `y`, com `out` de roupa. */
    front: (y, out = 0) => (radius(y) + out) * flat + swell(y),
    hip, waist, chest, shoulder, radius, points, flat, bust,
    thigh: 0.35, shin: 0.33, ankle: 0.08,
    thighR: 0.066 * wide * lerp(0.95, 1.12, look.hips), kneeR: 0.05 * wide, shinR: 0.043 * wide, ankleR: 0.034,
    upperArm: 0.21, foreArm: 0.2, armR: 0.04 * wide * lerp(0.95, 1.15, look.shoulders), elbowR: 0.034 * wide, wristR: 0.028,
    headScale: lerp(0.88, 1.16, look.head), height: lerp(0.9, 1.1, look.height),
  };
}

/**
 * Casca à volta do tronco entre duas alturas, para a roupa assentar em qualquer
 * corpo. `gap` abre-a à frente, `close` fecha-a em baixo e `bib` deixa só um peitilho.
 */
export function torsoShell(m, y0, y1, out, { gap = 0, flare = 0, close = false, bib = 0 } = {}) {
  const pts = [];
  const n = 22;
  for (let i = 0; i <= n; i++) {
    const y = lerp(y0, y1, i / n);
    pts.push([m.radius(y) + out + flare * (1 - i / n) ** 2, y]);
  }
  if (close) pts.unshift([0.0001, y0 - out - 0.012]);
  const geo = lathe(pts, { gap: bib ? Math.PI * 2 - bib : gap, flat: m.flat, smooth: false });
  return shapeBust(bib ? geo.rotateY(Math.PI) : geo, m);
}

/** Avança a frente do tronco à altura do peito. Serve à pele e à roupa por igual. */
function shapeBust(geo, m) {
  if (!m.bust) return geo;
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    if (z <= 0) continue;
    const front = Math.min(1, z / (m.chest * m.flat * 0.6));
    pos.setZ(i, z + m.swell(y) * front * Math.exp(-((x / (m.chest * 0.85)) ** 4)));
  }
  geo.computeVertexNormals();
  return geo;
}

/** Esqueleto e pele. Devolve as articulações, a que a roupa se prende. */
export function buildBody(look) {
  const m = measure(look);
  const skin = plain(look.skin, 0.68);
  const root = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = m.thigh + m.shin + m.ankle;
  root.add(hips);

  const spine = new THREE.Group();
  hips.add(spine);
  put(spine, shapeBust(lathe(m.points, { flat: m.flat }), m), skin);

  const legs = [-1, 1].map((side) => {
    const hip = new THREE.Group();
    hip.position.set(side * m.hip * 0.5, -0.02, 0);
    hips.add(hip);
    put(hip, sleeve(m.thighR, m.kneeR, m.thigh - 0.02), skin);
    const knee = new THREE.Group();
    knee.position.y = -m.thigh + 0.02;
    hip.add(knee);
    put(knee, sleeve(m.kneeR, m.ankleR, m.shin), skin);
    put(knee, ball(m.shinR, 14, 10).scale(1, 2.2, 1), skin, 0, -0.1, -0.012);
    const foot = new THREE.Group();
    foot.position.y = -m.shin;
    knee.add(foot);
    return { hip, knee, foot, side };
  });

  const arms = [-1, 1].map((side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * (m.shoulder * 0.93), 0.355, 0);
    spine.add(shoulder);
    put(shoulder, sleeve(m.armR, m.elbowR, m.upperArm), skin);
    const elbow = new THREE.Group();
    elbow.position.y = -m.upperArm;
    shoulder.add(elbow);
    put(elbow, sleeve(m.elbowR, m.wristR, m.foreArm), skin);
    const hand = new THREE.Group();
    hand.position.y = -m.foreArm - 0.03;
    elbow.add(hand);
    put(hand, ball(0.037, 14, 10).scale(0.72, 1.15, 1), skin);
    put(hand, ball(0.015, 10, 8).scale(1, 1.7, 1), skin, -side * 0.006, 0.004, 0.033).rotation.x = -0.5;
    return { shoulder, elbow, hand, side };
  });

  const head = new THREE.Group();
  head.position.y = 0.47 + HEAD_R * 0.9 * m.headScale;
  head.scale.setScalar(m.headScale);
  spine.add(head);
  root.scale.setScalar(m.height);
  return { root, hips, spine, legs, arms, head, m, skin };
}
