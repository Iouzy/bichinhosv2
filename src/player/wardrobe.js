import * as THREE from 'three';
import { torsoShell, HEAD_R as R } from './body.js';
import { fabric, plain } from './fabric.js';
import { ball, cuff, lathe, pleats, put, ring, sleeve } from './shapes.js';

const DOUBLE = { side: THREE.DoubleSide };

/** Mangas até `length` (0 a 2: 1 é o cotovelo). */
function sleeves(rig, material, length, out) {
  const { m } = rig;
  for (const { shoulder, elbow } of rig.arms) {
    const up = Math.min(1, length);
    if (length >= 1) put(shoulder, sleeve(m.armR + out, m.elbowR + out, m.upperArm), material);
    else put(shoulder, cuff(m.armR + out, THREE.MathUtils.lerp(m.armR, m.elbowR, up) + out * 1.6, m.upperArm * up), material);
    if (length > 1) put(elbow, cuff(m.elbowR + out, m.wristR + out * 1.5, m.foreArm * (length - 1)), material);
  }
}

/** Pernas de calças até `length` (0 a 2: 1 é o joelho). `wide` alarga a bainha. */
function legs(rig, material, length, out, wide = 0) {
  const { m } = rig;
  if (rig.tuck) [length, wide] = [Math.min(length, 1.1), 0]; // por dentro das botas altas
  put(rig.hips, torsoShell(m, -0.098, 0.115, out, { close: true }), material);
  for (const { hip, knee } of rig.legs) {
    if (length >= 1) put(hip, sleeve(m.thighR + out, m.kneeR + out + wide * 0.3, m.thigh - 0.02), material);
    else put(hip, cuff(m.thighR + out * 1.2, m.thighR + out * 1.6, m.thigh * length), material);
    if (length > 1) put(knee, cuff(m.kneeR + out + wide * 0.3, Math.max(m.ankleR + out * 1.6, 0.061) + wide, m.shin * (length - 1)), material);
  }
}

/** Saia da cintura até `length` metros abaixo dela. Balança com o andar. */
function skirt(rig, item, length, spread, options) {
  const { m } = rig;
  const g = new THREE.Group();
  g.position.y = 0.125;
  rig.hips.add(g);
  const top = m.radius(0.125) + 0.012;
  const hip = m.hip + 0.022;
  put(g, pleats([[top, 0.01], [hip + spread * 0.12, -0.13], [hip + spread * 0.55, -0.13 - (length - 0.13) * 0.5], [hip + spread, -length]], { flat: 0.88, ...options }), fabric(item, 6, 3, DOUBLE));
  put(g, ring(top, 0.012).scale(1, 1, 0.88), plain(item.color2));
  rig.swing.push({ part: g, amount: 0.05 });
  return g;
}

function collar(rig, material) {
  for (const s of [-1, 1]) {
    const c = put(rig.spine, new THREE.BoxGeometry(0.056, 0.012, 0.045), material, s * 0.037, 0.425, 0.052);
    c.rotation.set(0.85, s * 0.35, -s * 0.38);
  }
}

function buttons(rig, material, from, to, n, out) {
  const { m } = rig;
  for (let i = 0; i < n; i++) {
    const y = THREE.MathUtils.lerp(from, to, i / (n - 1));
    put(rig.spine, ball(1, 10, 8).scale(0.009, 0.009, 0.005), material, 0, y, m.front(y, out) + 0.001);
  }
}

const TOP = {
  tshirt(rig, it, cloth) {
    put(rig.spine, torsoShell(rig.m, 0.01, 0.405, 0.012), cloth);
    sleeves(rig, cloth, 0.62, 0.01);
  },
  manga(rig, it, cloth) {
    put(rig.spine, torsoShell(rig.m, 0.0, 0.41, 0.016), cloth);
    put(rig.spine, ring(rig.m.radius(0.01) + 0.012, 0.013).scale(1, 1, rig.m.flat), plain(it.color), 0, 0.004);
    sleeves(rig, cloth, 1.95, 0.012);
  },
  camisa(rig, it, cloth) {
    put(rig.spine, torsoShell(rig.m, 0.0, 0.415, 0.013), cloth);
    sleeves(rig, cloth, 1.92, 0.01);
    collar(rig, plain(it.color));
    buttons(rig, plain('#fff4e2', 0.4), 0.05, 0.37, 6, 0.014);
  },
  alcas(rig, it, cloth) {
    put(rig.spine, torsoShell(rig.m, 0.01, 0.325, 0.011), cloth);
    for (const s of [-1, 1]) {
      const strap = put(rig.spine, new THREE.TorusGeometry(0.093, 0.011, 8, 20, Math.PI).rotateY(Math.PI / 2), cloth, s * rig.m.shoulder * 0.52, 0.32, 0);
      strap.scale.set(1, 0.92, rig.m.chest * rig.m.flat / 0.1);
    }
  },
  gola(rig, it, cloth) {
    put(rig.spine, torsoShell(rig.m, 0.0, 0.415, 0.014), cloth);
    for (const y of [0.425, 0.448]) put(rig.spine, ring(0.057, 0.0155), plain(it.color), 0, y);
    sleeves(rig, cloth, 1.95, 0.011);
  },
  capuz(rig, it, cloth) {
    const { m } = rig;
    const trim = plain(it.color2);
    put(rig.spine, torsoShell(m, -0.02, 0.41, 0.023), cloth);
    put(rig.spine, ring(m.radius(-0.01) + 0.018, 0.015).scale(1, 1, m.flat), trim, 0, -0.018);
    sleeves(rig, cloth, 1.95, 0.017);
    put(rig.spine, new THREE.TorusGeometry(0.088, 0.034, 10, 28).rotateX(Math.PI / 2 - 0.35).scale(1.1, 1, 1), plain(it.color), 0, 0.425, -0.018);
    put(rig.spine, ball(1, 18, 12).scale(0.095, 0.075, 0.045), plain(it.color), 0, 0.37, -m.chest * m.flat - 0.035);
    put(rig.spine, new THREE.CapsuleGeometry(0.036, 0.085, 4, 14).rotateZ(Math.PI / 2).scale(1, 1, 0.3), trim, 0, 0.095, m.front(0.095, 0.024));
    for (const s of [-1, 1]) put(rig.spine, new THREE.CapsuleGeometry(0.005, 0.07, 3, 8), trim, s * 0.03, 0.345, m.front(0.33, 0.03));
  },
  croche(rig, it, cloth) {
    const { m } = rig;
    put(rig.spine, torsoShell(m, 0.17, 0.33, 0.012), cloth);
    for (const y of [0.18, 0.215, 0.25]) put(rig.spine, ring(m.radius(y) + 0.012, 0.007).scale(1, 1, m.flat), plain(it.color2), 0, y);
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      put(rig.spine, ball(0.014, 8, 6), plain(it.color2), Math.sin(a) * (m.radius(0.17) + 0.014), 0.163, Math.cos(a) * (m.radius(0.17) + 0.014) * m.flat);
    }
    for (const s of [-1, 1]) put(rig.spine, new THREE.TorusGeometry(0.093, 0.008, 8, 20, Math.PI).rotateY(Math.PI / 2), plain(it.color), s * m.shoulder * 0.5, 0.32, 0).scale.set(1, 0.95, (m.chest * m.flat) / 0.1);
  },
  folgada(rig, it, cloth) {
    const { m } = rig;
    put(rig.spine, torsoShell(m, -0.04, 0.39, 0.036), cloth);
    put(rig.spine, ring(m.radius(-0.03) + 0.026, 0.017).scale(1, 1, m.flat), plain(it.color2), 0, -0.035);
    put(rig.spine, ring(m.shoulder * 0.74, 0.014).scale(1, 1, 0.8), plain(it.color2), 0, 0.388).rotation.z = 0.12;
    sleeves(rig, cloth, 1.7, 0.03);
  },
  curtinho(rig, it, cloth) {
    const { m } = rig;
    put(rig.spine, torsoShell(m, 0.18, 0.385, 0.012), cloth);
    put(rig.spine, ring(m.radius(0.185) + 0.01, 0.009).scale(1, 1, m.flat), plain(it.color2), 0, 0.185);
    sleeves(rig, cloth, 0.35, 0.012);
  },
};

