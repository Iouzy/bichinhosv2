// O mapa da ilha, em metros. X cresce para este, Z cresce para sul, Y é a altura.

export const WORLD_SIZE = 256;
export const SEA_LEVEL = 0;
export const FRESH_LEVEL = 1;

export const PLACES = {
  casa: { x: -4, z: 0, r: 13 },
  praca: { x: 0, z: 19, r: 7 },
  horta: { x: 9, z: -10, r: 5 },
  vizinho1: { x: -15, z: 23, r: 5 },
  vizinho2: { x: 43, z: 15, r: 5 },
  toco: { x: -42, z: 13, r: 5 },
  montanha: { x: 50, z: -50, r: 38 },
  cascata: { x: 37, z: -32, r: 5 },
  moinho: { x: -10, z: -60, r: 22 },
  farol: { x: 68, z: 42, r: 17 },
  lagoa: { x: -30, z: 44, r: 16 },
  praia: { x: 10, z: 78, r: 18 },
  baloico: { x: 67, z: 9, r: 5 },
  aboboras: { x: -75, z: 11, r: 5 },
  guardasol: { x: 27, z: 71, r: 4 },
  barco: { x: 46, z: 61, r: 4 },
  termas: { x: 76, z: -30, r: 5 },
  pedras: { x: -83, z: -8, r: 5.5 },
  arvore: { x: -66, z: -44, r: 5 },
  clareira: { x: -54, z: -30, r: 7 },
  cafe: { x: -4, z: 63, r: 5, yaw: 0 },
  fogueira: { x: 20, z: 74, r: 5 },
  gruta: { x: 37.1, z: -36.1, r: 3, yaw: -0.62 },
  cinema: { x: 35, z: 45, r: 9.5 },
  loja: { x: 21, z: 36, r: 5, yaw: 0.5 },
  roseiral: { x: -2, z: -28, r: 8 },
  lanternas: { x: -21, z: 67, r: 4.5 },
  aldeia: { x: -36, z: 2, r: 9.5 },
  balao: { x: -24, z: -43, r: 5.5 },
  pista: { x: 18.5, z: 54.5, r: 4.6, yaw: 0.5 },
};

/** A ilha pessoal: longe da comum, para nunca se verem as duas. `build` é meio lado do quadrado plano onde se constrói. */
export const HOME = { x: 600, z: 0, size: 128, level: 2.6, build: 24 };

export const BIOMES = {
  pinhal: { x: -54, z: -32, r: 38 },
  cerejeiras: { x: 58, z: 4, r: 28 },
  outono: { x: -66, z: 20, r: 28 },
  alfazema: { x: -10, z: -60, r: 28 },
};

export const RIVER = [
  [37, -32],
  [29, -18],
  [24, -3],
  [20, 13],
  [7, 29],
  [-12, 39],
  [-30, 44],
];

export const PATHS = [
  // Casa, ponte, cerejeiras e farol.
  [[-4, 8], [8, 6], [24, 2], [40, 4], [54, 12], [62, 26], [67, 37]],
  // Casa, ponte e praia.
  [[-4, 8], [0, 18], [4, 32], [7, 50], [10, 72], [10, 82]],
  // Casa e pinhal.
  [[-4, 8], [-18, 2], [-32, -12], [-44, -24], [-54, -30]],
  // Casa e moinho.
  [[-18, 2], [-20, -16], [-16, -34], [-10, -52]],
  // Casa, lagoa e bosque de outono.
  [[-18, 2], [-28, 14], [-32, 25], [-46, 26], [-64, 22]],
  // Da ponte da praia à loja da mala e ao cinema ao ar livre.
  [[4.7, 36.5], [13, 39.5], [22.5, 41.5], [28.5, 50.5], [35, 51.5]],
  // Da praia ao cinema, pela pista de dança.
  [[8, 57], [14, 57.5], [22, 53.5], [29, 50]],
  // Desvio para o café da praia.
  [[8, 58], [3, 66], [-4, 68.6]],
  // Do café ao miradouro das lanternas.
  [[-4, 68.6], [-12, 67.6], [-19, 65]],
  // Desvio para a aldeia dos bichos.
  [[-22, 6.5], [-28, 4.5], [-33, 3]],
  // Desvio para o balão.
  [[-15.5, -36], [-20, -40.5]],
  // Desvio para o jardim de rosas.
  [[-19, -21], [-13, -25], [-6, -28]],
  // Desvio para a cascata.
  [[40, 4], [44, -8], [42, -20], [40, -26]],
];

/** Onde não nasce erva, para não furar o soalho nem as paredes: [x, z, meia largura, meia profundidade]. */
export const BARE = [
  [PLACES.casa.x, PLACES.casa.z + 1.1, 3.9, 4.6],
  ...['vizinho1', 'vizinho2', 'toco', 'farol', 'moinho'].map((id) => [PLACES[id].x, PLACES[id].z, 2, 2]),
  [PLACES.baloico.x + 1, PLACES.baloico.z + 3.2, 0.6, 0.5],
  [PLACES.guardasol.x + 0.8, PLACES.guardasol.z, 0.4, 0.8],
  [PLACES.guardasol.x - 2.4, PLACES.guardasol.z - 1, 0.2, 0.2],
  [PLACES.termas.x, PLACES.termas.z, 1.6, 1.6],
  [PLACES.cinema.x, PLACES.cinema.z + 1, 2.2, 1.2],
  [PLACES.cinema.x - 4, PLACES.cinema.z + 2.6, 0.9, 2.1],
  [PLACES.cinema.x + 4, PLACES.cinema.z + 2.6, 0.9, 2.1],
  [PLACES.loja.x, PLACES.loja.z, 2.3, 2.1],
  [PLACES.cafe.x, PLACES.cafe.z + 0.4, 3.1, 1.9],
  [PLACES.roseiral.x, PLACES.roseiral.z, 2, 2],
  [PLACES.pista.x, PLACES.pista.z, 3.3, 3.3],
];

/** Sítios onde o chão é alisado para lá caber alguma coisa: [sítio, altura]. */
export const FLAT = [
  [PLACES.casa, 2.6],
  [PLACES.praca, 2.5],
  [PLACES.horta, 2.6],
  [PLACES.vizinho1, 2.5],
  [PLACES.vizinho2, 2.7],
  [PLACES.toco, 2.7],
  [PLACES.clareira, 2.8],
  [PLACES.termas, 3.4],
  [PLACES.pedras, 3.6],
  [PLACES.arvore, 2.6],
  [PLACES.cinema, 2.7],
  [PLACES.loja, 2.4],
  [PLACES.cafe, 2.1],
  [PLACES.roseiral, 2.8],
  [PLACES.lanternas, 1.5],
  [PLACES.pista, 2.3],
  [PLACES.balao, 3.6],
  [PLACES.aldeia, 3.2],
];
