// Movimento feito em código. Cada ação escreve uma pose: deslocamentos do corpo em
// "pernas" (P.y = -0.3 desce 30 % da altura da perna) e rotações em radianos
// (positivo inclina o focinho para baixo). Os pés são alvos; as pernas dobram sozinhas.
const TAU = Math.PI * 2;
const { sin, cos, max, min, abs, PI } = Math;
const smooth = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bell = (a, b, c, d, x) => smooth(a, b, x) * (1 - smooth(c, d, x));
const mix = (a, b, t) => a + (b - a) * t;

export const CHANNELS = [
  'y', 'z', 'pitch', 'yaw', 'roll', 'squash', 'free',
  'hipsPitch', 'hipsYaw', 'hipsRoll', 'chestPitch', 'chestYaw', 'chestRoll',
  'neckPitch', 'neckYaw', 'headPitch', 'headYaw', 'headRoll',
  'tailLift', 'tailCurl', 'tailYaw', 'tailSway',
  'earBack', 'earOut', 'earTwitch',
  'FLx', 'FLy', 'FLz', 'FLp', 'FRx', 'FRy', 'FRz', 'FRp',
  'BLx', 'BLy', 'BLz', 'BLp', 'BRx', 'BRy', 'BRz', 'BRp',
  'wing', 'wingFlap', 'beak',
  'eyesShut', 'eyesHappy', 'smile', 'open', 'lick', 'look',
];

export function clearPose(P) {
  for (const c of CHANNELS) P[c] = 0;
  P.look = 1;
  return P;
}

// ---- andar -----------------------------------------------------------------

function step(P, leg, phase, duty, stride, lift) {
  const f = phase - Math.floor(phase);
  if (f < duty) {
    P[`${leg}z`] += stride * (0.5 - f / duty);
  } else {
    const s = (f - duty) / (1 - duty);
    P[`${leg}z`] += stride * (-0.5 + (s - sin(s * TAU) / TAU));
    P[`${leg}y`] += lift * sin(s * PI);
    P[`${leg}p`] += 0.7 * sin(s * PI) * (1 - s);
  }
}