const BOTTOM = {
  calcas: (rig, it, cloth) => legs(rig, cloth, 1.95, 0.011),
  largas: (rig, it, cloth) => legs(rig, cloth, 2.08, 0.017, 0.045),
  calcoes: (rig, it, cloth) => legs(rig, cloth, 0.68, 0.016),
  justas: (rig, it, cloth) => legs(rig, cloth, 1.98, 0.006),
  evase(rig, it, cloth) {
    legs(rig, cloth, 1.2, 0.009);
    if (rig.tuck) return;
    const { m } = rig;
    for (const { knee } of rig.legs) put(knee, lathe([[m.kneeR + 0.012, 0.0], [m.kneeR + 0.014, -0.08], [m.ankleR + 0.05, -0.2], [0.125, -m.shin - 0.035]], { seg: 24 }), fabric(it, 4, 3, DOUBLE));
  },
  ganga(rig, it, cloth) {
    const { m } = rig;
    legs(rig, cloth, 1.85, 0.014, 0.008);
    put(rig.spine, torsoShell(m, 0.08, 0.185, 0.015), cloth);
    put(rig.spine, ring(m.radius(0.175) + 0.013, 0.012).scale(1, 1, m.flat), plain('#6b3f2a', 0.5), 0, 0.172);
    put(rig.spine, new THREE.TorusGeometry(0.018, 0.005, 6, 4).rotateZ(Math.PI / 4), plain('#ffc94d', 0.3), 0, 0.172, m.front(0.172, 0.03));
    if (!rig.tuck) for (const { knee } of rig.legs) put(knee, ring(0.07, 0.013, 22), plain(it.color2), 0, -m.shin * 0.85);
  },
  tutu(rig, it) {
    legs(rig, plain(it.color), 0.3, 0.008);
    for (const [y, spread, color] of [[0.03, 0.2, it.color2], [0.0, 0.225, it.color], [-0.03, 0.2, it.color2]]) {
      const { m } = rig;
      put(rig.hips, pleats([[m.radius(0.1) + 0.006, 0.11 + y * 0.3], [m.hip + spread * 0.6, 0.05 + y], [m.hip + spread, -0.03 + y]], { folds: 22, depth: 0.05, flat: 0.92 }), plain(color, 0.9, DOUBLE));
    }
  },
  kilt(rig, it) {
    const g = skirt(rig, it, 0.4, 0.06, { folds: 20, depth: 0.03 });
    const z = rig.m.hip * 0.88 + 0.05;
    put(g, new THREE.CapsuleGeometry(0.034, 0.03, 6, 14).scale(1, 1, 0.45), plain('#6b3f2a', 0.6), 0, -0.16, z);
    put(g, ball(1, 10, 8).scale(0.012, 0.012, 0.006), plain('#ffc94d', 0.3), 0, -0.14, z + 0.017);
  },
  saia: (rig, it) => skirt(rig, it, 0.33, 0.075, { folds: 14, depth: 0.045 }),
  saiaMidi: (rig, it) => skirt(rig, it, 0.5, 0.15, { folds: 11, depth: 0.05 }),
  saiaLonga: (rig, it) => skirt(rig, it, 0.77, 0.115, { folds: 9, depth: 0.045 }),
};

function bodice(rig, it, cloth) {
  put(rig.spine, torsoShell(rig.m, 0.1, 0.39, 0.013), cloth);
}

const DRESS = {
  curto(rig, it, cloth) {
    bodice(rig, it, cloth);
    sleeves(rig, cloth, 0.4, 0.013);
    skirt(rig, it, 0.36, 0.085, { folds: 10, depth: 0.04 });
  },
  rodado(rig, it, cloth) {
    bodice(rig, it, cloth);
    for (const { shoulder } of rig.arms) put(shoulder, ball(rig.m.armR * 1.75, 18, 12).scale(1, 0.85, 1), cloth, 0, -0.012);
    skirt(rig, it, 0.5, 0.2, { folds: 12, depth: 0.05 });
    put(rig.spine, ball(1, 12, 8).scale(0.03, 0.017, 0.012), plain(it.color2), 0, 0.125, rig.m.radius(0.125) * 0.88 + 0.022);
  },
  comprido(rig, it, cloth) {
    bodice(rig, it, cloth);
    sleeves(rig, cloth, 1.9, 0.011);
    skirt(rig, it, 0.78, 0.1, { folds: 8, depth: 0.04 });
  },
  baile(rig, it, cloth) {
    put(rig.spine, torsoShell(rig.m, 0.1, 0.325, 0.013), cloth);
    const frill = put(rig.spine, pleats([[rig.m.radius(0.33) + 0.012, 0.345], [rig.m.shoulder + 0.045, 0.31], [rig.m.shoulder + 0.05, 0.285]], { folds: 14, depth: 0.05, flat: 0.86 }), plain(it.color2, 0.8, DOUBLE));
    frill.castShadow = false;
    const g = skirt(rig, it, 0.82, 0.34, { folds: 10, depth: 0.055 });
    put(g, pleats([[rig.m.waist + 0.03, 0.005], [rig.m.hip + 0.13, -0.16], [rig.m.hip + 0.235, -0.34]], { folds: 10, depth: 0.06, flat: 0.9 }), plain(it.color2, 0.8, DOUBLE));
  },
  cha(rig, it, cloth) {
    const { m } = rig;
    // Decote em coração, alças largas e saia de roda com combinação
    put(rig.spine, torsoShell(m, 0.1, 0.33, 0.013), cloth);
    for (const s of [-1, 1]) {
      put(rig.spine, ball(1, 18, 12).scale(m.chest * 0.45, 0.034, 0.02), cloth, s * m.chest * 0.42, 0.322, m.front(0.315, -0.004));
      put(rig.spine, new THREE.TorusGeometry(0.093, 0.016, 8, 20, Math.PI).rotateY(Math.PI / 2), plain(it.color2), s * m.shoulder * 0.62, 0.32, 0).scale.set(1.3, 0.95, (m.chest * m.flat) / 0.1);
    }
    const g = skirt(rig, it, 0.5, 0.24, { folds: 13, depth: 0.05 });
    put(g, pleats([[m.hip + 0.2, -0.42], [m.hip + 0.235, -0.5], [m.hip + 0.25, -0.54]], { folds: 13, depth: 0.05, flat: 0.88 }), plain('#ffffff', 0.9, DOUBLE));
    put(rig.spine, torsoShell(m, 0.105, 0.145, 0.02), plain(it.color2));
    for (const s of [-1, 1]) put(rig.spine, new THREE.ConeGeometry(0.04, 0.075, 14).rotateZ(s * Math.PI / 2).scale(1, 1, 0.45), plain(it.color2), s * 0.036, 0.13, -m.radius(0.13) * m.flat - 0.035);
  },
  cetim(rig, it) {
    const { m } = rig;
    const satin = { ...DOUBLE, roughness: 0.32 };
    put(rig.spine, torsoShell(m, 0.1, 0.315, 0.01), fabric(it, 5, 3, satin));
    for (const s of [-1, 1]) put(rig.spine, new THREE.TorusGeometry(0.093, 0.0055, 8, 20, Math.PI).rotateY(Math.PI / 2), plain(it.color2, 0.4), s * m.shoulder * 0.5, 0.31, 0).scale.set(1, 1, (m.chest * m.flat) / 0.1);
    put(rig.spine, ring(m.radius(0.312) + 0.011, 0.006).scale(1, 1, m.flat), plain(it.color2, 0.4), 0, 0.314);
    const g = new THREE.Group();
    g.position.y = 0.125;
    rig.hips.add(g);
    put(g, pleats([[m.radius(0.125) + 0.01, 0.01], [m.hip + 0.022, -0.13], [m.hip + 0.03, -0.36], [m.hip + 0.075, -0.64]], { folds: 7, depth: 0.05, flat: 0.88 }), fabric(it, 6, 4, satin));
    put(g, pleats([[m.hip + 0.066, -0.62], [m.hip + 0.085, -0.672]], { folds: 16, depth: 0.05, flat: 0.88 }), plain(it.color2, 0.5, DOUBLE));
    rig.swing.push({ part: g, amount: 0.05 });
  },
  renda(rig, it, cloth) {
    const { m } = rig;
    const lace = plain(it.color2, 0.9, DOUBLE);
    bodice(rig, it, cloth);
    put(rig.spine, pleats([[0.072, 0.42], [m.shoulder * 0.86, 0.385], [m.shoulder * 1.0, 0.335]], { folds: 16, depth: 0.05, flat: 0.86 }), lace);
    for (const { shoulder, elbow } of rig.arms) {
      put(shoulder, sleeve(m.armR + 0.012, m.elbowR + 0.018, m.upperArm), cloth);
      put(elbow, pleats([[m.elbowR + 0.018, 0.01], [m.wristR + 0.045, -0.11], [m.wristR + 0.075, -0.17]], { folds: 7, depth: 0.09 }), lace);
    }
    const g = skirt(rig, it, 0.52, 0.12, { folds: 10, depth: 0.045 });
    for (const [y, r] of [[-0.42, 0.115], [-0.56, 0.16]]) put(g, pleats([[m.hip + r - 0.02, y], [m.hip + r + 0.03, y - 0.12], [m.hip + r + 0.05, y - 0.2]], { folds: 18, depth: 0.05, flat: 0.88 }), lace);
    put(rig.spine, ring(m.radius(0.125) + 0.02, 0.009).scale(1, 1, m.flat), plain('#8a5a3a'), 0, 0.125);
  },
  baileRetro(rig, it) {
    const { m } = rig;
    const satin = { ...DOUBLE, roughness: 0.35 };
    const shine = plain(it.color2, 0.35, DOUBLE);
    put(rig.spine, torsoShell(m, 0.1, 0.37, 0.013), fabric(it, 5, 3, satin));
    for (const { shoulder } of rig.arms) {
      put(shoulder, ball(m.armR * 2.35, 22, 16).scale(1, 0.92, 1), plain(it.color, 0.35), 0, -0.018);
      put(shoulder, ring(m.armR + 0.02, 0.01, 20), shine, 0, -0.1);
    }
    const g = skirt(rig, it, 0.36, 0.26, { folds: 9, depth: 0.02 });
    put(g, pleats([[m.hip + 0.283, -0.325], [m.hip + 0.32, -0.38], [m.hip + 0.34, -0.45]], { folds: 20, depth: 0.05, flat: 0.88 }), shine);
    // O laço enorme na anca
    const bow = new THREE.Group();
    bow.position.set(m.hip * 0.75, 0.0, m.hip * 0.88 + 0.03);
    bow.rotation.set(0, 0.5, -0.25);
    g.add(bow);
    for (const s of [-1, 1]) {
      put(bow, new THREE.ConeGeometry(0.075, 0.13, 18).rotateZ(s * Math.PI / 2).scale(1, 1, 0.5), plain(it.color2, 0.35), s * 0.066);
      put(bow, new THREE.CapsuleGeometry(0.025, 0.12, 4, 12).scale(1, 1, 0.35), plain(it.color2, 0.35), s * 0.045, -0.1).rotation.z = s * 0.35;
    }
    put(bow, ball(0.03), plain(it.color2, 0.35), 0, 0, 0.012);
  },
  sereia(rig, it, cloth) {
    const { m } = rig;
    put(rig.spine, torsoShell(m, 0.1, 0.33, 0.013), cloth);
    const g = new THREE.Group();
    g.position.y = 0.125;
    rig.hips.add(g);
    put(g, lathe([[m.radius(0.125) + 0.012, 0.01], [m.hip + 0.024, -0.13], [m.hip + 0.03, -0.32], [m.hip + 0.018, -0.5]], { flat: 0.88, seg: 48 }), fabric(it, 6, 3, DOUBLE));
    put(g, pleats([[m.hip + 0.016, -0.47], [m.hip + 0.07, -0.62], [m.hip + 0.19, -0.79]], { folds: 11, depth: 0.09, flat: 0.92 }), plain(it.color2, 0.8, DOUBLE));
    rig.swing.push({ part: g, amount: 0.04 });
    put(rig.spine, new THREE.TorusGeometry(0.093, 0.013, 8, 20, Math.PI).rotateY(Math.PI / 2), plain(it.color2), m.shoulder * 0.5, 0.32, 0).scale.set(1, 0.95, (m.chest * m.flat) / 0.1);
  },
  folhos(rig, it, cloth) {
    const { m } = rig;
    bodice(rig, it, cloth);
    for (const { shoulder } of rig.arms) put(shoulder, pleats([[m.armR + 0.008, 0.03], [m.armR + 0.035, -0.02], [m.armR + 0.05, -0.06]], { folds: 8, depth: 0.09 }), plain(it.color2, 0.85, DOUBLE));
    const g = skirt(rig, it, 0.3, 0.09, { folds: 12, depth: 0.05 });
    put(g, pleats([[m.hip + 0.05, -0.2], [m.hip + 0.12, -0.36], [m.hip + 0.15, -0.45]], { folds: 13, depth: 0.05, flat: 0.88 }), plain(it.color2, 0.85, DOUBLE));
    put(g, pleats([[m.hip + 0.09, -0.36], [m.hip + 0.16, -0.5], [m.hip + 0.2, -0.61]], { folds: 14, depth: 0.05, flat: 0.88 }), fabric(it, 8, 2, DOUBLE));
  },
  quimono(rig, it, cloth) {
    const { m } = rig;
    const trim = plain(it.color2, 0.8);
    bodice(rig, it, cloth);
    const g = new THREE.Group();
    g.position.y = 0.125;
    rig.hips.add(g);
    put(g, lathe([[m.radius(0.125) + 0.012, 0.01], [m.hip + 0.03, -0.13], [m.hip + 0.04, -0.45], [m.hip + 0.045, -0.79]], { flat: 0.88, seg: 48 }), fabric(it, 6, 4, DOUBLE));
    rig.swing.push({ part: g, amount: 0.04 });
    put(rig.spine, torsoShell(m, 0.08, 0.205, 0.03), trim);
    put(rig.spine, ring(m.radius(0.145) + 0.032, 0.009).scale(1, 1, m.flat), plain(it.color), 0, 0.145);
    put(rig.spine, new THREE.BoxGeometry(0.17, 0.12, 0.05), trim, 0, 0.17, -m.radius(0.17) * m.flat - 0.045);
    for (const s of [-1, 1]) {
      const band = put(rig.spine, new THREE.CapsuleGeometry(0.014, 0.19, 4, 10).scale(1, 1, 0.5), trim, s * 0.034, 0.312, m.front(0.31, 0.017));
      band.rotation.set(-0.2, 0, -s * 0.36);
    }
    for (const { shoulder, elbow } of rig.arms) {
      put(shoulder, sleeve(m.armR + 0.017, m.elbowR + 0.03, m.upperArm), cloth);
      put(elbow, lathe([[m.elbowR + 0.03, 0.02], [0.075, -0.08], [0.095, -0.15]], { seg: 20 }), fabric(it, 3, 2, DOUBLE)).scale.x = 0.62;
    }
  },
  macacao(rig, it, cloth) {
    const { m } = rig;
    legs(rig, cloth, 2.02, 0.016, 0.02);
    put(rig.spine, torsoShell(m, 0.08, 0.41, 0.016), cloth);
    sleeves(rig, cloth, 0.7, 0.016);
    collar(rig, plain(it.color));
    put(rig.spine, ring(m.radius(0.12) + 0.018, 0.014).scale(1, 1, m.flat), plain(it.color2), 0, 0.12);
    buttons(rig, plain(it.color2, 0.4), 0.17, 0.37, 4, 0.017);
  },
  jardineiras(rig, it, cloth) {
    legs(rig, cloth, 1.9, 0.017);
    const { m } = rig;
    put(rig.spine, torsoShell(m, 0.09, 0.2, 0.021), cloth);
    put(rig.spine, torsoShell(m, 0.19, 0.325, 0.023, { bib: 1.7 }), fabric(it, 5, 3, DOUBLE));
    for (const s of [-1, 1]) {
      put(rig.spine, new THREE.TorusGeometry(0.1, 0.012, 8, 20, Math.PI).rotateY(Math.PI / 2), cloth, s * 0.062, 0.315, 0).scale.set(1, 1, (m.chest * m.flat + 0.02) / 0.1);
      put(rig.spine, ball(1, 10, 8).scale(0.014, 0.014, 0.007), plain('#ffc94d', 0.35), s * 0.062, 0.312, m.front(0.31, 0.03));
    }
  },
};

