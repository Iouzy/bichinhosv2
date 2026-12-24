import * as THREE from 'three';

/**
 * Cozinha, casa de banho, quarto e sala, à escala real: `w` × `d` são os metros
 * que ocupam. As versões melhores são objetos diferentes, com mais peças à vista
 * (mais bocas, mais portas, mais espaço), e o que fazem a mais vem daí.
 * O que é preciso para as ter está em `ladders.js`.
 */
export const APPLIANCES = {
  fogareiro: { name: 'Fogareiro de campismo', icon: '🏕️', room: 'cozinha', wall: true, w: 0.9, d: 0.55, cost: { moedas: 15 }, does: 'cozinhar', cooks: 1, batch: 1, text: 'Duas bocas em cima de uma banquinha' },
  fogaoForno: { name: 'Fogão com forno', icon: '🍳', room: 'cozinha', wall: true, w: 0.7, d: 0.65, cost: { moedas: 60 }, does: 'cozinhar', cooks: 2, batch: 1, text: 'Quatro bocas, e um forno para bolos e assados' },
  fogaoGrande: { name: 'Fogão grande com chaminé', icon: '👩‍🍳', room: 'cozinha', wall: true, w: 1.3, d: 0.7, cost: { moedas: 140 }, does: 'cozinhar', cooks: 3, batch: 2, text: 'Seis bocas e dois fornos: cada receita sai a dobrar' },
  geleira: { name: 'Geleira', icon: '🧊', room: 'cozinha', w: 0.75, d: 0.45, cost: { moedas: 12 }, does: 'guardar', shelves: 3, text: 'Uma caixa com gelo. Cabem três coisas' },
  frigorifico: { name: 'Frigorífico redondinho', icon: '🥛', room: 'cozinha', wall: true, w: 0.7, d: 0.65, cost: { moedas: 60 }, does: 'guardar', shelves: 8, text: 'Uma porta e quatro prateleiras. Cabem oito coisas' },
  frigorificoGrande: { name: 'Frigorífico de duas portas', icon: '🧀', room: 'cozinha', wall: true, w: 1.05, d: 0.72, cost: { moedas: 140 }, does: 'guardar', shelves: 18, pets: true, text: 'Dezoito coisas, e uma portinha em baixo para os bichos se servirem' },
  microondas: { name: 'Micro-ondas de botão', icon: '📻', room: 'cozinha', wall: true, w: 0.6, d: 0.5, cost: { moedas: 25 }, does: 'aquecer', plates: 1, text: 'Pequenino, cabe um prato' },
  microondasDigital: { name: 'Micro-ondas com relógio', icon: '⏲️', room: 'cozinha', wall: true, glow: true, w: 0.7, d: 0.52, cost: { moedas: 55 }, does: 'aquecer', plates: 2, text: 'Com luz, relógio e dois pratos de cada vez' },
  microondasGrill: { name: 'Coluna de micro-ondas e grelha', icon: '🔥', room: 'cozinha', wall: true, glow: true, w: 0.66, d: 0.6, cost: { moedas: 110 }, does: 'aquecer', plates: 4, text: 'Uma coluna até cima, com quatro pratos de cada vez' },
  alguidar: { name: 'Banca com alguidar', icon: '🪣', room: 'cozinha', wall: true, w: 0.85, d: 0.5, cost: { moedas: 10 }, does: 'lavar', washes: 1, text: 'Água fria e paciência, uma peça de cada vez' },
  lavaloica: { name: 'Lava-loiça', icon: '🚰', room: 'cozinha', wall: true, w: 1.1, d: 0.6, cost: { moedas: 45 }, does: 'lavar', washes: 3, text: 'Torneira, armário e escorredor: três peças de cada vez' },
  lavaloicaDuplo: { name: 'Bancada com duas cubas', icon: '🫧', room: 'cozinha', wall: true, w: 1.8, d: 0.62, cost: { moedas: 110 }, does: 'lavar', washes: 99, text: 'Duas cubas e máquina de lavar: fica tudo limpo de uma vez' },
  bancada: { name: 'Bancada de cozinha', icon: '🔪', room: 'cozinha', wall: true, w: 1, d: 0.6, cost: { moedas: 20 }, text: 'Para preparar tudo, com gavetas' },
  armarioCima: { name: 'Louceiro', icon: '🍶', room: 'cozinha', wall: true, w: 1, d: 0.42, cost: { moedas: 30 }, text: 'Pratos e chávenas à vista' },
  selha: { name: 'Selha de madeira', icon: '🛁', room: 'banho', w: 0.95, d: 0.95, cost: { moedas: 15 }, does: 'banho', fits: 1, text: 'Um bicho de cada vez, com água da panela' },
  banheira: { name: 'Banheira de pés', icon: '🛁', room: 'banho', wall: true, w: 1.65, d: 0.8, cost: { moedas: 70 }, does: 'banho', fits: 2, text: 'Dourada nos pés, com espaço para dois bichos' },
  banheiraGrande: { name: 'Banheira redonda com espuma', icon: '🫧', room: 'banho', w: 1.8, d: 1.8, cost: { moedas: 160 }, does: 'banho', fits: 9, text: 'Tem degrau, jatos e espuma: vão todos' },
  sanita: { name: 'Sanita', icon: '🚽', room: 'banho', wall: true, w: 0.45, d: 0.68, cost: { moedas: 20 }, does: 'sanita', text: 'Com autoclismo de corrente' },
  lavatorio: { name: 'Lavatório com espelho', icon: '🪞', room: 'banho', wall: true, w: 0.62, d: 0.48, cost: { moedas: 25 }, does: 'cara', text: 'Para lavar a cara e os dentes' },
  colchao: { name: 'Colchão no chão', icon: '🛏️', room: 'quarto', wall: true, w: 1, d: 1.95, cost: { moedas: 12 }, does: 'dormir', beds: 1, text: 'Dorme-se bem, com um bicho aos pés' },
  cama: { name: 'Cama de madeira', icon: '🛏️', room: 'quarto', wall: true, w: 1.45, d: 2.05, cost: { moedas: 65 }, does: 'dormir', beds: 3, text: 'Com cabeceira e colcha: sobem três bichos' },
  camaDossel: { name: 'Cama de dossel', icon: '👑', room: 'quarto', wall: true, w: 1.9, d: 2.15, cost: { moedas: 150 }, does: 'dormir', beds: 9, text: 'Cortinas de renda e lugar para todos' },
  roupeiro: { name: 'Roupeiro', icon: '🚪', room: 'quarto', wall: true, w: 1.15, d: 0.58, use: 'aspeto', cost: { moedas: 40 }, text: 'Abre o teu guarda-roupa' },
  mesinha: { name: 'Mesinha de cabeceira', icon: '🌛', room: 'quarto', wall: true, glow: true, w: 0.46, d: 0.4, cost: { moedas: 15 }, text: 'Com candeeiro para ler' },
  pufe: { name: 'Pufe', icon: '🟠', room: 'sala', w: 0.75, d: 0.75, cost: { moedas: 10 }, seat: { y: 0.36, z: 0 }, does: 'descansar', text: 'Afunda-se um bocadinho' },
  sofaCanto: { name: 'Sofá de canto', icon: '🛋️', room: 'sala', wall: true, w: 2.5, d: 1.6, cost: { moedas: 130 }, seat: { y: 0.46, z: -0.32 }, does: 'descansar', text: 'Almofadas, manta, e lugar para a família toda' },
  televisaoPequena: { name: 'Televisãozinha portátil', icon: '📺', room: 'sala', glow: true, w: 0.55, d: 0.42, cost: { moedas: 18 }, does: 'ver', channels: 3, text: 'A preto e branco. Apanha três canais' },
  televisaoGrande: { name: 'Televisão com móvel e colunas', icon: '🎞️', room: 'sala', wall: true, glow: true, w: 1.9, d: 0.5, cost: { moedas: 140 }, does: 'ver', channels: 9, text: 'Ecrã largo, som dos dois lados e todos os canais' },
  caixote: { name: 'Caixote de fruta', icon: '📦', room: 'sala', w: 0.7, d: 0.5, cost: { moedas: 5 }, does: 'comer', seats: 1, text: 'Serve de mesa enquanto não há outra' },
  mesaJantar: { name: 'Mesa de jantar', icon: '🕯️', room: 'sala', glow: true, w: 1.9, d: 0.95, cost: { moedas: 120 }, does: 'comer', seats: 9, text: 'Toalha, velas e lugar para toda a gente' },
};

