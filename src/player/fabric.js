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