const COAT = {
  casaco(rig, it, cloth) {
    put(rig.spine, torsoShell(rig.m, -0.06, 0.41, 0.03, { gap: 0.75, flare: 0.012 }), cloth);
    sleeves(rig, cloth, 1.88, 0.022);
    put(rig.spine, lathe([[0.066, 0.4], [0.085, 0.43], [0.072, 0.46]], { gap: 1.1 }), plain(it.color2, 0.85, DOUBLE));
  },
  gabardina(rig, it, cloth) {
    put(rig.spine, torsoShell(rig.m, 0.09, 0.412, 0.032, { gap: 0.4 }), cloth);
    const g = new THREE.Group();
    g.position.y = 0.12;
    rig.hips.add(g);
    put(g, lathe([[rig.m.radius(0.12) + 0.032, 0.01], [rig.m.hip + 0.04, -0.13], [rig.m.hip + 0.1, -0.46]], { gap: 0.5, flat: 0.88 }), cloth);
    put(rig.spine, ring(rig.m.radius(0.12) + 0.035, 0.016).scale(1, 1, rig.m.flat), plain(it.color2), 0, 0.12);
    rig.swing.push({ part: g, amount: 0.05 });
    sleeves(rig, cloth, 1.9, 0.024);
    put(rig.spine, lathe([[0.068, 0.4], [0.098, 0.43], [0.085, 0.462]], { gap: 1.2 }), cloth);
  },
  blusao(rig, it, cloth) {
    const { m } = rig;
    const seam = plain(it.color2);
    put(rig.spine, torsoShell(m, 0.07, 0.408, 0.03, { gap: 0.7 }), cloth);
    put(rig.spine, torsoShell(m, 0.05, 0.09, 0.034, { gap: 0.7 }), plain(it.color, 0.9, DOUBLE));
    sleeves(rig, cloth, 1.85, 0.022);
    put(rig.spine, lathe([[0.066, 0.4], [0.1, 0.425], [0.088, 0.452]], { gap: 1.1 }), plain(it.color, 0.9, DOUBLE));
    for (const s of [-1, 1]) {
      const x = s * m.chest * 0.6;
      const pocket = put(rig.spine, new THREE.BoxGeometry(0.056, 0.03, 0.008), plain(it.color), x, 0.3, m.front(0.3, 0.028) * 0.86);
      pocket.rotation.y = s * 0.55;
      put(rig.spine, ball(0.007, 8, 6), plain('#ffc94d', 0.3), x, 0.293, m.front(0.3, 0.036) * 0.88);
    }
    for (const { elbow } of rig.arms) put(elbow, ring(m.wristR + 0.03, 0.01, 18), seam, 0, -m.foreArm * 0.83);
  },
  cabedal(rig, it) {
    const { m } = rig;
    const hide = plain(it.color, 0.3, DOUBLE);
    const metal = () => plain(it.color2, 0.25, { metalness: 0.4 });
    put(rig.spine, torsoShell(m, 0.05, 0.41, 0.03, { gap: 0.6 }), hide);
    sleeves(rig, plain(it.color, 0.3), 1.9, 0.022);
    for (const s of [-1, 1]) {
      const lapel = put(rig.spine, new THREE.BoxGeometry(0.052, 0.13, 0.01), plain(it.color, 0.3), s * 0.06, 0.35, m.front(0.34, 0.034) * 0.96);
      lapel.rotation.set(-0.15, s * 0.4, s * 0.45);
      put(rig.spine, ball(0.007, 8, 6), metal(), s * 0.08, 0.325, m.front(0.33, 0.042) * 0.95);
      put(rig.spine, new THREE.CapsuleGeometry(0.004, 0.26, 3, 6), metal(), s * 0.052, 0.17, m.front(0.17, 0.034) * 0.97);
    }
    put(rig.spine, torsoShell(m, 0.05, 0.085, 0.036, { gap: 0.5 }), hide);
    put(rig.spine, new THREE.TorusGeometry(0.018, 0.005, 6, 4).rotateZ(Math.PI / 4), metal(), 0.055, 0.067, m.front(0.067, 0.044) * 0.96);
    put(rig.spine, lathe([[0.066, 0.4], [0.092, 0.43], [0.08, 0.465]], { gap: 1.3 }), hide);
  },
  pelinho(rig, it, cloth) {
    const { m } = rig;
    const fluff = plain(it.color, 1);
    put(rig.spine, torsoShell(m, 0.02, 0.4, 0.036, { gap: 0.8 }), cloth);
    for (let row = 0; row < 7; row++) for (let i = 0; i < 17; i++) {
      const y = 0.035 + row * 0.058;
      const a = 0.45 + ((i + (row % 2) * 0.5) / 17) * (Math.PI * 2 - 0.9);
      const r = m.radius(y) + 0.034;
      put(rig.spine, ball(0.036, 8, 6), fluff, Math.sin(a) * r, y, Math.cos(a) * r * m.flat);
    }
    for (const { shoulder, elbow } of rig.arms) {
      for (let i = 0; i < 5; i++) put(shoulder, ball(m.armR + 0.028, 12, 8).scale(1, 0.75, 1), fluff, 0, -i * 0.045);
      for (let i = 0; i < 4; i++) put(elbow, ball(m.elbowR + 0.03, 12, 8).scale(1, 0.75, 1), fluff, 0, -i * 0.044);
    }
    for (let i = 0; i < 11; i++) {
      const a = 0.65 + (i / 10) * (Math.PI * 2 - 1.3);
      put(rig.spine, ball(0.042, 10, 8), plain(it.color2, 1), Math.sin(a) * 0.092, 0.425, Math.cos(a) * 0.082);
    }
  },
  colete(rig, it, cloth) {
    put(rig.spine, torsoShell(rig.m, 0.0, 0.385, 0.026, { gap: 0.5 }), cloth);
  },
  blazer(rig, it, cloth) {
    const { m } = rig;
    put(rig.spine, torsoShell(m, -0.05, 0.405, 0.026, { gap: 0.55, flare: 0.01 }), cloth);
    sleeves(rig, cloth, 1.9, 0.019);
    for (const s of [-1, 1]) {
      const lapel = put(rig.spine, new THREE.BoxGeometry(0.034, 0.17, 0.007), plain(it.color2), s * 0.052, 0.32, m.front(0.32, 0.03) * 0.97);
      lapel.rotation.set(-0.12, s * 0.35, s * 0.2);
    }
  },
};

