import * as THREE from 'three';

/**
 * Móveis para a casa, pagos em moedas. `seat` é a altura do assento e `flat`
 * o que se pisa sem tropeçar. `glow` acende-se ao anoitecer.
 */
export const FURNITURE = {
  sofa: { name: 'Sofá', icon: '🛋️', home: true, cost: { moedas: 40 }, r: 0.85, seat: { y: 0.46, z: 0.08 }, text: 'Cabem dois, ou um e muitos bichos' },
  poltrona: { name: 'Poltrona', icon: '🪑', home: true, cost: { moedas: 25 }, r: 0.55, seat: { y: 0.46, z: 0.06 }, text: 'Para ler até tarde' },
  cadeira: { name: 'Cadeira', icon: '🪑', home: true, cost: { moedas: 10 }, r: 0.36, seat: { y: 0.48, z: 0.02 }, text: 'Simples e direitinha' },
  mesa: { name: 'Mesa redonda', icon: '🍽️', home: true, cost: { moedas: 20 }, r: 0.7, text: 'Com chá sempre quente' },
  secretaria: { name: 'Toucador', icon: '💄', home: true, cost: { moedas: 45 }, r: 0.7, text: 'Com espelho e muitos frascos' },
  estanteLivros: { name: 'Estante', icon: '📚', home: true, cost: { moedas: 30 }, r: 0.6, text: 'Livros de todas as cores' },
  piano: { name: 'Piano', icon: '🎹', home: true, cost: { moedas: 80 }, r: 0.8, text: 'Os bichos preferem as teclas graves' },
  candeeiro: { name: 'Candeeiro', icon: '💡', home: true, glow: true, cost: { moedas: 15 }, r: 0.3, text: 'Acende-se ao anoitecer' },
  planta: { name: 'Planta grande', icon: '🌿', home: true, cost: { moedas: 12 }, r: 0.35, text: 'Pede pouco e dá muito verde' },
  tapete: { name: 'Tapete redondo', icon: '🧶', home: true, flat: true, cost: { moedas: 18 }, r: 0.95, text: 'Pisa-se à vontade' },
  tapeteGato: { name: 'Tapete de gato', icon: '🐱', home: true, flat: true, cost: { moedas: 28 }, r: 0.9, text: 'Tem orelhas e tudo' },
  pinheiro: { name: 'Pinheirinho de Natal', icon: '🎄', home: true, glow: true, cost: { moedas: 25 }, r: 0.55, text: 'Com luzes que se acendem à noite' },
};

const WOOD = '#a9774b';
const DARK = '#6d4730';
const CREAM = '#fff1d6';
const TEAL = '#2f8f95';
const CORAL = '#f2545b';
const BOOKS = ['#d9534f', '#f0a04b', '#4d9ea8', '#7d5aa6', '#6aa84f', '#e8c15a'];

const mat = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });

function part(g, geo, color, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, color.isMaterial ? color : mat(color));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return m;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const pole = (r0, r1, h, n = 18) => new THREE.CylinderGeometry(r0, r1, h, n);
/** Almofada: uma cápsula deitada ao longo de X e achatada. */
const cushion = (w, r, sy = 1, sz = 1) => new THREE.CapsuleGeometry(r, Math.max(0.01, w - r * 2), 6, 18).rotateZ(Math.PI / 2).scale(1, sy, sz);

function sofa(g, width, color, pillow) {
  const half = width / 2;
  part(g, cushion(width, 0.2, 0.75, 1.75), color, 0, 0.27, 0.02);
  part(g, cushion(width - 0.1, 0.18, 1.75, 0.75), color, 0, 0.62, -0.3);
  for (const s of [-1, 1]) {
    part(g, new THREE.CapsuleGeometry(0.115, 0.48, 6, 16).rotateX(Math.PI / 2).scale(1, 1.35, 1), color, s * (half - 0.04), 0.47, 0.02);
    for (const z of [-0.22, 0.24]) part(g, pole(0.035, 0.025, 0.14, 10), DARK, s * (half - 0.16), 0.07, z);
  }
  const seats = width > 1 ? [-1, 1] : [0];
  for (const s of seats) part(g, cushion(width > 1 ? half - 0.1 : width - 0.24, 0.1, 0.75, 2.5), pillow, s * (half / 2 - 0.03), 0.41, 0.07);
}