const WOOD = '#a9774b';
const DARK = '#6d4730';
const CREAM = '#fff1d6';
const WHITE = '#fbf8f2';
const STEEL = '#c3cbd0';
const INK = '#33303a';
const MINT = '#9ed8c6';
const CORAL = '#f2545b';
const GOLD = '#e0ac3f';
const ROSE = '#f2b5bd';
const TEAL = '#2f8f95';

const mat = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...extra });
function part(g, geo, color, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, color.isMaterial ? color : mat(color));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return m;
}
/** Caixa de cantos redondos: `r` arredonda as arestas ao alto. */
function box(w, h, d, r = 0.02) {
  const [a, b] = [w / 2 - r, d / 2 - r];
  const s = new THREE.Shape();
  s.absarc(a, b, r, 0, Math.PI / 2);
  s.absarc(-a, b, r, Math.PI / 2, Math.PI);
  s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5);
  s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2);
  return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 5 }).rotateX(-Math.PI / 2).translate(0, -h / 2, 0);
}
const plain = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const pole = (r0, r1, h, n = 18) => new THREE.CylinderGeometry(r0, r1, h, n);
const ball = (r, sy = 1) => new THREE.SphereGeometry(r, 20, 14).scale(1, sy, 1);
/** Almofada fofa de `w` × `h` × `d`. */
function pillow(w, h, d) {
  const g = new THREE.SphereGeometry(0.5, 24, 16);
  const p = g.attributes.position;
  const soft = (v) => Math.sign(v) * Math.min(0.5, Math.abs(v) ** 0.55 * 0.5 ** 0.45);
  for (let i = 0; i < p.count; i++) p.setXYZ(i, soft(p.getX(i)) * w, p.getY(i) * h, soft(p.getZ(i)) * d);
  g.computeVertexNormals();
  return g;
}
const handle = (g, x, y, z, w = 0.16, color = STEEL) => part(g, new THREE.CapsuleGeometry(0.012, w, 4, 8).rotateZ(Math.PI / 2), color, x, y, z);
const knob = (g, x, y, z, color = INK, r = 0.022) => part(g, pole(r, r, 0.03, 14).rotateX(Math.PI / 2), color, x, y, z);

function burner(g, x, y, z, r = 0.085) {
  part(g, pole(r * 0.55, r * 0.6, 0.02, 18), INK, x, y + 0.01, z);
  part(g, new THREE.TorusGeometry(r, 0.008, 6, 22).rotateX(Math.PI / 2), INK, x, y + 0.03, z);
  for (const a of [0, Math.PI / 2]) part(g, plain(r * 2.1, 0.012, 0.012), INK, x, y + 0.03, z).rotation.y = a;
}
function pot(g, x, y, z, color, r = 0.1, h = 0.11) {
  part(g, pole(r, r * 0.92, h, 24), color, x, y + h / 2, z);
  part(g, ball(r * 1.02, 0.28), color, x, y + h, z);
  part(g, ball(0.018), GOLD, x, y + h + r * 0.3, z);
  for (const s of [-1, 1]) part(g, new THREE.TorusGeometry(0.022, 0.007, 6, 12), INK, x + s * (r + 0.012), y + h * 0.72, z);
}
function tap(g, x, y, z, h = 0.24) {
  part(g, pole(0.016, 0.02, h, 12), STEEL, x, y + h / 2, z);
  part(g, new THREE.TorusGeometry(0.07, 0.014, 8, 16, Math.PI).rotateY(-Math.PI / 2), STEEL, x, y + h, z + 0.07);
  for (const s of [-1, 1]) part(g, ball(0.024), s < 0 ? CORAL : TEAL, x + s * 0.075, y + 0.03, z);
}
/** Armário baixo com portas, tampo e rodapé. */
function cabinet(g, w, d, color, doors, { h = 0.84, top = '#d9b98c' } = {}) {
  part(g, plain(w - 0.04, 0.08, d - 0.08), INK, 0, 0.04, -0.02);
  part(g, plain(w, h - 0.08, d - 0.02), color, 0, 0.08 + (h - 0.08) / 2, -0.01);
  part(g, box(w + 0.02, 0.04, d + 0.02, 0.015), top, 0, h + 0.02);
  const each = w / doors;
  for (let i = 0; i < doors; i++) {
    const x = -w / 2 + each * (i + 0.5);
    part(g, box(each - 0.05, h - 0.18, 0.02, 0.008), color, x, h / 2 + 0.04, d / 2 - 0.012);
    part(g, plain(each - 0.15, h - 0.3, 0.008), WHITE, x, h / 2 + 0.04, d / 2);
    part(g, ball(0.016), GOLD, x + (i % 2 ? -1 : 1) * (each / 2 - 0.05), h * 0.72, d / 2 + 0.012);
  }
}
function sinkBowl(g, x, y, z, w, d) {
  part(g, box(w, 0.02, d, 0.05), STEEL, x, y + 0.045, z);
  part(g, box(w - 0.06, 0.02, d - 0.06, 0.05), '#7f8b93', x, y + 0.05, z);
  part(g, box(w - 0.1, 0.012, d - 0.1, 0.05), '#a9dbe8', x, y + 0.058, z);
}
function plates(g, x, y, z, n = 4) {
  for (let i = 0; i < n; i++) part(g, pole(0.09, 0.09, 0.008, 22).rotateX(Math.PI / 2 - 0.15), i % 2 ? WHITE : MINT, x, y + 0.09, z - i * 0.035);
}
function bedding(g, w, long, y, cover, z = 0) {
  part(g, pillow(w, 0.24, long), WHITE, 0, y, z);
  part(g, pillow(w + 0.05, 0.22, long * 0.68), cover, 0, y + 0.045, z + long * 0.17);
  part(g, pillow(w + 0.055, 0.2, 0.22), WHITE, 0, y + 0.075, z - long * 0.16);
}
const lit = (color, emissive) => mat(color, { emissive, emissiveIntensity: 0, roughness: 0.3 });