/** Calçado: monta um pé (origem no tornozelo, a 8 cm do chão). */
const SHOES = {
  descalco(f, it, rig) {
    put(f, ball(1, 16, 12).scale(0.038, 0.032, 0.075), rig.skin, 0, -0.05, 0.035);
    put(f, ball(1, 12, 10).scale(0.033, 0.04, 0.036), rig.skin, 0, -0.035, -0.012);
  },
  tenis(f, it) {
    const cloth = plain(it.color);
    put(f, ball(1, 18, 12).scale(0.047, 0.045, 0.088), cloth, 0, -0.037, 0.034);
    put(f, new THREE.CylinderGeometry(0.043, 0.046, 0.055, 18), cloth, 0, -0.012, -0.012);
    put(f, new THREE.CapsuleGeometry(0.048, 0.076, 4, 18).rotateX(Math.PI / 2).scale(1, 0.32, 1), plain(it.color2), 0, -0.066, 0.034);
    for (const z of [0.03, 0.052]) put(f, new THREE.CapsuleGeometry(0.004, 0.036, 3, 6).rotateZ(Math.PI / 2), plain(it.color2), 0, 0.004 - (z - 0.03) * 0.5, z);
  },
  galochas(f, it, rig) {
    const rubber = plain(it.color, 0.28);
    const calf = Math.max(0.056, rig.m.shinR + 0.017);
    put(f, lathe([[0.048, -0.04], [0.05, 0.05], [calf, 0.15], [calf, 0.178]], { seg: 22 }), rubber, 0, 0, -0.006);
    put(f, ball(1, 18, 12).scale(0.05, 0.048, 0.092), rubber, 0, -0.035, 0.034);
    put(f, ring(calf, 0.009, 22), plain(it.color2, 0.4), 0, 0.175, -0.006);
  },
  botas(f, it, rig) {
    const leather = plain(it.color, 0.55);
    const [calf, ankle] = [Math.max(0.052, rig.m.shinR + 0.015), rig.m.ankleR + 0.014];
    put(f, lathe([[ankle, -0.04], [ankle, 0.03], [calf, 0.12], [calf - 0.001, 0.126]], { seg: 22 }), leather, 0, 0, -0.006);
    put(f, ball(1, 18, 12).scale(0.046, 0.044, 0.09), leather, 0, -0.035, 0.036);
    put(f, new THREE.BoxGeometry(0.074, 0.02, 0.06), plain('#2c1d17'), 0, -0.07, -0.02);
    put(f, new THREE.CapsuleGeometry(0.044, 0.05, 4, 16).rotateX(Math.PI / 2).scale(1, 0.22, 1), plain('#2c1d17'), 0, -0.07, 0.05);
  },
  saltos(f, it, rig) {
    const shine = plain(it.color, 0.22);
    const arch = new THREE.Group();
    arch.rotation.x = 0.62;
    f.add(arch);
    put(arch, ball(1, 14, 10).scale(0.031, 0.026, 0.072), rig.skin, 0, -0.035, 0.04);
    put(arch, ball(1, 18, 12).scale(0.036, 0.024, 0.052), shine, 0, -0.041, 0.074);
    put(arch, new THREE.ConeGeometry(0.03, 0.05, 16).rotateX(Math.PI / 2).scale(1, 0.55, 1), shine, 0, -0.045, 0.133);
    put(arch, new THREE.BoxGeometry(0.044, 0.008, 0.13), shine, 0, -0.06, 0.03);
    put(arch, new THREE.CylinderGeometry(0.036, 0.034, 0.05, 18, 1, true, Math.PI / 2, Math.PI), plain(it.color, 0.22, DOUBLE), 0, -0.036, -0.006);
    put(f, new THREE.CylinderGeometry(0.013, 0.0065, 0.112, 10), shine, 0, -0.096, -0.036);
    put(f, ring(0.036, 0.005, 20), shine, 0, 0.012, 0);
  },
  cunha(f, it) {
    const leather = plain(it.color, 0.4);
    const arch = new THREE.Group();
    arch.rotation.x = 0.4;
    f.add(arch);
    put(arch, ball(1, 18, 12).scale(0.041, 0.038, 0.084), leather, 0, -0.036, 0.042);
    put(f, lathe([[0.043, -0.05], [0.041, 0.02], [0.047, 0.085], [0.046, 0.09]], { seg: 22 }), leather, 0, 0, -0.004);
    put(f, new THREE.CylinderGeometry(0.031, 0.026, 0.085, 14), plain(it.color2, 0.5), 0, -0.085, -0.02);
  },
  sabrinas(f, it, rig) {
    put(f, ball(1, 16, 12).scale(0.034, 0.03, 0.066), rig.skin, 0, -0.042, 0.03);
    put(f, new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58).scale(0.041, 0.042, 0.08), plain(it.color, 0.4, DOUBLE), 0, -0.036, 0.034);
    for (const s of [-1, 1]) put(f, ball(1, 10, 8).scale(0.013, 0.008, 0.007), plain(it.color2), s * 0.012, -0.034, 0.092);
  },
  sapatos(f, it) {
    const leather = plain(it.color, 0.32);
    put(f, ball(1, 18, 12).scale(0.043, 0.037, 0.09), leather, 0, -0.04, 0.037);
    put(f, new THREE.CylinderGeometry(0.041, 0.043, 0.04, 18), leather, 0, -0.022, -0.012);
    put(f, new THREE.CapsuleGeometry(0.044, 0.08, 4, 16).rotateX(Math.PI / 2).scale(1, 0.22, 1), plain(it.color2, 0.6), 0, -0.071, 0.036);
  },
  sandalias(f, it, rig) {
    SHOES.descalco(f, it, rig);
    put(f, new THREE.CapsuleGeometry(0.042, 0.075, 4, 16).rotateX(Math.PI / 2).scale(1, 0.2, 1), plain(it.color2), 0, -0.073, 0.034);
    for (const z of [0.015, 0.062]) put(f, new THREE.TorusGeometry(0.038, 0.008, 8, 18, Math.PI), plain(it.color, 0.5), 0, -0.058, z).scale.y = 0.9 - z * 3;
  },
  plataformas(f, it, rig) {
    const strap = plain(it.color, 0.35);
    put(f, ball(1, 16, 12).scale(0.036, 0.032, 0.07), rig.skin, 0, -0.045, 0.032);
    for (const [y, color] of [[-0.082, it.color2], [-0.108, it.color], [-0.132, it.color2]]) put(f, new THREE.CapsuleGeometry(0.045, 0.076, 4, 18).rotateX(Math.PI / 2).scale(1, 0.32, 1), plain(color, 0.6), 0, y, 0.032);
    for (const z of [0.04, 0.07]) put(f, new THREE.TorusGeometry(0.038, 0.01, 8, 18, Math.PI), strap, 0, -0.058, z).scale.y = 0.95 - z * 3;
    put(f, ring(0.036, 0.007, 20), strap, 0, 0.004, -0.004);
  },
  altas(f, it, rig) {
    const leather = plain(it.color, 0.38);
    const { m } = rig;
    put(f, lathe([[0.046, -0.04], [m.ankleR + 0.017, 0.03], [m.shinR + 0.014, 0.12], [m.shinR + 0.019, 0.2], [m.kneeR + 0.021, 0.3], [m.kneeR + 0.024, 0.31]], { seg: 24 }), plain(it.color, 0.38, DOUBLE));
    put(f, ball(1, 18, 12).scale(0.044, 0.042, 0.09), leather, 0, -0.036, 0.036);
    put(f, new THREE.BoxGeometry(0.07, 0.03, 0.055), plain(it.color2, 0.5), 0, -0.068, -0.022);
    put(f, new THREE.CapsuleGeometry(0.042, 0.06, 4, 16).rotateX(Math.PI / 2).scale(1, 0.22, 1), plain(it.color2, 0.5), 0, -0.071, 0.045);
    put(f, ring(m.kneeR + 0.021, 0.008, 24), plain(it.color2, 0.5), 0, 0.3);
  },
  boneca(f, it, rig) {
    const shine = plain(it.color, 0.2);
    put(f, ball(1, 16, 12).scale(0.036, 0.034, 0.07), rig.skin, 0, -0.04, 0.03);
    put(f, new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, Math.PI * 0.4, Math.PI * 0.6).scale(0.045, 0.045, 0.086), plain(it.color, 0.2, DOUBLE), 0, -0.034, 0.035);
    put(f, ball(1, 16, 10).scale(0.041, 0.028, 0.034), shine, 0, -0.03, 0.082);
    put(f, new THREE.TorusGeometry(0.038, 0.007, 8, 18, Math.PI), shine, 0, -0.03, 0.022);
    put(f, ball(0.008, 8, 6), plain('#ffc94d', 0.3), 0.038, -0.028, 0.022);
    put(f, new THREE.BoxGeometry(0.058, 0.026, 0.045), plain(it.color2, 0.4), 0, -0.07, -0.02);
  },
  patins(f, it, rig) {
    const boot = plain(it.color, 0.4);
    const calf = Math.max(0.054, rig.m.shinR + 0.016);
    put(f, lathe([[0.048, -0.04], [0.048, 0.04], [calf, 0.12], [calf - 0.001, 0.126]], { seg: 22 }), boot, 0, 0, -0.006);
    put(f, ball(1, 18, 12).scale(0.047, 0.044, 0.088), boot, 0, -0.035, 0.034);
    for (let i = 0; i < 4; i++) put(f, new THREE.CapsuleGeometry(0.005, 0.034, 3, 6).rotateZ(Math.PI / 2), plain(it.color2), 0, 0.09 - i * 0.032, 0.046 + (i > 2 ? 0.012 : 0));
    put(f, new THREE.BoxGeometry(0.06, 0.016, 0.17), plain(it.color2, 0.4), 0, -0.076, 0.025);
    for (const z of [-0.03, 0.08]) for (const s of [-1, 1]) put(f, new THREE.CylinderGeometry(0.026, 0.026, 0.024, 16).rotateZ(Math.PI / 2), plain(it.color2, 0.5), s * 0.034, -0.106, z);
    put(f, ball(0.02, 12, 8), plain(it.color2, 0.6), 0, -0.088, 0.122);
  },
  pantufas(f, it) {
    const fluff = plain(it.color, 1);
    put(f, ball(1, 20, 14).scale(0.06, 0.05, 0.098), fluff, 0, -0.032, 0.032);
    put(f, ring(0.045, 0.018, 20), fluff, 0, 0.004, -0.014);
    for (const s of [-1, 1]) {
      const ear = put(f, new THREE.CapsuleGeometry(0.013, 0.045, 4, 10), fluff, s * 0.024, 0.036, 0.06);
      ear.rotation.set(-0.5, 0, -s * 0.3);
      put(f, ball(0.007, 10, 8), plain('#2c1d17', 0.3), s * 0.022, -0.012, 0.117);
    }
    put(f, ball(0.009, 10, 8), plain(it.color2), 0, -0.026, 0.129);
  },
};
/** Quanto o salto levanta a pessoa. */
export const LIFT = { saltos: 0.072, cunha: 0.048, plataformas: 0.062, patins: 0.052 };