export const GAITS = {
  /** Passeio, trote e galope, conforme a velocidade. */
  quatro: {
    rate(v, A) { const r = smooth(1, 3.2, v / A.run); return min(4.6, (mix(0.62, 0.4, r) * v) / (A.L * mix(0.95, 1.9, r))); },
    pose(P, A, phase, v) {
      const trot = smooth(0.3, 0.9, v / A.run);
      const run = smooth(1, 2, v / A.run);
      const duty = mix(0.62, 0.4, run), stride = mix(0.95, 1.9, run), lift = mix(0.3, 0.5, run);
      const off = (walk, trotting, gallop) => mix(mix(walk, trotting, trot), gallop, run);
      step(P, 'BL', phase, duty, stride, lift);
      step(P, 'BR', phase + off(0.5, 0.5, 0.12), duty, stride, lift);
      step(P, 'FL', phase + off(0.75, 0.5, 0.5), duty, stride, lift);
      step(P, 'FR', phase + off(0.25, 0, 0.62), duty, stride, lift);
      const a = phase * TAU;
      P.y += -0.06 + 0.035 * sin(a * 2) * (1 - run) + run * 0.14 * sin(a + 0.6);
      P.pitch += run * 0.13 * sin(a - 0.6);
      P.chestPitch += run * 0.16 * sin(a + 1.2);
      P.hipsPitch += run * -0.2 * sin(a + 1.2);
      P.hipsYaw += 0.07 * sin(a) * (1 - run);
      P.chestYaw += -0.06 * sin(a) * (1 - run);
      P.hipsRoll += 0.05 * sin(a) * (1 - run);
      P.headPitch += -0.03 * sin(a * 2) - run * 0.1 * sin(a);
      P.tailLift += mix(0.1, -0.45, run);
      P.tailYaw += 0.1 * sin(a);
      P.earBack += run * 0.45;
    },
  },
  /** Saltinhos de coelho: as patas de trás empurram juntas. */
  saltos: {
    rate(v, A) { return min(3.6, v / (A.L * mix(2.1, 4.2, smooth(0.6, 2.4, v / A.run)))); },
    pose(P, A, phase, v) {
      const f = phase - Math.floor(phase);
      const big = mix(0.6, 1.15, smooth(0.6, 2.4, v / A.run));
      const air = bell(0.16, 0.42, 0.55, 0.82, f);
      const push = bell(0.0, 0.12, 0.16, 0.3, f);
      const land = bell(0.72, 0.86, 0.9, 1, f);
      P.y += 0.75 * big * sin(PI * smooth(0.1, 0.85, f)) - 0.16 * land - 0.14 * bell(0, 0.05, 0.06, 0.15, f);
      P.pitch += -0.32 * push * big - 0.12 * air + 0.34 * land * big;
      P.chestPitch += 0.2 * land; P.hipsPitch += 0.3 * land - 0.2 * push;
      for (const leg of ['BL', 'BR']) {
        P[`${leg}z`] += mix(0.55, -0.9, smooth(0.05, 0.4, f)) * (1 - smooth(0.55, 0.9, f)) + 0.55 * smooth(0.55, 0.9, f);
        P[`${leg}y`] += 0.75 * big * air; P[`${leg}p`] += 1 * air * (1 - smooth(0.5, 0.75, f));
      }
      ['FL', 'FR'].forEach((leg, i) => {
        const g = f - i * 0.04;
        P[`${leg}z`] += 0.55 * sin(PI * smooth(0.15, 0.95, g)) - 0.25 * bell(0, 0.08, 0.1, 0.25, g);
        P[`${leg}y`] += 0.95 * big * bell(0.05, 0.35, 0.55, 0.8, g); P[`${leg}p`] += 0.5 * air;
      });
      P.headPitch += -0.7 * P.pitch;
      P.earBack += 0.25 + 0.45 * air * big;
      P.tailLift += 0.3 * air;
    },
  },
  /** Bamboleio de pato. */
  bamboleio: {
    rate(v, A) { return min(4.2, (0.6 * v) / (A.L * 1.15)); },
    pose(P, A, phase, v) {
      const run = smooth(0.8, 2, v / A.run);
      step(P, 'BL', phase, 0.58, 1.15, 0.42);
      step(P, 'BR', phase + 0.5, 0.58, 1.15, 0.42);
      const a = phase * TAU;
      P.roll += 0.17 * sin(a + 0.5); P.yaw += 0.1 * sin(a);
      P.headRoll -= 0.15 * sin(a + 0.5);
      P.neckPitch += 0.1 * sin(a * 2); P.y += 0.05 * cos(a * 2);
      P.tailYaw += 0.3 * sin(a + 1); P.pitch += run * 0.16;
      P.wing += run * 0.9; P.wingFlap += run * 0.35;
    },
  },
};

// ---- posições de descanso --------------------------------------------------

function sitDown(P, A, amount = 1) {
  const tilt = A.sitTilt ?? 0.62;
  P.pitch -= tilt * amount;
  P.y -= ((A.bodyY - A.hipR - sin(tilt) * A.half) / A.L) * amount;
  P.chestPitch += tilt * 0.25 * amount;
  P.neckPitch += tilt * 0.3 * amount;
  P.headPitch += tilt * 0.45 * amount;
  for (const leg of ['FL', 'FR']) P[`${leg}z`] -= 0.12 * amount;
  for (const [leg, s] of [['BL', 1], ['BR', -1]]) { P[`${leg}z`] += 0.72 * amount; P[`${leg}x`] += 0.16 * s * amount; }
  // A cauda pousa no chão e dá a volta para um dos lados.
  P.tailCurl -= (A.tailFlat ?? 0.2) * amount; P.tailLift += 0.15 * amount; P.tailYaw -= 0.34 * amount;
}

function lieDown(P, A, amount = 1) {
  P.y -= ((A.bodyY - A.bellyR) / A.L) * amount;
  for (const [leg, s] of [['FL', 1], ['FR', -1]]) { P[`${leg}z`] += 0.62 * amount; P[`${leg}x`] -= 0.03 * s * amount; }
  for (const [leg, s] of [['BL', 1], ['BR', -1]]) { P[`${leg}z`] += 0.5 * amount; P[`${leg}x`] += 0.3 * s * amount; }
  P.tailCurl -= (A.tailFlat ?? 0.2) * amount; P.tailLift -= 0.25 * amount;
}

