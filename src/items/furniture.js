import * as THREE from 'three';
import { SCREEN } from '../core/homeCinema.js';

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
  giradiscos: { name: 'Gira-discos', icon: '🎶', home: true, use: 'discos', cost: { moedas: 35 }, r: 0.45, text: 'Muda a música da ilha' },
  televisao: { name: 'Televisão antiga', icon: '📺', home: true, glow: true, cost: { moedas: 40 }, r: 0.5, text: 'Só dá filmes de gatinhos' },
  cinemaCasa: { name: 'Cinema em casa', icon: '🎬', home: true, cost: { moedas: 60 }, r: 0.95, text: 'Um ecrã grande para verem filmes na Partilha' },
  telefone: { name: 'Telefone de disco', icon: '☎️', home: true, cost: { moedas: 22 }, r: 0.32, text: 'Na mesinha, com fio e tudo' },
  arcade: { name: 'Máquina de jogos', icon: '🕹️', home: true, glow: true, cost: { moedas: 70 }, r: 0.5, text: 'Uma moeda, uma vida' },
  neon: { name: 'Néon da lua', icon: '🌙', home: true, glow: true, cost: { moedas: 30 }, r: 0.4, text: 'Brilha à noite' },
  biombo: { name: 'Biombo de rosas', icon: '🌹', home: true, cost: { moedas: 32 }, r: 0.75, text: 'Para trocar de vestido com mistério' },
  retrato: { name: 'Retrato do gatinho', icon: '🖼️', gift: true, cost: {}, r: 0.45, text: 'Pintado por quem fez a ilha' },
  baloico: { name: 'Baloiço do jardim', icon: '🌸', gift: true, cost: {}, r: 0.95, seat: { y: 0.5, z: 0.02 }, text: 'Para balançar os pés' },
  fonte: { name: 'Fonte dos desejos', icon: '⛲', gift: true, cost: {}, r: 0.9, text: 'Já ouviu muitos segredos' },
  estatua: { name: 'Gatinho dourado', icon: '🏆', gift: true, cost: {}, r: 0.5, text: 'O primeiro gato, com a cauda por rematar' },
  luaCristal: { name: 'Candeeiro de cristal', icon: '💎', special: true, glow: true, cost: { cristal: 3, madeira: 2 }, r: 0.35, text: 'Cristais da gruta, luz de lua' },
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
  giradiscos(g) {
    for (const [x, z] of [[-0.28, 0.17], [0.28, 0.17], [-0.28, -0.17], [0.28, -0.17]]) part(g, pole(0.022, 0.016, 0.42, 10), DARK, x, 0.21, z);
    part(g, box(0.74, 0.22, 0.5), CORAL, 0, 0.52);
    part(g, box(0.75, 0.03, 0.51), CREAM, 0, 0.635);
    part(g, pole(0.19, 0.19, 0.014, 34), '#24262e', -0.1, 0.665);
    part(g, pole(0.065, 0.065, 0.018, 22), '#ffb627', -0.1, 0.667);
    part(g, pole(0.03, 0.03, 0.05, 12), '#c9ced3', 0.25, 0.67, -0.13);
    part(g, pole(0.009, 0.009, 0.24, 8), '#c9ced3', 0.17, 0.695, -0.04).rotation.set(Math.PI / 2, 0, 0.65);
    part(g, box(0.74, 0.44, 0.035), CORAL, 0, 0.85, -0.27).rotation.x = -0.18;
    for (const x of [-0.2, 0.2]) part(g, new THREE.CircleGeometry(0.085, 22), CREAM, x, 0.52, 0.252);
    // Discos encostados por baixo
    ['#7b5ea7', '#2aa1a8', '#ffb627', '#f28fa5', '#27476e'].forEach((c, i) => (part(g, box(0.02, 0.3, 0.3), c, -0.15 + i * 0.045, 0.17).rotation.z = -0.12));
  },
  televisao(g) {
    for (const s of [-1, 1]) for (const z of [-0.12, 0.14]) part(g, pole(0.024, 0.014, 0.34, 10), DARK, s * 0.3, 0.16, z).rotation.z = s * 0.14;
    part(g, box(0.84, 0.62, 0.46), WOOD, 0, 0.63);
    part(g, box(0.76, 0.54, 0.02), CREAM, 0, 0.63, 0.232);
    const screen = mat('#9fd6d2', { emissive: '#7fd0e8', emissiveIntensity: 0, roughness: 0.25 });
    part(g, new THREE.SphereGeometry(1, 26, 16).scale(0.25, 0.2, 0.05), screen, -0.09, 0.63, 0.235);
    part(g, new THREE.TorusGeometry(0.235, 0.022, 8, 4).rotateZ(Math.PI / 4).scale(1.55, 1.25, 1), DARK, -0.09, 0.63, 0.245);
    for (const y of [0.76, 0.66]) part(g, pole(0.034, 0.034, 0.03, 16).rotateX(Math.PI / 2), CORAL, 0.29, y, 0.25);
    for (let i = 0; i < 4; i++) part(g, box(0.09, 0.01, 0.01), DARK, 0.29, 0.56 - i * 0.03, 0.245);
    for (const s of [-1, 1]) {
      part(g, pole(0.006, 0.008, 0.36, 8), '#c9ced3', s * 0.09, 1.1, -0.05).rotation.z = -s * 0.5;
      part(g, new THREE.SphereGeometry(0.018, 10, 8), CORAL, s * 0.175, 1.26, -0.05);
    }
    g.userData.glow = screen;
  },
  cinemaCasa(g) {
    const { w, h, y } = SCREEN;
    part(g, box(w + 0.16, h + 0.16, 0.07), DARK, 0, y, -0.05);
    part(g, box(w + 0.04, h + 0.04, 0.02), '#15161c', 0, y, -0.012);
    for (const s of [-1, 1]) {
      part(g, pole(0.045, 0.045, y * 2 - 0.55, 14), '#e0ac3f', s * (w / 2 + 0.12), y - 0.26, -0.05);
      part(g, new THREE.SphereGeometry(0.085, 16, 12), '#e0ac3f', s * (w / 2 + 0.12), y * 2 - 0.52, -0.05);
      part(g, pole(0.07, 0.2, 0.06, 22), DARK, s * (w / 2 + 0.12), 0.03, -0.05);
    }
    // Móvel baixo, com as colunas de som
    part(g, box(1.7, 0.4, 0.34), WOOD, 0, 0.3, -0.02);
    for (const s of [-1, 1]) {
      part(g, pole(0.03, 0.02, 0.1, 10), DARK, s * 0.7, 0.05, 0.02);
      part(g, pole(0.13, 0.13, 0.03, 26).rotateX(Math.PI / 2), CREAM, s * 0.6, 0.3, 0.155);
      part(g, pole(0.06, 0.06, 0.03, 20).rotateX(Math.PI / 2), CORAL, s * 0.6, 0.3, 0.17);
    }
    part(g, box(0.6, 0.1, 0.02), CREAM, 0, 0.36, 0.155);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: '#1d2350', toneMapped: false }));
    screen.position.set(0, y, 0.004);
    g.add(screen);
    g.userData.screen = screen;
  },
  telefone(g) {
    part(g, pole(0.27, 0.26, 0.04, 28), WOOD, 0, 0.6);
    part(g, pole(0.03, 0.04, 0.58, 12), DARK, 0, 0.3);
    part(g, pole(0.05, 0.19, 0.05, 22), DARK, 0, 0.025);
    part(g, pole(0.19, 0.19, 0.008, 26), CREAM, 0, 0.625);
    part(g, new THREE.CylinderGeometry(0.075, 0.135, 0.11, 4).rotateY(Math.PI / 4).scale(1, 1, 0.9), CORAL, 0, 0.685);
    const dial = part(g, pole(0.052, 0.052, 0.014, 22), CREAM, 0, 0.69, 0.07);
    dial.rotation.x = 1.0;
    for (let i = 0; i < 8; i++) part(g, new THREE.SphereGeometry(0.008, 8, 6), DARK, Math.sin(i * 0.7) * 0.036, 0.694 + Math.cos(i * 0.7) * 0.031, 0.082 - Math.cos(i * 0.7) * 0.02);
    part(g, new THREE.CapsuleGeometry(0.02, 0.19, 5, 12).rotateZ(Math.PI / 2), CORAL, 0, 0.775);
    for (const s of [-1, 1]) part(g, pole(0.03, 0.036, 0.045, 16), CORAL, s * 0.105, 0.755);
    for (let i = 0; i < 12; i++) part(g, new THREE.TorusGeometry(0.013, 0.004, 5, 10).rotateY(Math.PI / 2), CORAL, -0.12 - i * 0.008, 0.7 - Math.sin((i / 11) * Math.PI) * 0.05, 0.05 + i * 0.006);
  },
  arcade(g) {
    const side = new THREE.Shape([[0, 0], [0.62, 0], [0.62, 0.72], [0.74, 0.82], [0.5, 0.92], [0.4, 1.32], [0.56, 1.42], [0.56, 1.64], [0, 1.64]].map(([x, y]) => new THREE.Vector2(x, y)));
    for (const s of [-1, 1]) part(g, new THREE.ExtrudeGeometry(side, { depth: 0.04, bevelEnabled: false }).translate(-0.34, 0, -0.02).rotateY(-Math.PI / 2), '#7b5ea7', s * 0.33, 0);
    part(g, box(0.62, 1.6, 0.34), '#24262e', 0, 0.8, -0.16);
    part(g, box(0.62, 0.72, 0.6), '#27476e', 0, 0.36, -0.03);
    part(g, box(0.62, 0.05, 0.28), CORAL, 0, 0.86, 0.26).rotation.x = 0.4;
    const light = mat('#ff9ccf', { emissive: '#ff5fae', emissiveIntensity: 0.35, roughness: 0.3 });
    part(g, box(0.5, 0.36, 0.02), light, 0, 1.12, 0.075).rotation.x = -0.24;
    part(g, box(0.6, 0.18, 0.02), light, 0, 1.53, 0.225);
    part(g, box(0.62, 0.22, 0.38), '#7b5ea7', 0, 1.53, 0.03);
    // Um gatinho de quadradinhos no ecrã
    for (const [x, y] of [[-2, 2], [2, 2], [-2, 1], [-1, 1], [0, 1], [1, 1], [2, 1], [-2, 0], [0, 0], [2, 0], [-2, -1], [-1, -1], [0, -1], [1, -1], [2, -1]]) part(g, box(0.034, 0.034, 0.012), CREAM, x * 0.038, 1.12 + y * 0.038, 0.09 - y * 0.0093).rotation.x = -0.24;
    part(g, pole(0.01, 0.01, 0.09, 8), '#c9ced3', -0.16, 0.92, 0.25);
    part(g, new THREE.SphereGeometry(0.028, 14, 10), '#ffb627', -0.16, 0.97, 0.25);
    ['#2aa1a8', '#ffb627', CREAM].forEach((c, i) => part(g, pole(0.022, 0.022, 0.025, 14), c, 0.03 + i * 0.075, 0.9, 0.25));
    g.userData.glow = light;
  },
  neon(g) {
    part(g, pole(0.24, 0.27, 0.06, 26), DARK, 0, 0.03);
    part(g, pole(0.02, 0.02, 0.5, 10), '#c9ced3', 0, 0.3);
    const pink = mat('#ffb3d6', { emissive: '#ff4fa0', emissiveIntensity: 0.4 });
    const curve = [];
    for (let i = 0; i <= 14; i++) curve.push(new THREE.Vector3(Math.cos(0.75 + (i / 14) * 4.8) * 0.34, Math.sin(0.75 + (i / 14) * 4.8) * 0.34, 0));
    for (let i = 13; i > 0; i--) curve.push(new THREE.Vector3(0.12 + Math.cos(1.1 + (i / 14) * 4.08) * 0.25, Math.sin(1.1 + (i / 14) * 4.08) * 0.25, 0));
    part(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curve, true), 90, 0.022, 8, true), pink, 0, 0.88);
    const star = [];
    for (let i = 0; i < 10; i++) star.push(new THREE.Vector3(Math.sin(i * 0.6283) * (i % 2 ? 0.045 : 0.1), Math.cos(i * 0.6283) * (i % 2 ? 0.045 : 0.1), 0));
    part(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(star, true, 'catmullrom', 0.05), 60, 0.012, 6, true), pink, 0.24, 0.92);
    g.userData.glow = pink;
  },
  biombo(g) {
    for (let i = -1; i <= 1; i++) {
      const panel = new THREE.Group();
      panel.position.set(i * 0.47, 0, i ? 0.1 : 0);
      g.add(panel);
      panel.rotation.y = -i * 0.42;
      part(panel, box(0.46, 1.4, 0.03), CREAM, 0, 0.78);
      for (const s of [-1, 1]) part(panel, box(0.035, 1.55, 0.05), DARK, s * 0.23, 0.775);
      for (const y of [0.09, 1.49]) part(panel, box(0.46, 0.05, 0.05), DARK, 0, y);
      for (const face of [-1, 1]) for (let k = 0; k < 6; k++) {
        const [x, y] = [(k % 2 ? 0.1 : -0.1), 0.24 + k * 0.215];
        part(panel, new THREE.SphereGeometry(1, 12, 8).scale(0.062, 0.062, 0.012), k % 3 ? CORAL : '#f28fa5', x, y, face * 0.018);
        part(panel, new THREE.TorusGeometry(0.03, 0.008, 6, 14), '#b8323c', x, y, face * 0.028);
        for (const s of [-1, 1]) part(panel, new THREE.SphereGeometry(1, 8, 6).scale(0.04, 0.018, 0.008), '#5d9a4b', x + s * 0.075, y - 0.04, face * 0.017).rotation.z = s * 0.5;
      }
    }
  },
  retrato(g) {
    for (const s of [-1, 1]) part(g, pole(0.018, 0.024, 1.25, 8), DARK, s * 0.2, 0.6, 0).rotation.set(-0.1, 0, -s * 0.13);
    part(g, pole(0.018, 0.024, 1.15, 8), DARK, 0, 0.55, -0.2).rotation.x = 0.25;
    part(g, box(0.62, 0.72, 0.05), '#e0ac3f', 0, 0.98, 0.02).rotation.x = -0.1;
    const canvas = new THREE.Group();
    canvas.position.set(0, 0.98, 0.05);
    canvas.rotation.x = -0.1;
    g.add(canvas);
    part(canvas, box(0.52, 0.62, 0.012), '#8fc7c4');
    part(canvas, new THREE.SphereGeometry(1, 20, 14).scale(0.16, 0.14, 0.012), '#f0a04b', 0, -0.02, 0.008);
    for (const s of [-1, 1]) {
      part(canvas, new THREE.ConeGeometry(0.055, 0.1, 4).scale(1, 1, 0.12), '#f0a04b', s * 0.095, 0.11, 0.008).rotation.z = -s * 0.25;
      part(canvas, new THREE.SphereGeometry(1, 12, 8).scale(0.022, 0.028, 0.008), '#33272a', s * 0.06, 0, 0.02);
    }
    part(canvas, new THREE.SphereGeometry(1, 10, 8).scale(0.016, 0.011, 0.008), CORAL, 0, -0.045, 0.021);
    part(canvas, new THREE.SphereGeometry(1, 18, 12).scale(0.2, 0.09, 0.01), CORAL, 0, -0.22, 0.006);
  },
  baloico(g) {
    for (const s of [-1, 1]) for (const z of [-1, 1]) part(g, pole(0.035, 0.045, 1.75, 12), CREAM, s * 0.85, 0.84, z * 0.3).rotation.x = -z * 0.34;
    part(g, new THREE.CapsuleGeometry(0.045, 1.75, 5, 12).rotateZ(Math.PI / 2), CREAM, 0, 1.66);
    part(g, cushion(1.3, 0.1, 0.6, 2.1), '#f28fa5', 0, 0.44);
    part(g, cushion(1.3, 0.09, 2.1, 0.6), '#f28fa5', 0, 0.68, -0.2).rotation.x = -0.12;
    for (const s of [-1, 1]) part(g, pole(0.012, 0.012, 1.2, 8), DARK, s * 0.58, 1.06);
    for (let i = 0; i < 13; i++) {
      const x = -0.84 + i * 0.14;
      part(g, new THREE.SphereGeometry(0.055, 10, 8), i % 3 ? '#fff4e2' : CORAL, x, 1.7 + (i % 2) * 0.04, i % 2 ? 0.05 : -0.03);
      part(g, new THREE.SphereGeometry(1, 8, 6).scale(0.07, 0.03, 0.045), '#5d9a4b', x + 0.06, 1.66, 0.04);
    }
  },
  fonte(g) {
    const stone = '#cfc5bd';
    part(g, pole(0.85, 0.9, 0.1, 36), stone, 0, 0.05);
    part(g, new THREE.TorusGeometry(0.72, 0.11, 12, 40).rotateX(Math.PI / 2), stone, 0, 0.32);
    part(g, pole(0.76, 0.8, 0.24, 36), stone, 0, 0.18);
    part(g, pole(0.66, 0.66, 0.02, 36), mat('#6fd0d6', { roughness: 0.1 }), 0, 0.345);
    part(g, pole(0.09, 0.14, 0.62, 18), stone, 0, 0.62);
    part(g, new THREE.SphereGeometry(0.36, 26, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 0.45, 1), mat(stone, { side: THREE.DoubleSide }), 0, 1.03);
    part(g, pole(0.32, 0.32, 0.02, 28), mat('#6fd0d6', { roughness: 0.1 }), 0, 1.0);
    for (let i = 0; i < 8; i++) {
      const a = i * 0.785;
      const drop = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.33, 1.0, 0), new THREE.Vector3(0.52, 1.02, 0), new THREE.Vector3(0.56, 0.35, 0)), 10, 0.016, 6).rotateY(a);
      part(g, drop, mat('#c9f1f2', { roughness: 0.1 }));
    }
    part(g, new THREE.SphereGeometry(0.1, 16, 12), CORAL, 0, 1.1);
    for (const [x, z] of [[0.3, 0.2], [-0.2, 0.42], [-0.4, -0.15], [0.1, -0.45]]) part(g, pole(0.035, 0.035, 0.012, 14), '#ffc94d', x, 0.36, z);
  },
  estatua(g) {
    const gold = () => mat('#f2b83d', { roughness: 0.28, metalness: 0.35 });
    part(g, pole(0.4, 0.45, 0.16, 32), DARK, 0, 0.08);
    part(g, pole(0.35, 0.37, 0.12, 32), CREAM, 0, 0.21);
    part(g, new THREE.SphereGeometry(1, 24, 18).scale(0.2, 0.27, 0.22), gold(), 0, 0.5, -0.03);
    part(g, new THREE.SphereGeometry(1, 24, 18).scale(0.2, 0.175, 0.18), gold(), 0, 0.86, 0.04);
    for (const s of [-1, 1]) {
      part(g, new THREE.ConeGeometry(0.072, 0.14, 16).scale(1, 1, 0.6), gold(), s * 0.115, 1.03, 0.03).rotation.z = -s * 0.3;
      part(g, new THREE.CapsuleGeometry(0.05, 0.2, 5, 12), gold(), s * 0.09, 0.4, 0.14);
      part(g, new THREE.SphereGeometry(0.06, 14, 10), gold(), s * 0.09, 0.3, 0.18);
      part(g, new THREE.SphereGeometry(0.024, 12, 8), '#33272a', s * 0.075, 0.88, 0.205);
    }
    part(g, new THREE.SphereGeometry(0.018, 10, 8), CORAL, 0, 0.83, 0.225);
    // A cauda acaba numa ponta de lã solta
    const tail = new THREE.CatmullRomCurve3([[0.1, 0.32, -0.2], [0.32, 0.34, -0.2], [0.38, 0.55, -0.12], [0.3, 0.7, -0.1]].map((p) => new THREE.Vector3(...p)));
    part(g, new THREE.TubeGeometry(tail, 20, 0.035, 8), gold());
    const wool = new THREE.CatmullRomCurve3([[0.3, 0.7, -0.1], [0.27, 0.8, -0.08], [0.36, 0.84, -0.04], [0.42, 0.7, 0.02], [0.42, 0.3, 0.1]].map((p) => new THREE.Vector3(...p)));
    part(g, new THREE.TubeGeometry(wool, 24, 0.013, 6), CORAL);
  },
  luaCristal(g) {
    part(g, pole(0.2, 0.25, 0.1, 8), DARK, 0, 0.05);
    const light = mat('#cdb8ff', { emissive: '#8f6bff', emissiveIntensity: 0, roughness: 0.15 });
    for (const [x, z, h, lean] of [[0, 0, 0.7, 0], [0.13, 0.04, 0.45, -0.3], [-0.12, 0.06, 0.5, 0.28], [0.02, -0.12, 0.4, 0.1], [0.03, 0.14, 0.32, -0.08]]) {
      const c = part(g, new THREE.CylinderGeometry(0.06, 0.075, h, 6), light, x, 0.08 + h / 2, z);
      c.rotation.z = lean;
      const tip = part(g, new THREE.ConeGeometry(0.06, 0.13, 6), light, x - Math.sin(lean) * (h / 2 + 0.065), 0.08 + h / 2 + Math.cos(lean) * (h / 2 + 0.065), z);
      tip.rotation.z = lean;
    }
    g.userData.glow = light;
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