/** Meias, por baixo do calçado e das calças. */
const SOCKS = { curtas: 0.45, joelho: 1, collants: 2 };

function socks(rig, item, trousers) {
  const reach = trousers && SOCKS[item.id] ? SOCKS.curtas : SOCKS[item.id]; // por baixo das calças só se vê o tornozelo
  if (!reach) return;
  const { m } = rig;
  const cloth = fabric(item, 3, 4, DOUBLE);
  for (const { hip, knee } of rig.legs) {
    if (reach === 2) put(hip, sleeve(m.thighR + 0.003, m.kneeR + 0.003, m.thigh - 0.02), cloth);
    const top = reach >= 1 ? 0.02 : -m.shin * (1 - reach);
    const r = (y) => Math.max(THREE.MathUtils.lerp(m.kneeR, m.ankleR, -y / m.shin), Math.abs(y + 0.1) < 0.09 ? m.shinR : 0) + 0.006;
    put(knee, lathe([[r(top), top], [r(top - 0.06), top - 0.06], [r((top - m.shin) / 2), (top - m.shin) / 2], [r(-m.shin), -m.shin], [m.ankleR + 0.004, -m.shin - 0.02]], { seg: 20 }), cloth);
    if (reach < 2) put(knee, ring(r(top) + 0.001, 0.007, 20), plain(item.color2), 0, top);
  }
}

const TROUSERS = new Set(['calcas', 'largas', 'justas', 'evase', 'ganga']);

function gloves(rig, item) {
  if (item.id === 'nenhum') return;
  const { m } = rig;
  const cloth = plain(item.color, 0.7);
  for (const { elbow, hand, side } of rig.arms) {
    if (item.id === 'pulseiras') {
      for (const [y, color] of [[0.045, item.color], [0.062, item.color2], [0.079, item.color]]) put(hand, ring(m.wristR + 0.008, 0.0055, 20), plain(color, 0.25), 0, y);
      continue;
    }
    put(hand, ball(0.041, 14, 10).scale(0.76, 1.15, 1), cloth);
    put(hand, ball(0.018, 10, 8).scale(1, 1.6, 1), cloth, -side * 0.006, 0.004, 0.033).rotation.x = -0.5;
    const long = item.id === 'compridas';
    const top = long ? -0.01 : -m.foreArm + 0.035;
    put(elbow, lathe([[(long ? m.elbowR : m.wristR + 0.004) + 0.008, top], [m.wristR + 0.007, -m.foreArm - 0.015]], { seg: 18, smooth: false }), plain(item.color, 0.7, DOUBLE));
    put(elbow, ring((long ? m.elbowR : m.wristR + 0.004) + 0.008, 0.006, 20), plain(item.color2), 0, top);
  }
}