function squat(P, A, amount = 1) {
  P.y -= ((A.bodyY - A.bellyR) / A.L) * amount;
  for (const leg of ['BL', 'BR']) P[`${leg}z`] += 0.15 * amount;
}

const rest = (P, A, amount) => (A.biped ? squat(P, A, amount) : sitDown(P, A, amount));
const loaf = (P, A, amount) => (A.biped ? squat(P, A, amount) : lieDown(P, A, amount));

// ---- ações -----------------------------------------------------------------

/** loop: fica até mandarem parar. Com duration, volta sozinha ao que estava a fazer. */
export const ACTIONS = {
  parado: { loop: true, pose() {} },

  sentar: { loop: true, pose(P, t, A) { rest(P, A, 1); P.tailSway += 0.2; P.headRoll += 0.05 * sin(t * 0.6); } },

  deitar: { loop: true, pose(P, t, A) { loaf(P, A, 1); P.eyesShut += 0.25; P.tailSway += 0.12; } },

  dormir: {
    loop: true,
    pose(P, t, A) {
      const b = sin(t * 1.5);
      loaf(P, A, 1);
      P.look = 0;
      P.eyesShut = 1; P.earBack += 0.25; P.smile += 0.1;
      if (A.biped) {
        P.headYaw += 0.9; P.neckYaw += 1.1; P.neckPitch += 0.35; P.headPitch += 0.35; P.y += 0.02 * b;
        return;
      }
      // Enroscado, com a cauda à volta do corpo.
      P.chestYaw += 0.5; P.neckYaw += 0.45; P.headYaw += 0.4; P.headRoll += 0.18;
      P.neckPitch += 0.72; P.headPitch += 0.18; P.chestPitch += 0.1;
      P.hipsYaw -= 0.55; P.tailYaw -= 0.62;
      P.roll += 0.1; P.y += 0.015 * b; P.squash += 0.02 * b;
      P.FLz -= 0.25; P.FRz -= 0.25; P.BLz += 0.3; P.BRz += 0.3;
    },
  },

  comer: {
    loop: true,
    pose(P, t, A) {
      const chew = sin(t * 9);
      P.look = 0;
      if (A.biped) { P.pitch += 0.5; P.neckPitch += 0.7; P.headPitch += 0.35 + 0.18 * max(0, sin(t * 7)); P.beak += 0.4 * max(0, chew); return; }
      P.chestPitch += 0.22; P.pitch += 0.16; P.y -= 0.16;
      P.neckPitch += 0.62; P.headPitch += 0.2 + 0.05 * chew;
      P.FLz += 0.1; P.FRz += 0.1; P.FLx += 0.08; P.FRx -= 0.08;
      P.open += 0.3 * max(0, chew); P.lick += smooth(0.2, 0.8, sin(t * 4.5));
      P.eyesHappy += 0.85; P.tailLift += 0.3; P.tailSway += 0.5; P.earBack += 0.12;
    },
  },

  lavar: {
    duration: 4.6,
    pose(P, t, A) {
      const k = bell(0, 0.6, 4, 4.6, t);
      rest(P, A, k);
      P.look = 1 - k;
      if (A.biped) { P.neckYaw += 1.2 * k; P.headYaw += 0.8 * k; P.neckPitch += (0.5 + 0.12 * sin(t * 9)) * k; P.wing += 0.5 * k; P.beak += 0.3 * k * max(0, sin(t * 12)); return; }
      const rub = sin(t * 6.5);
      const face = smooth(2, 2.5, t);
      P.FRy += k * mix(1.05, 1.45 + 0.16 * rub, face); P.FRz += k * mix(0.72, 0.62, face); P.FRx += k * mix(0.24, 0.12, face); P.FRp -= k * 0.9;
      P.headPitch += k * (mix(0.42, 0.18, face) + 0.1 * rub); P.headYaw -= k * 0.2; P.headRoll += k * 0.28 * face * rub;
      P.eyesShut += k * 0.9; P.lick += k * (1 - face) * smooth(-0.2, 0.5, rub);
      P.roll += 0.06 * k;
    },
  },

  espreguicar: {
    duration: 3,
    pose(P, t, A) {
      const front = bell(0.1, 0.7, 1.4, 1.9, t), back = bell(1.5, 2, 2.4, 2.9, t);
      if (A.biped) { P.wing += 1.7 * front; P.neckPitch -= 0.35 * front; P.y += 0.2 * front; P.eyesShut += front; return; }
      P.pitch += 0.42 * front - 0.08 * back; P.y -= 0.28 * front; P.chestPitch += 0.12 * front;
      P.FLz += 0.75 * front; P.FRz += 0.75 * front; P.neckPitch -= 0.3 * front; P.headPitch -= 0.45 * front;
      P.BLz -= 0.6 * back; P.BLy += 0.25 * back; P.BLp += 0.8 * back;
      P.tailLift += 0.55 * front; P.eyesShut += max(front, back * 0.6); P.open += 0.9 * bell(0.5, 0.8, 1.2, 1.5, t); P.earBack += 0.5 * front;
    },
  },

  saltar: {
    duration: 0.95,
    pose(P, t, A) {
      const crouch = bell(0, 0.16, 0.2, 0.3, t), air = sin(PI * min(1, max(0, (t - 0.24) / 0.48))), land = bell(0.7, 0.76, 0.8, 0.95, t);
      P.y += -0.32 * crouch + 1.7 * air - 0.28 * land; P.free = smooth(0.05, 0.3, air);
      P.squash += 0.1 * air - 0.14 * (crouch + land);
      P.pitch += -0.22 * smooth(0.24, 0.4, t) * (1 - smooth(0.5, 0.7, t)) + 0.1 * land;
      P.FLz += 0.35 * air; P.FRz += 0.35 * air; P.BLz -= 0.35 * air; P.BRz -= 0.35 * air;
      P.wing += 1.4 * air; P.wingFlap += air; P.tailLift += 0.5 * air; P.eyesHappy += air; P.open += 0.5 * air; P.earBack += 0.4 * air;
    },
  },

  brincar: {
    duration: 3.4,
    pose(P, t, A) {
      // Abana o rabo de emboscada e depois dá o bote com as patas da frente.
      const wind = bell(0, 0.35, 1.2, 1.35, t), leap = bell(1.25, 1.42, 1.55, 1.8, t), bat = bell(1.8, 1.95, 3, 3.3, t);
      if (A.biped) { P.wing += 1.2 * (leap + bat); P.wingFlap += bat; P.y += 0.6 * leap; P.neckPitch += 0.4 * wind; P.roll += 0.2 * bat * sin(t * 10); P.beak += 0.5 * bat * max(0, sin(t * 9)); return; }
      P.pitch += 0.34 * wind - 0.34 * leap; P.y += -0.3 * wind + 0.75 * leap - 0.12 * bat;
      P.hipsYaw += 0.2 * wind * sin(t * 15); P.tailSway += wind * 1.2 + bat * 0.7; P.tailLift += 0.45 * wind;
      P.FLz += 0.5 * wind + 0.5 * leap; P.FRz += 0.5 * wind + 0.5 * leap; P.FLy += 0.9 * leap; P.FRy += 0.9 * leap;
      P.BLy += 0.4 * leap; P.BRy += 0.4 * leap;
      const hit = sin(t * 13);
      P.FLy += bat * 0.6 * max(0, hit); P.FRy += bat * 0.6 * max(0, -hit); P.FLz += bat * 0.45 * max(0, hit); P.FRz += bat * 0.45 * max(0, -hit);
      P.headPitch += 0.2 * bat - 0.3 * wind; P.earBack -= 0.1 * wind; P.open += 0.6 * (leap + bat * 0.6); P.smile += 0.5; P.chestPitch += 0.2 * bat;
    },
  },

  festas: {
    duration: 3.2,
    pose(P, t, A) {
      const k = bell(0, 0.4, 2.7, 3.2, t);
      P.look = 1 - 0.6 * k;
      P.eyesHappy += k; P.smile += 0.7 * k; P.earBack += 0.3 * k; P.earOut += 0.2 * k;
      P.headRoll += k * 0.3 * sin(t * 2.6); P.headPitch -= k * (0.22 + 0.06 * sin(t * 5.2)); P.neckPitch -= k * 0.12;
      P.y += k * 0.07 * sin(t * 2.6); P.tailLift += 0.5 * k; P.tailSway += 0.4 * k; P.roll += k * 0.08 * sin(t * 2.6);
      if (A.biped) { P.wing += k * 0.3; P.tailYaw += k * 0.5 * sin(t * 16); return; }
      const knead = sin(t * 5.2);
      P.FLy += k * 0.16 * max(0, knead); P.FRy += k * 0.16 * max(0, -knead);
    },
  },

  falar: {
    duration: 1.1,
    pose(P, t) {
      const k = bell(0, 0.18, 0.6, 1, t);
      P.open += 0.9 * k; P.beak += k * (0.5 + 0.5 * abs(sin(t * 11))); P.headPitch -= 0.25 * k; P.neckPitch -= 0.1 * k; P.tailLift += 0.2 * k; P.eyesShut += 0.25 * k;
    },
  },

  pedir: {
    loop: true,
    pose(P, t, A) {
      rest(P, A, 1);
      const s = t % 3.2, k = bell(0.2, 0.5, 1.9, 2.3, s);
      P.headPitch -= 0.16; P.headRoll += 0.16 * sin(t * 0.9);
      P.open += 0.7 * bell(0.5, 0.65, 1, 1.2, s); P.beak += bell(0.5, 0.65, 1, 1.2, s);
      if (A.biped) { P.wing += 0.7 * k; P.wingFlap += 0.5 * k; return; }
      P.FLy += k * (0.85 + 0.12 * sin(t * 10)); P.FLz += k * 0.65; P.FLp -= 0.5 * k; P.roll -= 0.05 * k;
    },
  },

  patinha: {
    duration: 2.6,
    pose(P, t, A) {
      const k = bell(0.1, 0.5, 2.1, 2.6, t), shake = sin(t * 9) * bell(0.6, 0.8, 1.6, 1.9, t);
      rest(P, A, 1);
      P.headPitch -= 0.2 * k; P.headRoll += 0.14 * k; P.smile += 0.5 * k;
      if (A.biped) { P.wing += 1.3 * k; P.wingFlap += 0.2 * k * abs(shake); P.roll += 0.12 * k; return; }
      P.FLy += k * (1.35 + 0.25 * shake); P.FLz += 0.85 * k; P.FLp -= 0.7 * k; P.roll -= 0.06 * k;
    },
  },

  /** Salto com uma volta inteira no ar. */
  pirueta: {
    duration: 1.2,
    pose(P, t) {
      const crouch = bell(0, 0.18, 0.22, 0.34, t), air = sin(PI * min(1, max(0, (t - 0.26) / 0.68))), land = bell(0.9, 0.97, 1.02, 1.2, t);
      P.look = 0;
      P.y += -0.36 * crouch + 2.1 * air - 0.3 * land; P.free = smooth(0.04, 0.2, air);
      P.yaw += TAU * smooth(0.3, 0.9, t);
      P.squash += 0.1 * air - 0.15 * (crouch + land);
      P.FLz += 0.2 * air; P.FRz += 0.2 * air; P.FLy += 0.25 * air; P.FRy += 0.25 * air; P.BLz -= 0.15 * air; P.BRz -= 0.15 * air;
      P.wing += 1.5 * air; P.wingFlap += 0.6 * air; P.tailLift += 0.4 * air; P.eyesHappy += air; P.open += 0.5 * air; P.earOut += 0.3 * air;
    },
  },

  venia: {
    duration: 2.4,
    pose(P, t, A) {
      const k = bell(0.05, 0.6, 1.6, 2.3, t);
      P.look = 1 - k; P.eyesShut += 0.95 * k; P.smile += 0.5 * k;
      if (A.biped) { P.pitch += 0.55 * k; P.neckPitch += 0.35 * k; P.headPitch += 0.2 * k; P.wing += 1.2 * k; return; }
      P.pitch += 0.38 * k; P.y -= 0.2 * k; P.neckPitch += 0.08 * k; P.headPitch -= 0.08 * k;
      P.FLz += 0.75 * k; P.FRz += 0.1 * k; P.FRy += 0.12 * k; P.tailLift += 0.5 * k; P.earBack += 0.2 * k;
    },
  },

  /** Deita-se de lado muito quieto, mas abre um olho para ver se estás a olhar. */
  fingir: {
    duration: 3.6,
    pose(P, t, A) {
      const k = bell(0.05, 0.7, 3, 3.6, t), peek = bell(1.9, 2, 2.3, 2.4, t);
      P.look = 1 - k; P.free = smooth(0.1, 0.5, k);
      P.roll += 1.42 * k; P.y -= ((A.bodyY - A.bellyR * 1.02) / A.L) * k;
      P.headRoll -= 0.3 * k; P.neckPitch += 0.1 * k; P.headYaw -= 0.15 * k;
      P.eyesShut += k * (1 - 0.8 * peek); P.lick += 0.7 * k * (1 - peek); P.smile += 0.5 * k;
      P.FLz += 0.3 * k; P.FRz += 0.3 * k; P.BLz -= 0.2 * k; P.BRz -= 0.2 * k; P.tailLift -= 0.2 * k; P.tailSway += 0.6 * peek;
    },
  },

  /** De pé nas patas de trás, a dar às da frente ao compasso. */
  dancar: {
    duration: 4,
    pose(P, t, A) {
      const k = bell(0, 0.45, 3.5, 4, t), beat = sin(t * TAU * 1.1), hop = abs(sin(t * TAU * 1.1));
      P.look = 1 - 0.5 * k; P.eyesHappy += k; P.smile += 0.6 * k; P.open += 0.35 * k * hop;
      P.headRoll += 0.2 * k * beat; P.tailLift += 0.3 * k; P.tailYaw += 0.4 * k * beat;
      if (A.biped) { P.roll += 0.22 * k * beat; P.y += 0.3 * k * hop; P.wing += k * (0.7 + 0.6 * hop); P.yaw += 0.25 * k * beat; return; }
      P.pitch -= 0.95 * k; P.y += k * (0.3 + 0.12 * hop); P.roll += 0.1 * k * beat; P.neckPitch += 0.4 * k; P.headPitch += 0.35 * k;
      P.BLz += 0.2 * k; P.BRz += 0.2 * k; P.FLz += 0.45 * k; P.FRz += 0.45 * k;
      P.FLy += k * (1.75 + 0.4 * beat); P.FRy += k * (1.75 - 0.4 * beat); P.FLp -= 0.6 * k; P.FRp -= 0.6 * k;
    },
  },

  /** De pé, a afiar as unhas num poste. */
  arranhar: {
    duration: 3.2,
    pose(P, t, A) {
      if (A.biped) { ACTIONS.cocar.pose(P, t * 0.75, A); return; }
      const k = bell(0, 0.5, 2.7, 3.2, t), pull = sin(t * 9);
      P.look = 1 - k;
      P.pitch -= 0.95 * k; P.y += 0.32 * k; P.z += 0.1 * k; P.neckPitch += 0.35 * k; P.headPitch += 0.25 * k;
      P.FLy += k * (2.1 + 0.35 * pull); P.FRy += k * (2.1 - 0.35 * pull); P.FLz += 0.35 * k; P.FRz += 0.35 * k; P.FLp -= k; P.FRp -= k;
      P.BLz += 0.2 * k; P.BRz += 0.2 * k; P.eyesHappy += k; P.earBack += 0.35 * k; P.tailLift -= 0.5 * k; P.tailSway += 0.5 * k;
    },
  },

  cocar: {
    duration: 2.4,
    pose(P, t, A) {
      const k = bell(0, 0.4, 2, 2.4, t);
      if (A.biped) { P.headRoll += 0.5 * k; P.tailYaw += 0.7 * k * sin(t * 20); P.wing += 0.3 * k; return; }
      sitDown(P, A, k); P.look = 1 - k;
      P.BLy += k * (1.15 + 0.16 * sin(t * 26)); P.BLz += k * 0.5; P.BLx += k * 0.3;
      P.headRoll += k * 0.5; P.headYaw += k * 0.35; P.neckPitch += 0.1 * k; P.roll += 0.1 * k; P.eyesShut += 0.9 * k; P.earBack += 0.3 * k;
    },
  },

  cheirar: {
    duration: 2.8,
    pose(P, t, A) {
      const k = bell(0, 0.4, 2.3, 2.8, t);
      P.look = 1 - k;
      P.neckPitch += 0.6 * k; P.headPitch += (0.12 + 0.05 * sin(t * 15)) * k; P.headYaw += 0.32 * k * sin(t * 2.2);
      P.pitch += (A.biped ? 0.35 : 0.12) * k; P.y -= 0.1 * k; P.tailLift += 0.25 * k; P.tailSway += 0.3 * k;
    },
  },

  rebolar: {
    duration: 4.2,
    pose(P, t, A) {
      if (A.biped) { ACTIONS.festas.pose(P, t * 0.76, A); return; }
      const k = bell(0, 0.8, 3.3, 4.1, t), wave = sin(t * 6);
      P.look = 1 - k; P.free = smooth(0.15, 0.6, k);
      P.roll += PI * 0.94 * k + 0.1 * k * sin(t * 3);
      P.y -= ((A.bodyY - A.bellyR * 1.08) / A.L) * k;
      // De costas, o pescoço dobra para a barriga para a cabeça ficar pousada.
      P.pitch -= 0.1 * k; P.headRoll -= 0.35 * k; P.neckPitch += 0.75 * k; P.headPitch += 0.25 * k;
      P.FLy += k * (0.25 + 0.14 * wave); P.FRy += k * (0.25 - 0.14 * wave); P.BLy += k * 0.12; P.BRy += k * 0.12; P.FLz += 0.2 * k; P.FRz += 0.2 * k;
      P.eyesHappy += k; P.smile += 0.6 * k; P.open += 0.35 * k; P.tailSway += 0.5 * k; P.tailLift -= 0.3 * k;
    },
  },

  assustar: {
    duration: 1.3,
    pose(P, t, A) {
      const k = bell(0, 0.08, 0.8, 1.3, t);
      P.y += 0.6 * sin(PI * min(1, t / 0.32)) * (t < 0.32 ? 1 : 0) + 0.06 * k;
      P.free = t < 0.32 ? sin((PI * t) / 0.32) : 0;
      P.pitch -= 0.1 * k; P.headPitch -= 0.15 * k; P.earBack += 0.85 * k; P.tailLift += 0.8 * k; P.open += 0.5 * k; P.wing += 1.5 * k; P.wingFlap += k;
    },
  },

  /** O ouriço fecha-se numa bola; os outros encolhem-se. */
  enrolar: {
    loop: true,
    pose(P, t, A) {
      loaf(P, A, 1);
      const b = A.ball ?? 0.35;
      P.look = 0; P.chestPitch += 0.85 * b; P.hipsPitch -= 0.95 * b; P.neckPitch += 0.6 * b; P.headPitch += 0.65 * b;
      P.eyesShut += 1; P.earBack += 0.6; P.squash += 0.012 * sin(t * 2.2); P.tailLift -= 0.4;
      P.FLz -= 0.55 * b; P.FRz -= 0.55 * b; P.BLz += 0.4 * b; P.BRz += 0.4 * b;
      P.y += 0.12 * b;
    },
  },

  nadar: {
    loop: true,
    pose(P, t, A) {
      P.free = 1;
      P.y -= (A.bodyY - A.bellyR * 0.35) / A.L; P.y += 0.07 * sin(t * 2.1);
      P.roll += 0.05 * sin(t * 1.7); P.pitch += 0.04 * sin(t * 2.1 + 1);
      P.BLz += 0.4 * sin(t * 7); P.BRz -= 0.4 * sin(t * 7); P.FLz -= 0.4 * sin(t * 7); P.FRz += 0.4 * sin(t * 7);
      P.tailYaw += 0.2 * sin(t * 4);
    },
  },
};

/** Expressão de fundo. As ações somam-se por cima. */
export const MOODS = {
  contente: { smile: 0.55, pupil: 0.72 },
  feliz: { smile: 1, pupil: 0.8, bottom: 0.2, tail: 0.35, sway: 0.4 },
  apaixonado: { smile: 1, pupil: 0.92, bottom: 0.16, tail: 0.5, sway: 0.3 },
  curioso: { smile: 0.35, pupil: 0.86, ear: -0.12, tail: 0.25, roll: 0.14 },
  triste: { smile: -0.8, pupil: 0.82, tilt: 0.34, ear: 0.55, tail: -0.5, head: 0.24 },
  assustado: { smile: -0.4, pupil: 0.45, tilt: 0.14, ear: 0.8, tail: -0.4, low: 0.16 },
  zangado: { smile: -0.7, pupil: 0.5, tilt: -0.42, ear: 0.7, sway: 1 },
  sonolento: { smile: 0.2, pupil: 0.7, top: 0.42, ear: 0.2, tail: -0.25, head: 0.1 },
};
