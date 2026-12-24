import * as THREE from 'three';

const SIZE = 256; // píxeis por metro
const cache = new Map();

/** Cada padrão desenha 1 m² em tons claros de cinzento; a cor vem depois, de quem constrói. */
const DRAW = {
  liso(g) {
    speckle(g, 260, 0.025);
  },
  tabuas(g) {
    for (let i = 0; i < 5; i++) {
      const y = (i * SIZE) / 5;
      g.fillStyle = `rgba(0,0,0,${0.02 + (i % 3) * 0.025})`;
      g.fillRect(0, y, SIZE, SIZE / 5);
      g.fillStyle = 'rgba(0,0,0,0.3)';
      g.fillRect(0, y, SIZE, 3);
      g.fillStyle = 'rgba(255,255,255,0.35)';
      g.fillRect(0, y + 3, SIZE, 2);
    }
  },
  tijolo(g) {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, SIZE, SIZE);
    const h = SIZE / 8;
    const w = SIZE / 4;
    for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) {
      g.fillStyle = `rgb(${[205, 190, 214, 198][(r * 3 + ((c + 4) % 4) * 5) % 4]},`.replace(/(\d+),/, '$1,$1,$1)');
      g.fillRect(c * w + (r % 2) * (w / 2) + 2.5, r * h + 2.5, w - 5, h - 5);
    }
  },
  azulejo(g) {
    grid(g, 5, (x, y, s) => {
      g.fillStyle = 'rgba(255,255,255,0.8)';
      g.fillRect(x + s * 0.14, y + s * 0.12, s * 0.5, s * 0.08);
    });
  },
  riscas(g) {
    g.fillStyle = 'rgba(0,0,0,0.13)';
    for (let i = 0; i < 4; i++) g.fillRect((i * SIZE) / 4, 0, SIZE / 8, SIZE);
  },
  flores(g) {
    for (const [x, y, r] of [[0.25, 0.25, 1], [0.75, 0.75, 1], [0.75, 0.25, 0.55], [0.25, 0.75, 0.55]]) {
      g.fillStyle = 'rgba(0,0,0,0.2)';
      for (let k = 0; k < 5; k++) circle(g, x * SIZE + Math.cos(k * 1.257) * 13 * r, y * SIZE + Math.sin(k * 1.257) * 13 * r, 9 * r);
      g.fillStyle = '#ffffff';
      circle(g, x * SIZE, y * SIZE, 6 * r);
    }
  },
  soalho(g) {
    for (let i = 0; i < 6; i++) {
      const y = (i * SIZE) / 6;
      g.fillStyle = `rgba(0,0,0,${[0.03, 0.12, 0.06, 0.15, 0.02, 0.09][i]})`;
      g.fillRect(0, y, SIZE, SIZE / 6);
      g.fillStyle = 'rgba(0,0,0,0.32)';
      g.fillRect(0, y, SIZE, 2.5);
      g.fillRect(((i * 97) % SIZE), y, 2.5, SIZE / 6);
    }
  },
  mosaico(g) {
    grid(g, 4);
  },
  xadrez(g) {
    g.fillStyle = 'rgba(0,0,0,0.42)';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) g.fillRect((i * SIZE) / 4, (j * SIZE) / 4, SIZE / 4, SIZE / 4);
  },
  pedra(g) {
    g.fillStyle = 'rgba(0,0,0,0.28)';
    g.fillRect(0, 0, SIZE, SIZE);
    for (const [x, y, w, h, t] of [[0, 0, 0.55, 0.36, 236], [0.55, 0, 0.45, 0.5, 214], [0, 0.36, 0.34, 0.64, 222], [0.34, 0.36, 0.21, 0.3, 240], [0.34, 0.66, 0.42, 0.34, 210], [0.55, 0.5, 0.45, 0.16, 228], [0.76, 0.66, 0.24, 0.34, 238]]) {
      g.fillStyle = `rgb(${t},${t},${t})`;
      g.beginPath();
      g.roundRect(x * SIZE + 4, y * SIZE + 4, w * SIZE - 8, h * SIZE - 8, 12);
      g.fill();
    }
  },
  alcatifa(g) {
    speckle(g, 2600, 0.09);
  },
  telha(g) {
    // Quatro fiadas de telhas redondas por metro.
    g.fillStyle = 'rgba(0,0,0,0.42)';
    g.fillRect(0, 0, SIZE, SIZE);
    const s = SIZE / 4;
    for (let r = 0; r <= 4; r++) for (let c = -1; c <= 4; c++) {
      const x = c * s + (r % 2) * (s / 2);
      const y = SIZE - r * s;
      const t = [255, 236, 246, 228][(r * 2 + ((c + 4) % 4) * 3) % 4];
      g.fillStyle = `rgb(${t},${t},${t})`;
      g.beginPath();
      g.roundRect(x + 2, y - s - 8, s - 4, s * 1.1, [0, 0, s * 0.42, s * 0.42]);
      g.fill();
    }
  },
};

function circle(g, x, y, r) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}

function speckle(g, n, alpha) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = `rgba(0,0,0,${((i * 7919) % 100) / 100 * alpha})`;
    g.fillRect((i * 1741) % SIZE, (i * 6007) % SIZE, 4, 4);
  }
}

function grid(g, n, inside) {
  const s = SIZE / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    g.fillStyle = `rgba(0,0,0,${[0.02, 0.07, 0.04][(i * 2 + j) % 3]})`;
    g.fillRect(i * s, j * s, s, s);
    inside?.(i * s, j * s, s);
  }
  g.fillStyle = 'rgba(0,0,0,0.26)';
  for (let i = 0; i < n; i++) {
    g.fillRect(i * s, 0, 3, SIZE);
    g.fillRect(0, i * s, SIZE, 3);
  }
}

/** Material de um padrão, pronto a levar a cor de cada peça. */
export function surface(pattern, extra = {}) {
  const key = pattern + JSON.stringify(extra);
  if (cache.has(key)) return cache.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, SIZE, SIZE);
  DRAW[pattern](g);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  const material = new THREE.MeshStandardMaterial({ map, roughness: pattern === 'azulejo' ? 0.35 : 0.9, ...extra });
  cache.set(key, material);
  return material;
}