const BAG = {
  mao(rig, it) {
    const g = new THREE.Group();
    g.position.y = -0.05;
    g.scale.setScalar(1.4);
    rig.arms[0].hand.add(g);
    put(g, new THREE.TorusGeometry(0.045, 0.006, 8, 20, Math.PI).rotateY(Math.PI / 2), plain(it.color2, 0.4), 0, -0.025);
    put(g, new THREE.CapsuleGeometry(0.045, 0.075, 5, 14).rotateX(Math.PI / 2).scale(0.6, 1, 1), plain(it.color, 0.4), 0, -0.065);
    put(g, ball(0.012, 10, 8), plain(it.color2, 0.3), -0.028, -0.045);
    rig.swing.push({ part: g, amount: 0.3 });
  },
  tiracolo(rig, it) {
    const { m } = rig;
    const strap = put(rig.spine, new THREE.TorusGeometry(0.19, 0.0085, 8, 40).scale(1, 1.12, 1), plain(it.color2, 0.6), 0.01, 0.215, 0);
    strap.geometry.rotateY(Math.PI / 2);
    strap.scale.z = (m.chest * m.flat + 0.045 + m.bust) / 0.19;
    strap.rotation.z = 0.62;
    const g = new THREE.Group();
    g.position.set(m.hip + 0.04, 0.0, 0.075);
    g.rotation.y = -0.5;
    g.scale.setScalar(1.35);
    rig.spine.add(g);
    put(g, new THREE.CapsuleGeometry(0.05, 0.08, 5, 14).rotateX(Math.PI / 2).scale(0.55, 1, 1), plain(it.color, 0.5));
    put(g, ball(1, 14, 10).scale(0.012, 0.032, 0.07), plain(it.color2, 0.5), 0.022, 0.022);
    rig.swing.push({ part: g, amount: 0.12 });
  },
  cesto(rig, it) {
    const g = new THREE.Group();
    g.position.y = -0.045;
    g.scale.setScalar(1.35);
    rig.arms[0].hand.add(g);
    put(g, lathe([[0.05, -0.15], [0.068, -0.12], [0.075, -0.07]], { seg: 24 }), plain(it.color, 0.95, DOUBLE));
    put(g, new THREE.CylinderGeometry(0.066, 0.05, 0.05, 20), plain(it.color, 0.95), 0, -0.115);
    put(g, ring(0.075, 0.008, 24), plain(it.color2), 0, -0.072);
    put(g, new THREE.TorusGeometry(0.073, 0.006, 8, 24, Math.PI).rotateY(Math.PI / 2), plain(it.color, 0.95), 0, -0.07);
    for (const [x, z] of [[0.025, 0.02], [-0.03, 0.01], [0.0, -0.03]]) put(g, ball(0.027, 12, 10), plain(it.color2, 0.4), x, -0.078, z);
    rig.swing.push({ part: g, amount: 0.25 });
  },
};

/** Chapéus que tapam o cimo da cabeça: o cabelo por baixo tem de baixar. */
export const COVERS = new Set(['palha', 'gorro', 'bone', 'boina', 'cartola', 'bruxa', 'cozinha', 'vaqueiro', 'coco', 'natal', 'abaLarga']);

const HAT = {
  palha(h, it) {
    put(h, lathe([[0.0001, 0.145], [0.12, 0.14], [0.17, 0.08], [0.19, -0.01], [0.33, -0.035], [0.345, -0.045], [0.2, -0.026]]), fabric(it, 12, 6, DOUBLE));
    put(h, ring(0.187, 0.017), plain(it.color2), 0, 0.012);
  },
  gorro(h, it) {
    put(h, new THREE.SphereGeometry(R * 1.17, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), fabric(it, 8, 4), 0, -0.03);
    put(h, ring(R * 1.12, 0.032), plain(it.color2, 1), 0, -0.025);
    put(h, ball(0.052), plain(it.color2, 1), 0, 0.235);
  },
  bone(h, it) {
    put(h, new THREE.SphereGeometry(R * 1.13, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), fabric(it, 8, 4), 0, -0.03);
    const peak = put(h, new THREE.CylinderGeometry(0.17, 0.17, 0.014, 28, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, 0.95), plain(it.color2), 0, -0.022, 0.17);
    peak.rotation.x = 0.16;
    put(h, ball(0.016), plain(it.color2), 0, 0.197);
  },
  boina(h, it) {
    const b = put(h, ball(1, 30, 18).scale(R * 1.32, 0.075, R * 1.25), fabric(it, 5, 3), 0.028, 0.055, -0.015);
    b.rotation.z = -0.2;
    put(h, ring(R * 1.03, 0.016), plain(it.color2), 0, 0.0);
    put(h, new THREE.CapsuleGeometry(0.007, 0.022, 3, 8), plain(it.color), 0.045, 0.14, -0.015);
  },
  cartola(h, it) {
    put(h, lathe([[0.0001, 0.295], [0.17, 0.295], [0.18, 0.285], [0.158, 0.13], [0.172, -0.01], [0.27, -0.016], [0.28, -0.004], [0.27, -0.024], [0.17, -0.028]], { smooth: false }), fabric(it, 6, 3, DOUBLE));
    put(h, new THREE.CylinderGeometry(0.17, 0.176, 0.05, 32, 1, true), plain(it.color2), 0, 0.025);
  },
  bruxa(h, it) {
    put(h, lathe([[0.0001, 0.4], [0.045, 0.3], [0.1, 0.15], [0.185, 0.0], [0.33, -0.015], [0.345, -0.026], [0.19, -0.03]]), fabric(it, 6, 4, DOUBLE)).rotation.z = -0.06;
    put(h, ring(0.18, 0.018), plain(it.color2), 0, 0.015);
  },
  cozinha(h, it) {
    put(h, new THREE.CylinderGeometry(0.185, 0.175, 0.11, 32), plain(it.color), 0, 0.03);
    for (let i = 0; i < 8; i++) put(h, ball(0.085), plain(it.color), Math.sin(i * 0.785) * 0.115, 0.13, Math.cos(i * 0.785) * 0.115);
    put(h, ball(0.13), plain(it.color), 0, 0.15);
  },
  flores(h, it) {
    put(h, ring(R * 1.06, 0.012), plain('#4b8f3f'), 0, 0.01);
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2;
      const f = new THREE.Group();
      f.position.set(Math.sin(a) * R * 1.09, 0.016, Math.cos(a) * R * 1.09);
      f.rotation.y = a;
      h.add(f);
      for (let k = 0; k < 5; k++) put(f, ball(0.016, 10, 8), plain(i % 2 ? it.color : it.color2), Math.sin(k * 1.257) * 0.02, Math.cos(k * 1.257) * 0.02, 0.006);
      put(f, ball(0.012, 10, 8), plain('#ffc94d'), 0, 0, 0.016);
    }
  },
  laco(h, it) {
    const g = new THREE.Group();
    g.position.set(0.09, 0.075, 0.085);
    g.rotation.set(-0.4, 0.5, -0.4);
    h.add(g);
    for (const s of [-1, 1]) put(g, new THREE.ConeGeometry(0.052, 0.09, 18).rotateZ(s * Math.PI / 2).scale(1, 1, 0.5), fabric(it, 3, 2), s * 0.046);
    put(g, ball(0.024), plain(it.color2));
  },
  orelhas(h, it) {
    put(h, new THREE.TorusGeometry(R * 1.09, 0.011, 8, 32, Math.PI), plain(it.color), 0, -R * 0.5, 0.01);
    for (const s of [-1, 1]) {
      const e = new THREE.Group();
      e.position.set(s * 0.112, 0.125, 0.01);
      e.rotation.z = -s * 0.38;
      h.add(e);
      put(e, new THREE.ConeGeometry(0.057, 0.115, 20).scale(1, 1, 0.5), plain(it.color));
      put(e, new THREE.ConeGeometry(0.036, 0.075, 18).scale(1, 1, 0.4), plain(it.color2), 0, -0.012, 0.017);
    }
  },
  vaqueiro(h, it) {
    const brim = lathe([[0.19, -0.01], [0.27, -0.022], [0.34, -0.03], [0.345, -0.038], [0.27, -0.032], [0.18, -0.026]], { seg: 48 });
    const pos = brim.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, pos.getY(i) + (Math.abs(pos.getX(i)) / 0.345) ** 3 * 0.11 - (Math.abs(pos.getZ(i)) / 0.345) ** 3 * 0.02);
    brim.computeVertexNormals();
    put(h, brim, plain(it.color, 0.85, DOUBLE));
    const crown = lathe([[0.0001, 0.145], [0.08, 0.16], [0.14, 0.165], [0.172, 0.09], [0.192, -0.02]], { seg: 40 });
    const c = crown.attributes.position;
    for (let i = 0; i < c.count; i++) if (c.getY(i) > 0.09) c.setY(i, c.getY(i) - 0.05 * Math.exp(-((c.getX(i) / 0.05) ** 2)));
    crown.computeVertexNormals();
    put(h, crown, fabric(it, 8, 3, DOUBLE));
    put(h, ring(0.186, 0.014), plain(it.color2), 0, 0.01);
  },
  lencoCabeca(h, it) {
    const cloth = fabric(it, 6, 3, DOUBLE);
    put(h, new THREE.SphereGeometry(R * 1.13, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.52).rotateX(-0.42), cloth, 0, -0.085, -0.006);
    const knot = new THREE.Group();
    knot.position.set(0, -0.31, 0.125);
    h.add(knot);
    put(knot, ball(0.02), plain(it.color));
    for (const s of [-1, 1]) put(knot, new THREE.ConeGeometry(0.025, 0.09, 12).scale(1, 1, 0.4), plain(it.color), s * 0.03, -0.04).rotation.z = s * 0.5;
    put(h, new THREE.TorusGeometry(R * 1.09, 0.022, 10, 44).scale(1, 1.02, 1.5), plain(it.color), 0, -R * 0.5, 0.045).rotation.x = 0.14;
  },
  bandolete(h, it) {
    put(h, new THREE.TorusGeometry(R * 1.1, 0.02, 10, 36, Math.PI).scale(1, 1, 1.4), fabric(it, 10, 1), 0, -R * 0.48, 0.045);
  },
  rosas(h, it) {
    put(h, ring(R * 1.06, 0.012), plain('#4b8f3f'), 0, 0.01);
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * Math.PI * 2;
      const big = Math.cos(a) > 0 ? 1.2 : 0.9;
      const rose = new THREE.Group();
      rose.position.set(Math.sin(a) * R * 1.09, 0.02, Math.cos(a) * R * 1.09);
      rose.rotation.set(0.5, a, 0, 'YXZ');
      rose.scale.setScalar(big);
      h.add(rose);
      const color = i % 3 === 1 ? it.color2 : it.color;
      put(rose, ball(1, 14, 10).scale(0.04, 0.03, 0.04), plain(color, 0.75));
      put(rose, new THREE.TorusGeometry(0.024, 0.011, 8, 16).rotateX(Math.PI / 2), plain(color, 0.6), 0, 0.02);
      put(rose, ball(0.014, 10, 8), plain(color, 0.6), 0, 0.027);
      put(rose, ball(1, 10, 8).scale(0.03, 0.006, 0.014), plain('#5d9a4b'), 0.042, -0.006);
    }
  },
  abaLarga(h, it) {
    const brim = pleats([[0.18, 0.0], [0.33, -0.02], [0.46, -0.05]], { folds: 3, depth: 0.07 });
    put(h, brim, plain(it.color, 0.9, DOUBLE));
    put(h, lathe([[0.0001, 0.14], [0.12, 0.135], [0.175, 0.07], [0.19, -0.02]]), fabric(it, 8, 3, DOUBLE));
    put(h, new THREE.CylinderGeometry(0.187, 0.193, 0.045, 32, 1, true), plain(it.color2), 0, 0.022);
    for (const s of [-1, 1]) put(h, new THREE.ConeGeometry(0.035, 0.07, 14).rotateX(s * Math.PI / 2).scale(0.45, 1, 1), plain(it.color2), 0.2, 0.025, s * 0.035);
  },
  natal(h, it) {
    const fluff = plain(it.color2, 1);
    put(h, new THREE.SphereGeometry(R * 1.13, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), fabric(it, 8, 4), 0, -0.03);
    for (const [x, y, z, r] of [[0.03, 0.17, -0.02, 0.105], [0.085, 0.215, -0.03, 0.075], [0.145, 0.215, -0.03, 0.055], [0.19, 0.18, -0.025, 0.042]]) put(h, ball(r), plain(it.color), x, y, z);
    put(h, ball(0.048), fluff, 0.22, 0.13, -0.02);
    for (let i = 0; i < 16; i++) put(h, ball(0.042, 12, 9), fluff, Math.sin(i * 0.3927) * R * 1.1, -0.025, Math.cos(i * 0.3927) * R * 1.1);
  },
  coco(h, it) {
    put(h, new THREE.SphereGeometry(0.193, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.95, 1), fabric(it, 8, 4, DOUBLE), 0, -0.015);
    put(h, lathe([[0.18, -0.02], [0.25, -0.022], [0.272, 0.0], [0.262, -0.03], [0.18, -0.034]]), plain(it.color, 0.85, DOUBLE));
    put(h, new THREE.CylinderGeometry(0.193, 0.196, 0.04, 32, 1, true), plain(it.color2), 0, 0.008);
  },
  coelho(h, it) {
    put(h, new THREE.TorusGeometry(R * 1.09, 0.011, 8, 32, Math.PI), plain(it.color), 0, -R * 0.5, 0.01);
    for (const s of [-1, 1]) {
      const e = new THREE.Group();
      e.position.set(s * 0.07, 0.225, 0.01);
      e.rotation.set(-0.08, 0, -s * 0.16);
      h.add(e);
      put(e, ball(1, 18, 14).scale(0.038, 0.135, 0.02), plain(it.color));
      put(e, ball(1, 16, 12).scale(0.023, 0.105, 0.012), plain(it.color2), 0, -0.006, 0.013);
    }
  },
  tiara(h, it) {
    const gold = plain(it.color, 0.2, { metalness: 0.4 });
    const g = new THREE.Group();
    g.position.set(0, 0.045, 0.02);
    g.rotation.x = -0.25;
    h.add(g);
    put(g, new THREE.TorusGeometry(R * 0.98, 0.008, 8, 40, Math.PI).rotateX(Math.PI / 2), gold);
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.26;
      const tall = 0.075 - Math.abs(i) * 0.014;
      const spike = put(g, new THREE.ConeGeometry(0.013, tall, 8), gold, Math.sin(a) * R * 0.98, tall / 2, Math.cos(a) * R * 0.98);
      spike.rotation.y = a;
      put(g, ball(i ? 0.01 : 0.017, 12, 10), plain(it.color2, 0.12), Math.sin(a) * R, i ? tall : 0.03, Math.cos(a) * R + (i ? 0 : 0.008));
    }
  },
  fones(h, it) {
    put(h, new THREE.TorusGeometry(R * 1.14, 0.017, 10, 36, Math.PI), plain(it.color, 0.4), 0, -R * 0.42, 0.01);
    for (const s of [-1, 1]) {
      put(h, new THREE.CapsuleGeometry(0.047, 0.018, 6, 20).rotateZ(Math.PI / 2), plain(it.color2, 0.8), s * R * 1.1, -R * 0.5, 0.01);
      put(h, new THREE.CylinderGeometry(0.043, 0.043, 0.02, 24).rotateZ(Math.PI / 2), plain(it.color, 0.4), s * R * 1.27, -R * 0.5, 0.01);
    }
  },
  coroa(h, it) {
    const gold = plain(it.color, 0.25, { metalness: 0.35, side: THREE.DoubleSide });
    put(h, new THREE.CylinderGeometry(0.15, 0.14, 0.055, 32, 1, true), gold, 0, 0.115);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      put(h, new THREE.ConeGeometry(0.034, 0.065, 4), gold, Math.sin(a) * 0.146, 0.168, Math.cos(a) * 0.146).rotation.y = a + Math.PI / 4;
      put(h, ball(0.013, 10, 8), plain(it.color2, 0.2), Math.sin(a) * 0.15, 0.115, Math.cos(a) * 0.15);
    }
  },
};

