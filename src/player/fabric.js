import * as THREE from 'three';

const SIZE = 128;
const textures = new Map(); // partilhadas por toda a gente, por isso nunca se deitam fora

function star(c, x, y, r) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const k = i % 2 ? r * 0.45 : r;
    c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  c.fill();
}

function heart(c, x, y, r) {
  c.beginPath();
  c.moveTo(x, y + r);
  c.bezierCurveTo(x - r * 1.7, y - r * 0.2, x - r * 0.7, y - r * 1.4, x, y - r * 0.45);
  c.bezierCurveTo(x + r * 0.7, y - r * 1.4, x + r * 1.7, y - r * 0.2, x, y + r);
  c.fill();
}

const twice = (fn) => (c) => {
  fn(c, 32, 32);
  fn(c, 96, 96);
};

const DRAW = {
  riscas: (c) => {
    c.fillRect(0, 0, SIZE, 32);
    c.fillRect(0, 64, SIZE, 32);
  },
  bolinhas: twice((c, x, y) => {
    c.beginPath();
    c.arc(x, y, 17, 0, Math.PI * 2);
    c.fill();
  }),
  xadrez: (c) => {
    c.globalAlpha = 0.55;
    c.fillRect(0, 0, 64, SIZE);
    c.fillRect(0, 0, SIZE, 64);
    c.globalAlpha = 1;
  },
  flores: twice((c, x, y) => {
    for (let i = 0; i < 5; i++) {
      c.beginPath();
      c.arc(x + Math.cos(i * 1.257) * 11, y + Math.sin(i * 1.257) * 11, 8.5, 0, Math.PI * 2);
      c.fill();
    }
  }),
  coracoes: twice((c, x, y) => heart(c, x, y, 17)),
  estrelas: twice((c, x, y) => star(c, x, y, 22)),
  rosas: twice((c, x, y) => {
    const main = c.fillStyle;
    c.fillStyle = '#5d8a4e';
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(x + s * 17, y + 9, 10, 5, s * 0.5, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = main;
    c.beginPath();
    c.arc(x, y, 14, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#00000040';
    c.lineWidth = 2;
    c.beginPath();
    for (let t = 0; t < 12; t += 0.3) c.lineTo(x + Math.cos(t) * t, y + Math.sin(t) * t);
    c.stroke();
    c.fillStyle = main;
  }),
  cerejas: twice((c, x, y) => {
    c.strokeStyle = '#4b7a3d';
    c.lineWidth = 3;
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(x + 2, y - 18);
      c.quadraticCurveTo(x + s * 8, y - 8, x + s * 10, y + 6);
      c.stroke();
      c.beginPath();
      c.arc(x + s * 10, y + 9, 9, 0, Math.PI * 2);
      c.fill();
    }
  }),
  luas: twice((c, x, y) => {
    c.beginPath();
    c.arc(x, y, 16, 0.6, Math.PI * 2 - 0.6);
    c.arc(x + 8, y, 11, Math.PI * 2 - 1, 1, true);
    c.fill();
    star(c, x + 14, y, 7);
  }),
  arcade: (c) => {
    c.lineWidth = 6;
    c.strokeStyle = c.fillStyle;
    c.beginPath();
    for (let i = 0; i < 5; i++) c.lineTo(8 + i * 12, 30 + (i % 2) * 14);
    c.stroke();
    c.beginPath();
    c.moveTo(82, 16);
    c.lineTo(108, 48);
    c.lineTo(74, 48);
    c.fill();
    c.beginPath();
    c.arc(34, 94, 13, 0, Math.PI * 2);
    c.stroke();
    for (let i = 0; i < 3; i++) c.fillRect(76, 80 + i * 13, 34, 6);
  },
  leopardo: (c) => {
    c.strokeStyle = c.fillStyle;
    c.lineWidth = 7;
    for (let i = 0; i < 12; i++) {
      const x = 16 + (i % 4) * 32 + (Math.floor(i / 4) % 2) * 14;
      const y = 22 + Math.floor(i / 4) * 42;
      c.beginPath();
      c.ellipse(x % SIZE, y, 9, 7, i, i, i + 4.4);
      c.stroke();
    }
  },
};

function texture({ color, color2, pattern }, u, v) {
  const key = [color, color2, pattern, u, v].join();
  if (!textures.has(key)) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    const c = canvas.getContext('2d');
    c.fillStyle = color;
    c.fillRect(0, 0, SIZE, SIZE);
    c.fillStyle = color2;
    DRAW[pattern](c);
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(u, v);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    textures.set(key, t);
  }
  return textures.get(key);
}

export const plain = (color, roughness = 0.85, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });

/** Material de uma peça. `u` e `v` dizem quantas vezes o padrão se repete. */
export function fabric(item, u = 5, v = 2, extra = {}) {
  if (!DRAW[item.pattern]) return plain(item.color, 0.88, extra);
  return new THREE.MeshStandardMaterial({ map: texture(item, u, v), roughness: 0.88, ...extra });
}
