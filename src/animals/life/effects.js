import * as THREE from 'three';

const SIZE = 96;

function drawIcon(draw) {
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  const g = c.getContext('2d');
  g.translate(SIZE / 2, SIZE / 2);
  draw(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function heart(g, fill) {
  g.beginPath();
  g.moveTo(0, 30);
  g.bezierCurveTo(-52, -4, -30, -44, 0, -16);
  g.bezierCurveTo(30, -44, 52, -4, 0, 30);
  g.fillStyle = fill;
  g.fill();
  g.lineWidth = 6;
  g.strokeStyle = '#fff';
  g.stroke();
}

function letter(text, fill) {
  return (g) => {
    g.font = `800 64px "Grandstander Variable", sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = 12;
    g.strokeStyle = '#fff';
    g.strokeText(text, 0, 4);
    g.fillStyle = fill;
    g.fillText(text, 0, 4);
  };
}

const ICONS = {
  coracao: (g) => heart(g, '#f0506e'),
  zzz: letter('z', '#5b78c9'),
  nota: letter('♪', '#e8862e'),
  espanto: letter('!', '#e4572e'),
  estrela: (g) => {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 15 : 34, a = (i * Math.PI) / 5 - Math.PI / 2;
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath();
    g.lineJoin = 'round';
    g.lineWidth = 8;
    g.strokeStyle = '#fff';
    g.stroke();
    g.fillStyle = '#ffc93c';
    g.fill();
  },
  migalha: (g) => { g.fillStyle = '#b9773f'; g.beginPath(); g.arc(0, 0, 14, 0, 7); g.fill(); },
  po: (g) => {
    const f = g.createRadialGradient(0, 0, 4, 0, 0, 42);
    f.addColorStop(0, 'rgba(255,248,230,0.9)');
    f.addColorStop(1, 'rgba(255,248,230,0)');
    g.fillStyle = f;
    g.fillRect(-48, -48, 96, 96);
  },
};

/** Balão branco com um desenho dentro, que fica por cima de quem tem um pedido. */
export function createThought() {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, toneMapped: false }));
  sprite.visible = false;
  let shown = null;
  return {
    sprite,
    show(icon) {
      if (icon === shown) return;
      shown = icon;
      sprite.visible = !!icon;
      sprite.material.map?.dispose();
      if (!icon) return;
      sprite.material.map = drawIcon((g) => {
        g.fillStyle = '#fffaf0';
        g.strokeStyle = '#5a3d52';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(0, -8, 33, 0.72 * Math.PI, 2.28 * Math.PI);
        g.lineTo(0, 42);
        g.closePath();
        g.fill();
        g.stroke();
        g.font = '36px "Apple Color Emoji", "Noto Color Emoji", "Segoe UI Emoji", sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = '#5a3d52';
        g.fillText(icon, 0, -5);
      });
      sprite.material.needsUpdate = true;
    },
  };
}

/** Corações, sono, espanto e migalhas: uma reserva fixa de pequenas imagens. */
export function createEffects(max = 48) {
  const group = new THREE.Group();
  const textures = new Map();
  const texture = (kind) => {
    if (!textures.has(kind)) textures.set(kind, drawIcon(ICONS[kind]));
    return textures.get(kind);
  };
  const pool = Array.from({ length: max }, () => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, toneMapped: false }));
    sprite.visible = false;
    group.add(sprite);
    return { sprite, life: 0, total: 1, size: 0.1, v: new THREE.Vector3(), gravity: 0 };
  });
  let next = 0;

  function emit(kind, at, { size = 0.21, life = 1.3, up = 0.45, spread = 0.18, gravity = 0 } = {}) {
    const p = pool[next++ % max];
    const r = () => (Math.random() - 0.5) * 2;
    p.sprite.material.map = texture(kind);
    p.sprite.position.copy(at).add(p.v.set(r() * spread, r() * spread * 0.3, r() * spread));
    p.v.set(r() * 0.12, up * (0.8 + Math.random() * 0.4), r() * 0.12);
    if (gravity) p.v.multiply({ x: 5, y: 1, z: 5 });
    Object.assign(p, { life, total: life, size, gravity });
    p.sprite.visible = true;
  }

  return {
    group,
    emit,
    burst(kind, at, n, options) { for (let i = 0; i < n; i++) emit(kind, at, options); },
    update(dt) {
      for (const p of pool) {
        if (p.life <= 0) continue;
        p.life -= dt;
        p.v.y -= p.gravity * dt;
        p.sprite.position.addScaledVector(p.v, dt);
        const t = 1 - p.life / p.total;
        p.sprite.scale.setScalar(p.size * Math.min(1, t * 6) * (1 + t * 0.25));
        p.sprite.material.opacity = Math.min(1, (1 - t) * 2.5);
        if (p.life <= 0) p.sprite.visible = false;
      }
    },
  };
}