const GLASSES = {
  gato: () => {
    const g = new THREE.TorusGeometry(0.043, 0.008, 8, 28).scale(1.15, 0.78, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getX(i) > 0 && p.getY(i) > 0) p.setY(i, p.getY(i) + p.getX(i) * 0.55);
    g.computeVertexNormals();
    return g;
  },
  redondos: () => new THREE.TorusGeometry(0.042, 0.0055, 8, 28),
  quadrados: () => new THREE.TorusGeometry(0.05, 0.0065, 6, 4).rotateZ(Math.PI / 4).scale(1.08, 0.9, 1),
};

function heartShape(r) {
  const s = new THREE.Shape();
  s.moveTo(0, -r);
  s.bezierCurveTo(-r * 1.7, r * 0.2, -r * 0.8, r * 1.3, 0, r * 0.45);
  s.bezierCurveTo(r * 0.8, r * 1.3, r * 1.7, r * 0.2, 0, -r);
  return s;
}

/** A mesma forma vista ao espelho, com as faces ainda para fora. */
const mirrored = (geo) => geo.rotateY(Math.PI);

function glasses(head, it) {
  if (it.id === 'nenhum') return;
  const frame = plain(it.color, 0.35);
  const z = R * 0.99;
  for (const s of [-1, 1]) {
    const lens = new THREE.Group();
    lens.position.set(s * 0.077, 0.004, z - 0.012);
    lens.rotation.y = s * 0.3;
    head.add(lens);
    if (GLASSES[it.id]) put(lens, s < 0 ? mirrored(GLASSES[it.id]()) : GLASSES[it.id](), frame);
    else if (it.id === 'redondosSol') {
      put(lens, new THREE.TorusGeometry(0.04, 0.005, 8, 28), plain('#ffc94d', 0.3));
      put(lens, new THREE.CylinderGeometry(0.039, 0.039, 0.006, 26).rotateX(Math.PI / 2), plain(it.color, 0.12));
    }
    else {
      const shape = it.id === 'sol' ? new THREE.CapsuleGeometry(0.031, 0.026, 4, 20).rotateZ(Math.PI / 2).scale(1, 1, 0.25) : new THREE.ExtrudeGeometry(heartShape(0.043), { depth: 0.008, bevelSize: 0.004, bevelThickness: 0.003 });
      put(lens, shape, plain(it.color, 0.12));
    }
    put(head, new THREE.CapsuleGeometry(0.0045, 0.15, 3, 6).rotateX(Math.PI / 2), frame, s * R * 1.0, 0.012, 0.08).rotation.y = -s * 0.16;
  }
  put(head, new THREE.CapsuleGeometry(0.0045, 0.03, 3, 6).rotateZ(Math.PI / 2), frame, 0, 0.01, z);
}