export const BUILD_FURNITURE = {
  sofa: (g) => {
    sofa(g, 1.6, TEAL, '#8cc7cc');
    part(g, new THREE.SphereGeometry(0.17, 18, 12).scale(1, 1, 0.45), '#ffb627', -0.48, 0.62, -0.1).rotation.x = -0.3;
  },
  poltrona: (g) => sofa(g, 0.95, CORAL, '#ffc2b0'),
  cadeira(g) {
    part(g, pole(0.25, 0.24, 0.07, 26), '#ffb627', 0, 0.45);
    for (const [x, z] of [[-0.17, 0.15], [0.17, 0.15], [-0.17, -0.17], [0.17, -0.17]]) part(g, pole(0.028, 0.022, 0.43, 10), WOOD, x, 0.215, z);
    for (const x of [-0.17, 0.17]) part(g, pole(0.024, 0.028, 0.5, 10), WOOD, x, 0.7, -0.2);
    for (const y of [0.72, 0.9]) part(g, cushion(0.42, 0.045, 1, 0.6), WOOD, 0, y, -0.2);
  },
  mesa(g) {
    part(g, pole(0.62, 0.6, 0.07, 36), WOOD, 0, 0.66);
    part(g, pole(0.4, 0.4, 0.012, 32), CREAM, 0, 0.702);
    part(g, pole(0.07, 0.1, 0.62, 16), DARK, 0, 0.33);
    part(g, pole(0.12, 0.32, 0.08, 24), DARK, 0, 0.04);
    part(g, new THREE.SphereGeometry(0.12, 20, 14).scale(1, 0.85, 1), CORAL, 0, 0.8);
    part(g, new THREE.SphereGeometry(0.025, 10, 8), '#ffb627', 0, 0.915);
    part(g, new THREE.TorusGeometry(0.055, 0.014, 8, 18), CORAL, -0.14, 0.81);
    part(g, pole(0.014, 0.024, 0.13, 10), CORAL, 0.15, 0.83).rotation.z = -0.8;
    for (const [x, z] of [[0.28, 0.18], [-0.26, 0.2]]) {
      part(g, pole(0.1, 0.07, 0.015, 20), '#ffffff', x, 0.715, z);
      part(g, pole(0.055, 0.035, 0.07, 18), '#ffffff', x, 0.755, z);
      part(g, pole(0.045, 0.045, 0.004, 16), '#b8722f', x, 0.791, z);
    }
  },
  secretaria(g) {
    part(g, box(1.15, 0.07, 0.46), CREAM, 0, 0.7);
    for (const s of [-1, 1]) {
      part(g, box(0.3, 0.66, 0.42), '#f2b5bd', s * 0.41, 0.35);
      for (const y of [0.2, 0.42, 0.6]) part(g, new THREE.SphereGeometry(0.022, 10, 8), '#e0ac3f', s * 0.41, y, 0.22);
    }
    part(g, new THREE.TorusGeometry(0.3, 0.035, 10, 36), '#e0ac3f', 0, 1.08, -0.16);
    part(g, new THREE.CircleGeometry(0.29, 32), mat('#dff3f5', { roughness: 0.1 }), 0, 1.08, -0.155);
    for (const [x, h, c] of [[-0.42, 0.13, '#7b5ea7'], [-0.3, 0.09, '#2aa1a8'], [0.34, 0.16, CORAL], [0.46, 0.1, '#ffb627']]) {
      part(g, pole(0.035, 0.045, h, 14), c, x, 0.735 + h / 2, 0.02);
      part(g, new THREE.SphereGeometry(0.024, 10, 8), CREAM, x, 0.755 + h, 0.02);
    }
  },
  estanteLivros(g) {
    for (const s of [-1, 1]) part(g, box(0.06, 1.7, 0.34), WOOD, s * 0.5, 0.85);
    part(g, box(1, 1.7, 0.04), DARK, 0, 0.85, -0.15);
    for (let row = 0; row <= 4; row++) part(g, box(1.02, 0.05, 0.34), WOOD, 0, 0.03 + row * 0.41);
    for (let row = 0; row < 4; row++) {
      let x = -0.42;
      for (let i = 0; x < 0.36; i++) {
        const k = (i * 5 + row * 7) % 6;
        const [w, h] = [0.055 + (k % 3) * 0.018, 0.22 + (k % 4) * 0.03];
        part(g, box(w, h, 0.2), BOOKS[k], x + w / 2, 0.055 + row * 0.41 + h / 2, 0.02);
        x += w + 0.008;
      }
    }
  },
  piano(g) {
    part(g, box(1.4, 1.05, 0.36), '#27476e', 0, 0.56, -0.16);
    part(g, box(1.48, 0.06, 0.46), '#1d3553', 0, 1.1, -0.14);
    part(g, box(1.4, 0.12, 0.3), '#27476e', 0, 0.63, 0.14);
    part(g, box(1.26, 0.03, 0.2), '#ffffff', 0, 0.702, 0.17);
    for (let i = 0; i < 18; i++) {
      if (i % 7 === 2 || i % 7 === 6) continue;
      part(g, box(0.034, 0.03, 0.12), '#24262e', -0.585 + i * 0.069, 0.725, 0.13);
    }
    for (const s of [-1, 1]) part(g, box(0.08, 0.6, 0.1), '#1d3553', s * 0.63, 0.3, 0.22);
    part(g, box(0.4, 0.28, 0.02), CREAM, 0, 0.92, 0.04).rotation.x = -0.18;
    part(g, new THREE.SphereGeometry(0.09, 16, 12), CORAL, 0.5, 1.21, -0.14);
  },
  candeeiro(g) {
    part(g, pole(0.17, 0.2, 0.05, 26), DARK, 0, 0.025);
    part(g, pole(0.022, 0.022, 1.35, 10), '#e0ac3f', 0, 0.7);
    const shade = mat('#ffe3ae', { emissive: '#ff9d2e', emissiveIntensity: 0, side: THREE.DoubleSide });
    part(g, new THREE.CylinderGeometry(0.15, 0.27, 0.32, 28, 1, true), shade, 0, 1.45);
    g.userData.glow = shade;
  },
  planta(g) {
    part(g, pole(0.24, 0.18, 0.36, 24), CREAM, 0, 0.18);
    part(g, new THREE.TorusGeometry(0.24, 0.03, 8, 26).rotateX(Math.PI / 2), '#ffb627', 0, 0.34);
    for (let i = 0; i < 12; i++) {
      const leaf = new THREE.SphereGeometry(0.1, 12, 8).scale(1, 3.4 - (i % 3) * 0.5, 0.22).translate(0, 0.36, 0);
      const m = part(g, leaf, i % 2 ? '#3f8a48' : '#6db04f', 0, 0.34);
      m.rotation.set(0.2 + (i % 3) * 0.32, i * 2.4, 0, 'YXZ');
    }
  },
  tapete(g) {
    [CORAL, CREAM, '#ffb627', CREAM, TEAL].forEach((c, i) => part(g, pole(0.95 - i * 0.19, 0.95 - i * 0.19, 0.014, 44), c, 0, 0.034 + i * 0.006));
  },
  tapeteGato(g) {
    const fur = '#f0a04b';
    part(g, pole(0.74, 0.74, 0.016, 44).scale(1.12, 1, 1), fur, 0, 0.034, 0.08);
    for (const s of [-1, 1]) {
      part(g, pole(0.32, 0.32, 0.016, 3), fur, s * 0.52, 0.033, -0.55).rotation.y = Math.PI + s * 0.35;
      part(g, pole(0.17, 0.17, 0.016, 3), '#ffc2b0', s * 0.52, 0.036, -0.55).rotation.y = Math.PI + s * 0.35;
      part(g, pole(0.1, 0.1, 0.012, 22), '#33272a', s * 0.3, 0.041, 0.02);
      for (const k of [-0.06, 0.06]) part(g, box(0.34, 0.008, 0.022), CREAM, s * 0.58, 0.046, 0.26 + k).rotation.y = -s * k * 3;
    }
    part(g, pole(0.27, 0.27, 0.01, 28).scale(1.25, 1, 0.8), CREAM, 0, 0.043, 0.36);
    part(g, pole(0.075, 0.075, 0.01, 18).scale(1.3, 1, 0.9), CORAL, 0, 0.05, 0.27);
  },
  pinheiro(g) {
    part(g, pole(0.17, 0.13, 0.24, 20), CORAL, 0, 0.12);
    part(g, pole(0.05, 0.06, 0.2, 10), DARK, 0, 0.3);
    for (const [y, r, h] of [[0.6, 0.5, 0.55], [0.93, 0.4, 0.5], [1.24, 0.28, 0.45]]) part(g, new THREE.ConeGeometry(r, h, 24), '#3f8a56', 0, y);
    const light = mat('#ffe08a', { emissive: '#ffb53d', emissiveIntensity: 0 });
    for (let i = 0; i < 18; i++) {
      const y = 0.42 + i * 0.05;
      const tier = y < 0.78 ? [0.325, 0.5, 0.55] : y < 1.08 ? [0.68, 0.4, 0.5] : [1.015, 0.28, 0.45];
      const r = tier[1] * (1 - (y - tier[0]) / tier[2]);
      part(g, new THREE.SphereGeometry(0.036, 12, 8), i % 3 ? [CORAL, '#2aa1a8', '#ffb627', '#7b5ea7'][i % 4] : light, Math.sin(i * 2.4) * r, y, Math.cos(i * 2.4) * r);
    }
    part(g, new THREE.OctahedronGeometry(0.09), light, 0, 1.52);
    g.userData.glow = light;
  },
};
