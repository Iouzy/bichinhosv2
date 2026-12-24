import { smoothstep } from './noise.js';

export const SEASONS = [
  { id: 'primavera', name: 'Primavera' },
  { id: 'verao', name: 'Verão' },
  { id: 'outono', name: 'Outono' },
  { id: 'inverno', name: 'Inverno' },
];
export const SEASON_DAYS = 4;

/** Estação a uma dada hora, e quanto já se nota de cada uma. O jogo começa na primavera, no dia 1. */
export function seasonAt(day, hour) {
  const time = Math.max(0, day - 1 + hour / 24);
  const index = Math.floor(time / SEASON_DAYS);
  // Cada estação instala-se aos poucos durante o primeiro dia e meio.
  const arrived = index === 0 ? 1 : smoothstep(0, 1.5, time - index * SEASON_DAYS);
  const share = (id) => {
    const now = SEASONS[index % 4].id === id ? arrived : 0;
    const before = SEASONS[(index + 3) % 4].id === id && index > 0 ? 1 - arrived : 0;
    return now + before;
  };
  return { ...SEASONS[index % 4], day: Math.floor(time % SEASON_DAYS) + 1, summer: share('verao'), autumn: share('outono'), winter: share('inverno') };
}