const NECK = {
  cachecol(rig, it) {
    const wool = fabric(it, 10, 1);
    put(rig.spine, ring(0.08, 0.037).scale(1.05, 1, 1), wool, 0, 0.432, 0.004);
    const end = put(rig.spine, new THREE.CapsuleGeometry(0.031, 0.16, 6, 14).scale(1, 1, 0.45), fabric(it, 2, 3), 0.055, 0.32, rig.m.front(0.27, 0.04));
    end.rotation.z = 0.14;
  },
  gravata(rig, it) {
    const { m } = rig;
    const g = new THREE.Group();
    const top = m.front(0.39, 0.022);
    g.position.set(0, 0.395, top);
    g.rotation.x = -Math.atan2(m.front(0.27, 0.03) - top, 0.125);
    rig.spine.add(g);
    put(g, ball(0.017, 10, 8), plain(it.color));
    put(g, new THREE.CylinderGeometry(0.012, 0.031, 0.21, 4).rotateY(Math.PI / 4).scale(1, 1, 0.3), fabric(it, 2, 4), 0, -0.115, 0.004);
  },
  laco(rig, it) {
    const g = new THREE.Group();
    g.position.set(0, 0.412, 0.085);
    rig.spine.add(g);
    for (const s of [-1, 1]) put(g, new THREE.ConeGeometry(0.032, 0.056, 14).rotateZ(s * Math.PI / 2).scale(1, 1, 0.5), fabric(it, 3, 2), s * 0.028);
    put(g, ball(0.0145), plain(it.color2));
  },
  perolas(rig, it) {
    for (const [r, y, n] of [[0.075, 0.422, 20], [0.092, 0.402, 24]]) for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      put(rig.spine, ball(0.0098, 10, 8), plain(it.color, 0.12), Math.sin(a) * r, y - Math.max(0, Math.cos(a)) * 0.014, Math.cos(a) * r);
    }
  },
  gargantilha(rig, it) {
    put(rig.spine, new THREE.CylinderGeometry(0.0565, 0.0585, 0.017, 26, 1, true), plain(it.color, 0.6, DOUBLE), 0, 0.446);
    put(rig.spine, ball(1, 10, 8).scale(0.011, 0.014, 0.006), plain(it.color2, 0.2), 0, 0.434, 0.062);
  },
  medalhao(rig, it) {
    const { m } = rig;
    const gold = plain(it.color, 0.22, { metalness: 0.4 });
    const low = m.front(0.29, 0.022);
    for (const s of [-1, 1]) for (let i = 0; i < 12; i++) {
      const t = i / 11;
      put(rig.spine, ball(0.0065, 8, 6), gold, s * 0.068 * (1 - t), 0.415 - t * 0.115, THREE.MathUtils.lerp(0.035, low, Math.sqrt(t)));
    }
    put(rig.spine, new THREE.CylinderGeometry(0.026, 0.026, 0.009, 24).rotateX(Math.PI / 2), gold, 0, 0.278, m.front(0.278, 0.026));
  },
  colar(rig, it) {
    for (let i = 0; i < 17; i++) {
      const a = (i / 17) * Math.PI * 2;
      put(rig.spine, ball(0.0115, 10, 8), plain(it.color, 0.2), Math.sin(a) * 0.088, 0.405 - Math.max(0, Math.cos(a)) * 0.02, Math.cos(a) * 0.088);
    }
  },
  lenco(rig, it) {
    put(rig.spine, ring(0.076, 0.021), fabric(it, 8, 1), 0, 0.427);
    const tip = put(rig.spine, new THREE.ConeGeometry(0.085, 0.12, 3, 1).rotateX(Math.PI).scale(1, 1, 0.24), fabric(it, 2, 2), 0, 0.362, rig.m.front(0.36, 0.024));
    tip.rotation.x = -0.18;
  },
};

const EARS = {
  perolas: (g, it) => put(g, ball(0.013, 12, 10), plain(it.color, 0.15)),
  gotas: (g, it) => {
    put(g, ball(0.009, 10, 8), plain(it.color, 0.2));
    put(g, lathe([[0.0001, -0.012], [0.007, -0.03], [0.0125, -0.05], [0.0001, -0.062]], { seg: 12 }), plain(it.color, 0.15));
  },
  coracoes: (g, it) => put(g, new THREE.ExtrudeGeometry(heartShape(0.017), { depth: 0.004, bevelSize: 0.002, bevelThickness: 0.002 }), plain(it.color, 0.2), 0, -0.018, -0.002),
  argolas: (g, it) => put(g, new THREE.TorusGeometry(0.026, 0.0045, 8, 24).rotateY(Math.PI / 2), plain(it.color, 0.2, { metalness: 0.4 }), 0, -0.026),
  estrelas: (g, it) => {
    for (let i = 0; i < 5; i++) put(g, new THREE.ConeGeometry(0.008, 0.022, 6).translate(0, 0.014, 0), plain(it.color, 0.25), 0.004, -0.018).rotation.set((i * Math.PI * 2) / 5, 0, 0);
  },
};

const BACK = {
  mochila(rig, it) {
    const { m } = rig;
    const cloth = fabric(it, 3, 2);
    const z = -(m.chest * m.flat + 0.075);
    put(rig.spine, new THREE.CapsuleGeometry(0.095, 0.12, 8, 20).scale(1.1, 1, 0.68), cloth, 0, 0.23, z);
    put(rig.spine, new THREE.CapsuleGeometry(0.05, 0.05, 6, 16).rotateZ(Math.PI / 2).scale(1, 1, 0.6), plain(it.color2), 0, 0.17, z - 0.058);
    for (const s of [-1, 1]) put(rig.spine, new THREE.TorusGeometry(0.115, 0.012, 8, 24).rotateY(Math.PI / 2), plain(it.color2), s * m.shoulder * 0.6, 0.29, 0).scale.set(1, 1, (m.chest * m.flat + 0.04) / 0.115);
  },
  capa(rig, it) {
    const { m } = rig;
    const g = new THREE.Group();
    g.position.y = 0.41;
    rig.spine.add(g);
    put(g, pleats([[0.075, 0.01], [m.shoulder + 0.06, -0.08], [m.shoulder + 0.1, -0.4], [m.shoulder + 0.17, -0.82]], { gap: 2.7, folds: 8, depth: 0.06, flat: 0.95 }), fabric(it, 6, 4, DOUBLE));
    put(g, ball(0.017), plain('#ffc94d', 0.3), 0, 0.0, 0.085);
    rig.swing.push({ part: g, amount: 0.22 });
  },
  asas(rig, it) {
    for (const s of [-1, 1]) {
      const wing = new THREE.Group();
      wing.position.set(s * 0.04, 0.29, -rig.m.chest * rig.m.flat - 0.015);
      wing.rotation.y = s * 0.45;
      rig.spine.add(wing);
      put(wing, ball(1, 22, 14).scale(0.17, 0.115, 0.012), fabric(it, 3, 3), s * 0.15, 0.075).rotation.z = s * 0.5;
      put(wing, ball(1, 20, 12).scale(0.11, 0.085, 0.012), plain(it.color2), s * 0.115, -0.085).rotation.z = -s * 0.5;
      rig.wings.push({ part: wing, side: s });
    }
  },
};

/** Veste o corpo todo. A ordem é de dentro para fora. */
export function dress(rig, look) {
  rig.tuck = look.shoes.id === 'altas';
  const { dress: gown } = look;
  const whole = gown.id !== 'nenhum' && gown.id !== 'jardineiras';
  if (!whole) {
    const cloth = fabric(look.top, 5, 3);
    TOP[look.top.id](rig, look.top, cloth);
  }
  if (gown.id !== 'nenhum') {
    const cloth = fabric(gown, 5, 3);
    DRESS[gown.id](rig, gown, cloth);
  } else BOTTOM[look.bottom.id](rig, look.bottom, fabric(look.bottom, 4, 4));
  if (look.coat.id !== 'nenhum') COAT[look.coat.id](rig, look.coat, fabric(look.coat, 5, 4, DOUBLE));
  const trousers = gown.id === 'nenhum' ? TROUSERS.has(look.bottom.id) : ['jardineiras', 'macacao'].includes(gown.id);
  socks(rig, look.socks, trousers);
  gloves(rig, look.gloves);
  BAG[look.bag.id]?.(rig, look.bag);
  for (const { foot } of rig.legs) SHOES[look.shoes.id](foot, look.shoes, look.socks.id === 'nenhum' ? rig : { ...rig, skin: plain(look.socks.color) });

  if (look.hat.id !== 'nenhum') {
    const h = new THREE.Group();
    h.position.set(0, R * 0.5, -0.02);
    h.rotation.x = -0.14;
    rig.head.add(h);
    HAT[look.hat.id](h, look.hat);
  }
  glasses(rig.head, look.glasses);
  NECK[look.neck.id]?.(rig, look.neck);
  if (EARS[look.ears.id]) for (const s of [-1, 1]) {
    const g = new THREE.Group();
    g.position.set(s * R * 1.07, -0.052, 0.002);
    rig.head.add(g);
    EARS[look.ears.id](g, look.ears);
  }
  BACK[look.back.id]?.(rig, look.back);
}
