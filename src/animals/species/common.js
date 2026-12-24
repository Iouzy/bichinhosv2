/** Pernas de quatro patas com medidas próprias (só o lado esquerdo; o direito espelha-se). */
export function legBones({ x, front, back, hip, knee = 0.03, ankle, paw = 0.012 }) {
  return {
    FL1: ['chest', x, hip, front],
    FL2: ['FL1', x + 0.003, hip * 0.56, front - knee * 0.7],
    FL3: ['FL2', x + 0.002, ankle, front + paw],
    BL1: ['hips', x + 0.005, hip * 1.02, back],
    BL2: ['BL1', x + 0.012, hip * 0.55, back + knee],
    BL3: ['BL2', x + 0.007, ankle, back - 0.004],
  };
}

export function legShapes(bones, { top, wrist, paw, thigh, k = 0.028 }) {
  const at = (n) => bones[n].slice(1);
  const [fx, , fz] = at('FL3'), [bx, , bz] = at('BL3');
  return [
    { bone: 'FL1', a: at('FL1'), b: at('FL2'), ra: top, rb: wrist * 1.12, k, mirror: true },
    { bone: 'FL2', a: at('FL2'), b: at('FL3'), ra: wrist * 1.1, rb: wrist, k: 0.012, mirror: true },
    { bone: 'FL3', c: [fx, paw[1] * 0.92, fz + paw[2] * 0.34], r: paw, k: 0.014, mirror: true },
    { bone: 'BL1', c: [at('BL1')[0], (at('BL1')[1] + at('BL2')[1]) / 2 + 0.008, (at('BL1')[2] + at('BL2')[2]) / 2 - 0.004], r: thigh, rot: [-0.25, 0, 0], k, mirror: true },
    { bone: 'BL2', a: at('BL2'), b: at('BL3'), ra: wrist * 1.3, rb: wrist, k: 0.016, mirror: true },
    { bone: 'BL3', c: [bx, paw[1] * 0.92, bz + paw[2] * 0.42], r: [paw[0], paw[1], paw[2] * 1.12], k: 0.014, mirror: true },
  ];
}

/** Cauda como uma linha de ossos: points = [[y, z, raio], …]. */
export function tailRig(points, parent = 'hips') {
  const bones = {}, shapes = [];
  points.forEach(([y, z, r], i) => {
    if (i === points.length - 1) return;
    bones[`tail${i}`] = [i ? `tail${i - 1}` : parent, 0, y, z];
    const [y2, z2, r2] = points[i + 1];
    shapes.push({ bone: `tail${i}`, a: [0, y, z], b: [0, y2, z2], ra: r, rb: r2, k: i ? 0.03 : 0.03 });
  });
  return { bones, shapes };
}