export const BUILD_APPLIANCES = {
  fogareiro(g) {
    for (const x of [-0.38, 0.38]) for (const z of [-0.2, 0.2]) part(g, plain(0.05, 0.72, 0.05), WOOD, x, 0.36, z);
    part(g, plain(0.9, 0.05, 0.55), '#c99763', 0, 0.74);
    part(g, plain(0.8, 0.03, 0.42), WOOD, 0, 0.24);
    part(g, box(0.62, 0.09, 0.34, 0.03), TEAL, -0.06, 0.81);
    for (const x of [-0.21, 0.09]) burner(g, x, 0.855, -0.02, 0.075);
    for (const x of [-0.21, 0.09]) knob(g, x, 0.81, 0.175, CREAM);
    part(g, pole(0.12, 0.12, 0.3, 22), '#5aa0c8', 0.24, 0.41);
    part(g, ball(0.12, 0.5), '#5aa0c8', 0.24, 0.56);
    part(g, pole(0.03, 0.03, 0.08, 12), GOLD, 0.24, 0.65);
    pot(g, -0.21, 0.89, -0.02, CORAL, 0.085, 0.09);
  },
  fogaoForno(g) {
    part(g, box(0.7, 0.82, 0.62, 0.04), MINT, 0, 0.45);
    for (const x of [-0.28, 0.28]) for (const z of [-0.24, 0.24]) part(g, pole(0.025, 0.02, 0.06, 10), INK, x, 0.03, z);
    part(g, box(0.72, 0.03, 0.65, 0.04), WHITE, 0, 0.875);
    for (const x of [-0.17, 0.17]) for (const z of [-0.15, 0.14]) burner(g, x, 0.89, z);
    part(g, box(0.7, 0.2, 0.05, 0.02), WHITE, 0, 0.98, -0.295);
    part(g, pole(0.06, 0.06, 0.015, 24).rotateX(Math.PI / 2), CREAM, 0, 0.99, -0.265);
    for (const a of [0.4, 2.2]) part(g, plain(0.006, 0.04, 0.004), INK, Math.sin(a) * 0.018, 0.99 + Math.cos(a) * 0.018, -0.256).rotation.z = -a;
    for (let i = 0; i < 5; i++) knob(g, -0.26 + i * 0.13, 0.79, 0.32, i === 2 ? CORAL : WHITE, 0.026);
    part(g, box(0.56, 0.42, 0.03, 0.03), WHITE, 0, 0.45, 0.315);
    part(g, plain(0.4, 0.2, 0.012), INK, 0, 0.42, 0.333);
    handle(g, 0, 0.61, 0.35, 0.38);
    pot(g, 0.17, 0.925, -0.15, CORAL);
    part(g, pole(0.1, 0.08, 0.04, 22), INK, -0.17, 0.945, 0.14);
    part(g, new THREE.CapsuleGeometry(0.012, 0.16, 4, 8).rotateX(Math.PI / 2), DARK, -0.17, 0.955, 0.3);
  },
  fogaoGrande(g) {
    const body = '#b8323c';
    part(g, box(1.3, 0.78, 0.66, 0.03), body, 0, 0.49);
    part(g, plain(1.22, 0.1, 0.58), INK, 0, 0.05);
    part(g, box(1.32, 0.04, 0.7, 0.03), STEEL, 0, 0.9);
    for (const x of [-0.45, 0, 0.45]) for (const z of [-0.16, 0.15]) burner(g, x, 0.915, z, 0.095);
    for (let i = 0; i < 8; i++) knob(g, -0.525 + i * 0.15, 0.82, 0.35, GOLD, 0.026);
    for (const x of [-0.32, 0.32]) {
      part(g, box(0.58, 0.46, 0.03, 0.03), body, x, 0.5, 0.34);
      part(g, plain(0.42, 0.2, 0.012), INK, x, 0.47, 0.358);
      part(g, plain(0.36, 0.14, 0.014), mat('#ffb45e', { emissive: '#ff8a2e', emissiveIntensity: 0.5 }), x, 0.46, 0.359);
      handle(g, x, 0.68, 0.38, 0.42, GOLD);
      part(g, box(0.58, 0.12, 0.03, 0.02), body, x, 0.18, 0.34);
      handle(g, x, 0.18, 0.37, 0.2, GOLD);
    }
    // Azulejo atrás e chaminé por cima
    part(g, plain(1.3, 0.72, 0.03), WHITE, 0, 1.27, -0.33);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2) part(g, plain(0.135, 0.135, 0.008), MINT, -0.576 + i * 0.144, 0.985 + j * 0.144, -0.313);
    part(g, plain(1.3, 0.09, 0.56), STEEL, 0, 1.68, -0.06);
    part(g, new THREE.CylinderGeometry(0.26, 0.9, 0.38, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 0.42), body, 0, 1.91, -0.08);
    part(g, plain(0.36, 0.42, 0.3), body, 0, 2.24, -0.17);
    handle(g, 0, 1.6, -0.3, 1);
    [CORAL, GOLD, TEAL].forEach((c, i) => {
      part(g, pole(0.008, 0.008, 0.14, 8), STEEL, -0.4 + i * 0.13, 1.53, -0.3);
      part(g, ball(0.035, 0.5), c, -0.4 + i * 0.13, 1.45, -0.3);
    });
    pot(g, -0.45, 0.955, -0.16, TEAL, 0.12, 0.17);
    pot(g, 0.45, 0.955, 0.12, CORAL, 0.11, 0.1);
    pot(g, 0, 0.955, -0.16, GOLD, 0.09, 0.12);
  },
  geleira(g) {
    part(g, box(0.72, 0.36, 0.42, 0.05), '#4f93c4', 0, 0.2);
    part(g, box(0.75, 0.09, 0.45, 0.05), WHITE, 0, 0.42);
    part(g, plain(0.73, 0.03, 0.43), CORAL, 0, 0.3);
    part(g, plain(0.1, 0.08, 0.02), WHITE, 0, 0.35, 0.22);
    for (const s of [-1, 1]) part(g, new THREE.TorusGeometry(0.07, 0.014, 6, 14, Math.PI).rotateY(Math.PI / 2).rotateZ(-s * Math.PI / 2), INK, s * 0.36, 0.32);
  },
  frigorifico(g) {
    const c = '#f5c8a8';
    part(g, box(0.7, 1.46, 0.58, 0.09), c, 0, 0.83, -0.03);
    part(g, ball(0.5, 0.1).scale(0.69, 1.2, 0.56), c, 0, 1.56, -0.03);
    part(g, box(0.68, 1.36, 0.07, 0.03), c, 0, 0.85, 0.28);
    for (const x of [-0.26, 0.26]) part(g, pole(0.03, 0.02, 0.1, 10), STEEL, x, 0.05, 0.18);
    for (const y of [0.42, 0.47]) part(g, plain(0.6, 0.012, 0.01), STEEL, 0, y, 0.318);
    part(g, new THREE.CapsuleGeometry(0.018, 0.26, 4, 10), STEEL, -0.27, 1.02, 0.35);
    part(g, box(0.18, 0.05, 0.01, 0.004), STEEL, 0.12, 1.38, 0.318);
    [[0.1, 1.12, CORAL], [0.22, 1.02, GOLD], [0.02, 0.98, TEAL]].forEach(([x, y, k]) => part(g, ball(0.022, 1), k, x, y, 0.318));
    part(g, plain(0.12, 0.15, 0.004), WHITE, 0.16, 0.86, 0.319).rotation.z = 0.08;
  },
  frigorificoGrande(g) {
    part(g, box(1.05, 1.84, 0.62, 0.04), TEAL, 0, 0.98, -0.04);
    part(g, plain(0.96, 0.08, 0.5), INK, 0, 0.04, -0.04);
    for (const s of [-1, 1]) {
      part(g, box(0.505, 1.28, 0.07, 0.025), TEAL, s * 0.262, 1.24, 0.3);
      part(g, new THREE.CapsuleGeometry(0.018, 0.62, 4, 10), GOLD, s * 0.055, 1.2, 0.36);
    }
    part(g, box(1.03, 0.44, 0.07, 0.025), TEAL, 0, 0.34, 0.3);
    handle(g, 0.28, 0.48, 0.35, 0.3, GOLD);
    // Água e gelo, e a portinha dos bichos com uma patinha
    part(g, box(0.2, 0.3, 0.02, 0.008), INK, -0.29, 1.32, 0.335);
    part(g, plain(0.13, 0.05, 0.01), '#a9dbe8', -0.29, 1.42, 0.348);
    part(g, pole(0.13, 0.13, 0.02, 24).rotateX(Math.PI / 2), WHITE, -0.27, 0.34, 0.34);
    part(g, ball(0.045, 0.85).scale(1, 1, 0.3), CORAL, -0.27, 0.315, 0.35);
    for (const [x, y] of [[-0.06, 0.05], [-0.02, 0.075], [0.02, 0.075], [0.06, 0.05]]) part(g, ball(0.018).scale(1, 1, 0.4), CORAL, -0.27 + x, 0.33 + y, 0.352);
    for (const [x, y, k] of [[0.2, 1.5, CORAL], [0.34, 1.56, GOLD], [0.28, 1.4, ROSE]]) part(g, ball(0.022), k, x, y, 0.34);
    part(g, plain(0.16, 0.12, 0.004), WHITE, 0.27, 1.27, 0.338);
    for (const x of [-0.3, 0, 0.3]) part(g, box(0.24, 0.16, 0.3, 0.02), '#cfa06a', x, 1.98, -0.05);
  },
  microondas(g) {
    for (const x of [-0.26, 0.26]) for (const z of [-0.2, 0.2]) part(g, plain(0.04, 0.78, 0.04), WOOD, x, 0.39, z);
    part(g, plain(0.6, 0.04, 0.5), '#c99763', 0, 0.79);
    part(g, plain(0.54, 0.03, 0.44), WOOD, 0, 0.3);
    plates(g, 0, 0.31, 0.05);
    part(g, box(0.48, 0.27, 0.34, 0.03), CREAM, 0, 0.95, -0.02);
    part(g, plain(0.28, 0.18, 0.012), INK, -0.07, 0.95, 0.152);
    part(g, plain(0.24, 0.14, 0.014), '#6b6470', -0.07, 0.95, 0.153);
    knob(g, 0.17, 1, 0.16, CORAL, 0.03);
    knob(g, 0.17, 0.91, 0.16, INK, 0.022);
  },
  microondasDigital(g) {
    cabinet(g, 0.7, 0.5, MINT, 2);
    part(g, box(0.62, 0.34, 0.4, 0.03), WHITE, 0, 1.05, -0.03);
    const window = lit('#4b4654', '#ffb45e');
    part(g, plain(0.38, 0.24, 0.012), window, -0.09, 1.05, 0.172);
    part(g, plain(0.012, 0.24, 0.03), STEEL, 0.12, 1.05, 0.185);
    part(g, plain(0.12, 0.05, 0.01), lit('#1f4a3f', '#6affc0'), 0.215, 1.15, 0.172);
    for (let i = 0; i < 9; i++) part(g, box(0.028, 0.022, 0.01, 0.004), i === 8 ? CORAL : '#cfd6da', 0.178 + (i % 3) * 0.037, 1.08 - Math.floor(i / 3) * 0.045, 0.174);
    part(g, pole(0.05, 0.035, 0.08, 18), CORAL, -0.2, 1.26, 0);
    g.userData.glow = window;
  },
  microondasGrill(g) {
    part(g, plain(0.6, 0.08, 0.5), INK, 0, 0.04, -0.03);
    part(g, plain(0.66, 2, 0.57), '#d8b48a', 0, 1.08, -0.015);
    part(g, box(0.6, 0.4, 0.02, 0.008), '#c79a6a', 0, 0.32, 0.275);
    handle(g, 0, 0.47, 0.3, 0.3, GOLD);
    const window = lit('#4b4654', '#ff9a3e');
    for (const [y, h] of [[0.82, 0.46], [1.36, 0.38]]) {
      part(g, box(0.6, h, 0.03, 0.01), INK, 0, y, 0.28);
      part(g, plain(0.46, h - 0.18, 0.012), window, 0, y - 0.03, 0.298);
      handle(g, 0, y + h / 2 - 0.06, 0.32, 0.42);
    }
    part(g, plain(0.22, 0.05, 0.012), lit('#1f4a3f', '#6affc0'), 0, 1.6, 0.285);
    for (const x of [-0.2, 0.2]) knob(g, x, 1.6, 0.29, STEEL, 0.026);
    part(g, box(0.6, 0.36, 0.02, 0.008), '#c79a6a', 0, 1.86, 0.275);
    handle(g, 0, 1.72, 0.3, 0.3, GOLD);
    g.userData.glow = window;
  },
  alguidar(g) {
    for (const x of [-0.36, 0.36]) for (const z of [-0.18, 0.18]) part(g, plain(0.05, 0.68, 0.05), WOOD, x, 0.34, z);
    part(g, plain(0.85, 0.05, 0.5), '#c99763', 0, 0.7);
    part(g, new THREE.CylinderGeometry(0.23, 0.17, 0.15, 28, 1, true), mat('#e8743b', { side: THREE.DoubleSide }), -0.14, 0.8);
    part(g, pole(0.17, 0.17, 0.01, 26), '#e8743b', -0.14, 0.73);
    part(g, pole(0.215, 0.215, 0.01, 26), '#a9dbe8', -0.14, 0.84);
    part(g, new THREE.TorusGeometry(0.23, 0.016, 8, 30).rotateX(Math.PI / 2), '#e8743b', -0.14, 0.875);
    part(g, pole(0.11, 0.09, 0.24, 20), STEEL, 0.05, 0.12);
    part(g, plain(0.09, 0.03, 0.06), '#ffd98a', 0.24, 0.74, 0.1);
    plates(g, 0.26, 0.72, -0.05, 3);
  },
  lavaloica(g) {
    cabinet(g, 1.1, 0.6, ROSE, 2, { top: WHITE });
    sinkBowl(g, -0.2, 0.84, 0.02, 0.5, 0.42);
    tap(g, -0.2, 0.88, -0.23);
    part(g, plain(0.4, 0.02, 0.36), WOOD, 0.32, 0.89);
    plates(g, 0.32, 0.9, 0.08, 5);
    part(g, plain(1.1, 0.12, 0.02), MINT, 0, 0.94, -0.29);
  },
  lavaloicaDuplo(g) {
    cabinet(g, 1.8, 0.62, '#3f7fa8', 3, { top: '#f2ebe0' });
    for (const x of [-0.62, -0.12]) sinkBowl(g, x, 0.84, 0.02, 0.44, 0.42);
    tap(g, -0.37, 0.88, -0.23, 0.32);
    // Máquina de lavar loiça à direita, com luz
    part(g, box(0.56, 0.72, 0.03, 0.01), WHITE, 0.6, 0.46, 0.305);
    part(g, plain(0.5, 0.06, 0.012), INK, 0.6, 0.76, 0.322);
    handle(g, 0.6, 0.68, 0.34, 0.36);
    part(g, plain(1.8, 0.4, 0.02), WHITE, 0, 1.08, -0.3);
    for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) part(g, plain(0.14, 0.14, 0.008), '#8fc0dc', -0.825 + i * 0.15, 0.98 + j * 0.15, -0.288);
    part(g, plain(1.8, 0.03, 0.18), WOOD, 0, 1.3, -0.21);
    [CORAL, GOLD, MINT, ROSE].forEach((c, i) => part(g, pole(0.045, 0.035, 0.08, 18), c, -0.7 + i * 0.16, 1.355, -0.21));
    part(g, pole(0.07, 0.05, 0.11, 18), '#e4572e', 0.62, 1.37, -0.21);
    for (let i = 0; i < 7; i++) part(g, ball(0.05, 1.5), i % 2 ? '#3f8a48' : '#6db04f', 0.62 + Math.sin(i * 0.9) * 0.05, 1.48 + (i % 3) * 0.03, -0.21 + Math.cos(i * 0.9) * 0.04);
    plates(g, 0.42, 0.9, 0.02, 5);
  },
  bancada(g) {
    cabinet(g, 1, 0.6, MINT, 2);
    part(g, plain(0.4, 0.025, 0.28), WOOD, -0.2, 0.895, 0.05);
    part(g, ball(0.045), CORAL, -0.25, 0.95, 0.05);
    part(g, ball(0.045), '#f4802b', -0.14, 0.95, 0.09);
    [0.13, 0.1, 0.075].forEach((h, i) => (part(g, pole(0.05, 0.05, h, 18), CREAM, 0.16 + i * 0.13, 0.88 + h / 2, -0.15), part(g, pole(0.053, 0.053, 0.02, 18), WOOD, 0.16 + i * 0.13, 0.89 + h, -0.15)));
  },
  armarioCima(g) {
    cabinet(g, 1, 0.42, CREAM, 2, { h: 0.8, top: WOOD });
    for (const s of [-1, 1]) part(g, plain(0.04, 1, 0.26), WOOD, s * 0.48, 1.34, -0.08);
    part(g, plain(1, 1, 0.02), CREAM, 0, 1.34, -0.2);
    for (const y of [1.14, 1.46]) part(g, plain(0.94, 0.03, 0.26), WOOD, 0, y, -0.08);
    part(g, box(1.08, 0.06, 0.34, 0.02), WOOD, 0, 1.86, -0.05);
    for (const y of [1.155, 1.475]) for (let i = 0; i < 4; i++) part(g, pole(0.095, 0.095, 0.01, 24).rotateX(Math.PI / 2 - 0.12), [MINT, WHITE, ROSE, WHITE][(i + Math.round(y)) % 4], -0.33 + i * 0.22, y + 0.1, -0.14);
    for (let i = 0; i < 4; i++) part(g, pole(0.045, 0.034, 0.07, 18), [CORAL, GOLD, TEAL, ROSE][i], -0.33 + i * 0.22, 0.875, 0.02);
  },
  selha(g) {
    part(g, new THREE.CylinderGeometry(0.46, 0.39, 0.42, 30, 1, true), mat(WOOD, { side: THREE.DoubleSide }), 0, 0.23);
    for (let i = 0; i < 20; i++) part(g, plain(0.012, 0.42, 0.012), DARK, Math.sin(i * 0.314) * 0.43, 0.23, Math.cos(i * 0.314) * 0.43);
    for (const y of [0.1, 0.36]) part(g, new THREE.TorusGeometry(y > 0.2 ? 0.455 : 0.41, 0.014, 6, 36).rotateX(Math.PI / 2), GOLD, 0, y);
    part(g, pole(0.39, 0.39, 0.02, 30), DARK, 0, 0.04);
    part(g, pole(0.43, 0.43, 0.01, 30), '#a9dbe8', 0, 0.35);
    for (const [x, z, r] of [[0.1, 0.1, 0.09], [-0.15, 0.05, 0.07], [0.02, -0.16, 0.08]]) part(g, ball(r, 0.6), WHITE, x, 0.37, z);
  },
  banheira(g) {
    const tub = new THREE.SphereGeometry(1, 36, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(0.8, 0.46, 0.38);
    part(g, tub, mat(WHITE, { roughness: 0.25, side: THREE.DoubleSide }), 0, 0.6);
    part(g, tub.clone().scale(1.02, 1.03, 1.03), mat(ROSE, { roughness: 0.3 }), 0, 0.6);
    part(g, new THREE.TorusGeometry(1, 0.04, 10, 44).rotateX(Math.PI / 2).scale(0.8, 0.8, 0.38), WHITE, 0, 0.6);
    part(g, pole(1, 1, 0.01, 36).scale(0.76, 1, 0.35), '#a9dbe8', 0, 0.52);
    for (const x of [-0.45, 0.45]) for (const z of [-0.2, 0.2]) {
      part(g, ball(0.06), GOLD, x, 0.17, z);
      part(g, pole(0.03, 0.045, 0.14, 12), GOLD, x, 0.07, z);
    }
    part(g, pole(0.018, 0.018, 0.86, 10), GOLD, -0.72, 0.43, -0.3);
    part(g, new THREE.TorusGeometry(0.09, 0.016, 8, 16, Math.PI).rotateY(-0.6), GOLD, -0.65, 0.86, -0.25);
    for (let i = 0; i < 9; i++) part(g, ball(0.075 + (i % 3) * 0.02, 0.7), WHITE, -0.5 + i * 0.12, 0.54, (i % 3 - 1) * 0.13);
  },
  banheiraGrande(g) {
    part(g, pole(0.9, 0.9, 0.56, 48), TEAL, 0, 0.28);
    for (let i = 0; i < 28; i++) if (i % 2) part(g, plain(0.19, 0.18, 0.02), WHITE, Math.sin(i * 0.2244) * 0.895, 0.3, Math.cos(i * 0.2244) * 0.895).rotation.y = i * 0.2244;
    part(g, new THREE.TorusGeometry(0.82, 0.08, 12, 52).rotateX(Math.PI / 2), WHITE, 0, 0.58);
    part(g, pole(0.76, 0.76, 0.012, 48), mat('#8fd8ea', { roughness: 0.15 }), 0, 0.565);
    for (let i = 0; i < 16; i++) part(g, ball(0.09 + (i % 4) * 0.025, 0.75), WHITE, Math.sin(i * 2.4) * (0.2 + (i % 5) * 0.11), 0.58, Math.cos(i * 2.4) * (0.2 + (i % 5) * 0.11));
    part(g, box(0.7, 0.24, 0.3, 0.04), '#d9b98c', 0, 0.12, 0.76);
    part(g, pole(0.02, 0.025, 0.3, 12), GOLD, 0, 0.75, -0.8);
    part(g, new THREE.TorusGeometry(0.1, 0.02, 8, 16, Math.PI).rotateY(-Math.PI / 2), GOLD, 0, 0.9, -0.7);
    part(g, ball(0.06, 0.9), GOLD, 0.5, 0.63, 0.1);
    part(g, ball(0.04), GOLD, 0.53, 0.71, 0.13);
    for (const [x, c] of [[-0.6, CORAL], [-0.48, ROSE]]) part(g, pole(0.035, 0.04, 0.14, 14), c, x, 0.71, -0.55);
  },
  sanita(g) {
    part(g, ball(0.2).scale(0.92, 0.95, 1.2), WHITE, 0, 0.28, 0.09);
    part(g, pole(0.12, 0.16, 0.2, 24), WHITE, 0, 0.1, 0.02);
    part(g, new THREE.TorusGeometry(0.15, 0.03, 10, 30).rotateX(Math.PI / 2).scale(1, 1, 1.25), WOOD, 0, 0.42, 0.1);
    part(g, pole(0.14, 0.14, 0.01, 26).scale(1, 1, 1.25), '#a9dbe8', 0, 0.4, 0.1);
    part(g, box(0.38, 0.4, 0.03, 0.01), WOOD, 0, 0.62, -0.16).rotation.x = -0.12;
    part(g, pole(0.02, 0.02, 1.1, 10), GOLD, 0, 0.95, -0.28);
    part(g, box(0.42, 0.28, 0.2, 0.03), WHITE, 0, 1.6, -0.23);
    part(g, pole(0.004, 0.004, 0.5, 6), GOLD, 0.16, 1.24, -0.16);
    part(g, ball(0.025, 1.4), WOOD, 0.16, 0.98, -0.16);
  },
  lavatorio(g) {
    part(g, pole(0.07, 0.12, 0.72, 22), WHITE, 0, 0.36, -0.06);
    part(g, box(0.6, 0.14, 0.44, 0.1), WHITE, 0, 0.78);
    part(g, ball(0.2, 0.1), '#a9dbe8', 0, 0.845, 0.04);
    tap(g, 0, 0.85, -0.15, 0.13);
    part(g, ball(0.27).scale(1, 1.25, 0.07), GOLD, 0, 1.52, -0.2);
    part(g, ball(0.24).scale(1, 1.25, 0.08), mat('#dff3f5', { roughness: 0.05, metalness: 0.3 }), 0, 1.52, -0.197);
    part(g, pole(0.03, 0.025, 0.09, 14), TEAL, 0.22, 0.89, -0.08);
    for (const [r, c] of [[0.15, CORAL], [-0.2, GOLD]]) part(g, plain(0.01, 0.13, 0.01), c, 0.22, 0.95, -0.08).rotation.z = r;
  },
  colchao(g) {
    part(g, pillow(0.98, 0.26, 1.92), '#e9d9b8', 0, 0.13);
    for (let i = 0; i < 5; i++) part(g, plain(0.03, 0.004, 1.7), CORAL, -0.36 + i * 0.18, 0.262);
    part(g, pillow(0.7, 0.15, 0.4), WHITE, 0, 0.3, -0.7);
    part(g, pillow(1, 0.16, 1.05), TEAL, 0, 0.22, 0.4);
  },
  cama(g) {
    part(g, box(1.45, 0.2, 2, 0.04), WOOD, 0, 0.3);
    for (const x of [-0.66, 0.66]) {
      part(g, pole(0.045, 0.05, 1.05, 14), DARK, x, 0.52, -0.97);
      part(g, ball(0.065), DARK, x, 1.07, -0.97);
      part(g, pole(0.045, 0.05, 0.6, 14), DARK, x, 0.3, 0.97);
      part(g, ball(0.06), DARK, x, 0.62, 0.97);
    }
    part(g, box(1.3, 0.5, 0.05, 0.02), WOOD, 0, 0.78, -0.97);
    part(g, ball(0.1).scale(1, 0.9, 0.35), CORAL, 0, 0.85, -0.935);
    part(g, box(1.3, 0.2, 0.05, 0.02), WOOD, 0, 0.46, 0.97);
    bedding(g, 1.36, 1.86, 0.48, CORAL);
    for (const s of [-1, 1]) part(g, pillow(0.56, 0.17, 0.36), WHITE, s * 0.32, 0.65, -0.7);
  },
  camaDossel(g) {
    part(g, box(1.86, 0.24, 2.1, 0.05), CREAM, 0, 0.32);
    for (const x of [-0.88, 0.88]) for (const z of [-1, 1]) {
      part(g, pole(0.04, 0.05, 2.15, 16), CREAM, x, 1.08, z);
      for (const y of [0.55, 1.2, 1.9]) part(g, new THREE.TorusGeometry(0.05, 0.014, 6, 18).rotateX(Math.PI / 2), GOLD, x, y, z);
      part(g, ball(0.07), GOLD, x, 2.2, z);
    }
    for (const z of [-1, 1]) part(g, plain(1.8, 0.05, 0.05), CREAM, 0, 2.12, z);
    for (const x of [-0.88, 0.88]) part(g, plain(0.05, 0.05, 2), CREAM, x, 2.12);
    const lace = mat('#fff3f3', { side: THREE.DoubleSide, roughness: 0.95 });
    // Cortinas apanhadas aos cantos e um folho à volta
    for (const x of [-0.88, 0.88]) for (const z of [-0.93, 0.93]) for (let i = 0; i < 4; i++) {
      const t = i / 4;
      part(g, pole(0.05 + t * 0.03, 0.02 + t * 0.012, 0.85, 8), lace, x, 1.68, z - Math.sign(z) * t * 0.32).rotation.x = -Math.sign(z) * t * 0.35;
      part(g, pole(0.03, 0.06, 0.8, 8), lace, x, 0.88, z - Math.sign(z) * t * 0.1);
    }
    for (let i = 0; i < 15; i++) for (const z of [-1, 1]) part(g, ball(0.07, 1.1).scale(1, 1, 0.3), ROSE, -0.8 + i * 0.114, 2.05, z);
    for (let i = 0; i < 17; i++) for (const x of [-0.88, 0.88]) part(g, ball(0.07, 1.1).scale(0.3, 1, 1), ROSE, x, 2.05, -0.91 + i * 0.114);
    const back = new THREE.Shape().moveTo(-0.84, 0).lineTo(0.84, 0).lineTo(0.84, 0.5).bezierCurveTo(0.6, 0.55, 0.5, 0.95, 0, 0.95).bezierCurveTo(-0.5, 0.95, -0.6, 0.55, -0.84, 0.5);
    part(g, new THREE.ExtrudeGeometry(back, { depth: 0.07, bevelEnabled: false }), ROSE, 0, 0.45, -1.04);
    for (let i = 0; i < 6; i++) part(g, ball(0.02), GOLD, -0.5 + i * 0.2, 0.95 + (i % 2) * 0.13, -0.96);
    bedding(g, 1.74, 1.92, 0.54, '#d9798e');
    for (const s of [-1, 1]) part(g, pillow(0.68, 0.2, 0.42), WHITE, s * 0.42, 0.75, -0.7);
    for (const s of [-1, 1]) part(g, pillow(0.42, 0.17, 0.32), ROSE, s * 0.28, 0.84, -0.5);
    part(g, pillow(0.3, 0.16, 0.24), GOLD, 0, 0.88, -0.34);
  },
  roupeiro(g) {
    part(g, box(1.15, 1.86, 0.52, 0.03), WOOD, 0, 1.02, -0.02);
    part(g, box(1.22, 0.08, 0.58, 0.03), DARK, 0, 1.98);
    part(g, box(1.2, 0.1, 0.56, 0.03), DARK, 0, 0.06);
    for (const s of [-1, 1]) {
      part(g, box(0.53, 1.36, 0.03, 0.012), '#c08a58', s * 0.275, 1.23, 0.25);
      part(g, plain(0.38, 1.16, 0.01), s < 0 ? mat('#dff3f5', { roughness: 0.05 }) : ROSE, s * 0.275, 1.23, 0.268);
      part(g, ball(0.025), GOLD, s * 0.04, 1.15, 0.285);
      part(g, box(0.53, 0.28, 0.03, 0.012), '#c08a58', s * 0.275, 0.34, 0.25);
      part(g, ball(0.022), GOLD, s * 0.275, 0.34, 0.28);
    }
  },
  mesinha(g) {
    part(g, box(0.44, 0.4, 0.36, 0.02), WOOD, 0, 0.3);
    for (const x of [-0.17, 0.17]) for (const z of [-0.13, 0.13]) part(g, pole(0.02, 0.014, 0.12, 8), DARK, x, 0.05, z);
    for (const y of [0.22, 0.4]) {
      part(g, box(0.36, 0.14, 0.015, 0.006), '#c08a58', 0, y, 0.185);
      part(g, ball(0.016), GOLD, 0, y, 0.2);
    }
    part(g, pole(0.05, 0.07, 0.14, 18), TEAL, 0.05, 0.57);
    const shade = mat('#ffe3ae', { emissive: '#ff9d2e', emissiveIntensity: 0, side: THREE.DoubleSide });
    part(g, new THREE.CylinderGeometry(0.07, 0.13, 0.16, 24, 1, true), shade, 0.05, 0.72);
    part(g, plain(0.12, 0.03, 0.16), CORAL, -0.12, 0.515, 0.05);
    g.userData.glow = shade;
  },
  pufe(g) {
    part(g, ball(0.38, 0.55), '#e8743b', 0, 0.2);
    part(g, ball(0.3, 0.32), '#f08a4e', 0, 0.31, -0.02);
    for (let i = 0; i < 8; i++) part(g, new THREE.TorusGeometry(0.37, 0.008, 5, 20, Math.PI).scale(1, 0.55, 1).rotateY((i * Math.PI) / 8), '#c95a28', 0, 0.2);
    part(g, ball(0.03, 0.6), CREAM, 0, 0.41);
  },
  sofaCanto(g) {
    const c = '#c8566b';
    // Corpo comprido ao fundo e o braço em L à esquerda
    part(g, box(2.46, 0.26, 0.84, 0.08), c, 0, 0.24, -0.37);
    part(g, box(0.84, 0.26, 1.5, 0.08), c, -0.81, 0.24, 0.02);
    part(g, pillow(2.44, 0.62, 0.3), c, 0, 0.6, -0.64);
    part(g, pillow(0.24, 0.42, 0.8), c, 1.12, 0.46, -0.36);
    part(g, pillow(0.26, 0.6, 1.5), c, -1.12, 0.58, 0.02);
    for (const x of [-0.02, 0.6]) part(g, pillow(0.66, 0.2, 0.62), '#dd7a8b', x, 0.42, -0.26);
    part(g, pillow(0.68, 0.2, 1.24), '#dd7a8b', -0.66, 0.42, 0.06);
    [[0.85, 0.66, -0.42, GOLD, 0.2], [0.42, 0.66, -0.45, CREAM, -0.15], [-0.8, 0.66, -0.36, TEAL, 0.5]].forEach(([x, y, z, k, r]) => part(g, pillow(0.4, 0.38, 0.16), k, x, y, z).rotation.set(-0.25, r, 0));
    part(g, pillow(0.6, 0.06, 0.62), CREAM, -0.66, 0.53, 0.36);
    for (let i = 0; i < 3; i++) part(g, plain(0.5, 0.01, 0.04), i % 2 ? TEAL : CORAL, -0.66, 0.562, 0.2 + i * 0.15);
    for (const [x, z] of [[-1.1, 0.68], [-0.5, 0.68], [1.1, 0], [1.1, -0.7], [-1.1, -0.7]]) part(g, pole(0.03, 0.022, 0.12, 10), DARK, x, 0.06, z);
  },
  televisaoPequena(g) {
    part(g, box(0.5, 0.34, 0.36, 0.02), '#cfa06a', 0, 0.17);
    part(g, plain(0.42, 0.05, 0.37), WOOD, 0, 0.12);
    part(g, box(0.42, 0.34, 0.3, 0.05), CORAL, 0, 0.52);
    const screen = mat('#b9c4c0', { emissive: '#cfe0dc', emissiveIntensity: 0, roughness: 0.25 });
    part(g, box(0.27, 0.22, 0.02, 0.008), INK, -0.05, 0.53, 0.148);
    part(g, ball(0.5).scale(0.24, 0.19, 0.04), screen, -0.05, 0.53, 0.155);
    for (const y of [0.58, 0.5]) knob(g, 0.15, y, 0.16, CREAM, 0.018);
    part(g, new THREE.TorusGeometry(0.1, 0.012, 8, 18, Math.PI), INK, 0, 0.69);
    for (const s of [-1, 1]) part(g, pole(0.004, 0.005, 0.34, 6), STEEL, s * 0.09, 0.84, -0.08).rotation.z = -s * 0.5;
    g.userData.glow = screen;
  },
  televisaoGrande(g) {
    part(g, box(1.4, 0.42, 0.44, 0.03), WOOD, 0, 0.27);
    for (const x of [-0.6, 0.6]) for (const z of [-0.14, 0.14]) part(g, pole(0.024, 0.016, 0.08, 10), DARK, x, 0.03, z);
    for (const x of [-0.45, 0, 0.45]) part(g, box(0.4, 0.3, 0.02, 0.008), x ? '#c08a58' : INK, x, 0.27, 0.222);
    part(g, plain(0.3, 0.05, 0.02), STEEL, 0, 0.32, 0.232);
    part(g, plain(0.3, 0.05, 0.02), '#4a4550', 0, 0.21, 0.232);
    part(g, box(1.24, 0.8, 0.14, 0.04), INK, 0, 0.92, -0.05);
    const screen = mat('#8fd3e8', { emissive: '#6fc4e8', emissiveIntensity: 0.25, roughness: 0.2 });
    part(g, plain(1.1, 0.64, 0.012), screen, 0, 0.94, 0.024);
    // Um pôr do sol no ecrã
    part(g, plain(1.1, 0.22, 0.004), mat('#2f8f95', { emissive: '#2f8f95', emissiveIntensity: 0.4 }), 0, 0.73, 0.033);
    part(g, new THREE.CircleGeometry(0.15, 28, 0, Math.PI), mat('#ffb627', { emissive: '#ffb627', emissiveIntensity: 0.7 }), 0.1, 0.84, 0.0362);
    for (const s of [-1, 1]) {
      part(g, box(0.24, 1.15, 0.3, 0.03), WOOD, s * 0.82, 0.575);
      for (const [y, r] of [[0.32, 0.085], [0.6, 0.085], [0.88, 0.05]]) {
        part(g, pole(r, r, 0.02, 26).rotateX(Math.PI / 2), INK, s * 0.82, y, 0.155);
        part(g, ball(r * 0.4), GOLD, s * 0.82, y, 0.16);
      }
    }
    g.userData.glow = screen;
  },
  caixote(g) {
    for (const z of [-0.23, 0.23]) for (let i = 0; i < 3; i++) part(g, plain(0.68, 0.11, 0.02), i % 2 ? '#d9b07a' : '#c99763', 0, 0.07 + i * 0.135, z);
    for (const x of [-0.33, 0.33]) for (let i = 0; i < 3; i++) part(g, plain(0.02, 0.11, 0.46), i % 2 ? '#c99763' : '#d9b07a', x, 0.07 + i * 0.135);
    for (let i = 0; i < 4; i++) part(g, plain(0.68, 0.02, 0.105), i % 2 ? '#d9b07a' : '#c99763', 0, 0.41, -0.18 + i * 0.12);
    part(g, pillow(0.44, 0.012, 0.36), CREAM, 0, 0.424);
    part(g, pole(0.04, 0.03, 0.07, 16), CORAL, 0.12, 0.46, 0.05);
    part(g, pole(0.09, 0.06, 0.02, 20), WHITE, -0.08, 0.44, 0);
  },
  mesaJantar(g) {
    for (const x of [-0.78, 0.78]) for (const z of [-0.34, 0.34]) part(g, pole(0.045, 0.03, 0.7, 14), DARK, x, 0.35, z);
    part(g, box(1.9, 0.05, 0.95, 0.06), WOOD, 0, 0.725);
    part(g, plain(1.5, 0.008, 0.95), CREAM, 0, 0.754);
    for (const z of [-0.48, 0.48]) part(g, plain(1.5, 0.16, 0.008), CREAM, 0, 0.676, z);
    part(g, plain(1.5, 0.01, 0.26), CORAL, 0, 0.757);
    for (const x of [-0.5, 0, 0.5]) for (const s of [-1, 1]) {
      part(g, pole(0.115, 0.08, 0.014, 24), WHITE, x, 0.768, s * 0.3);
      part(g, pole(0.035, 0.02, 0.1, 14), '#bfe0ea', x + 0.17, 0.81, s * 0.22);
    }
    const flame = mat('#ffe3ae', { emissive: '#ff9d2e', emissiveIntensity: 0 });
    for (const x of [-0.22, 0.22]) {
      part(g, pole(0.02, 0.05, 0.07, 14), GOLD, x, 0.79);
      part(g, pole(0.016, 0.016, 0.2, 12), WHITE, x, 0.92);
      part(g, ball(0.018, 1.8), flame, x, 1.05);
    }
    part(g, pole(0.06, 0.045, 0.12, 18), TEAL, 0, 0.82);
    for (let i = 0; i < 7; i++) part(g, ball(0.05), [CORAL, ROSE, GOLD][i % 3], Math.sin(i * 0.9) * 0.07, 0.93 + (i % 2) * 0.05, Math.cos(i * 0.9) * 0.07);
    g.userData.glow = flame;
  },
};

/** Os móveis de agora entram nas divisões e nas escadas com o tamanho certo. */
export const REFIT = {
  sofa: { room: 'sala', wall: true, w: 1.7, d: 0.85, does: 'descansar' },
  poltrona: { room: 'sala', w: 0.95, d: 0.85 },
  mesa: { room: 'sala', does: 'comer', seats: 3 },
  televisao: { room: 'sala', wall: true, w: 0.88, d: 0.52, does: 'ver', channels: 6 },
  estanteLivros: { wall: true, w: 1.08, d: 0.36 },
  piano: { wall: true, w: 1.5, d: 0.72 },
  secretaria: { room: 'quarto', wall: true, w: 1.17, d: 0.5 },
  arcade: { wall: true, w: 0.72, d: 0.75 },
  cinemaCasa: { room: 'sala', wall: true, w: 2.85, d: 0.45 },
};
