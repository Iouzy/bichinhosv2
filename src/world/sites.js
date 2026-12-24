import { PLACES } from './layout.js';

export const HALF_DOOR = 0.75; // meia largura do vão

const cave = PLACES.gruta;
const DEEP = 5.3; // da entrada ao meio da gruta, para dentro do monte

/** Onde assenta cada casa da ilha comum, pelo centro, e para onde fica virada a porta. */
const SITES = {
  vizinho1: PLACES.vizinho1,
  vizinho2: PLACES.vizinho2,
  farol: PLACES.farol,
  toco: PLACES.toco,
  moinho: PLACES.moinho,
  cafe: PLACES.cafe,
  loja: PLACES.loja,
  gruta: { x: cave.x - Math.sin(cave.yaw) * DEEP, z: cave.z - Math.cos(cave.yaw) * DEEP, yaw: cave.yaw },
};

export const siteOf = (id) => SITES[id];
