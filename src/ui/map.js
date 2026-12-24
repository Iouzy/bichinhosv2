const ICONS = { viagem: '⛵', coreto: '🎼', aldeia: '🐾', balao: '🎈', pista: '🪩', roseiral: '🌹', lanternas: '🏮', cafe: '🥤', fogueira: '🔥', gruta: '💎', cinema: '🎬', loja: '👗', termas: '♨️', barco: '⚓', baloico: '🌳', aboboras: '🎃', cascata: '💦', moinho: '🌾', cerejeiras: '🌸', outono: '🍂', casa: '🏠', lago: '💧', bosque: '🌲', praia: '🏖️', praca: '⛲', horta: '🥕', cais: '🎣', banca: '🧺', vizinho1: '🥖', vizinho2: '🔧', vizinho3: '🗼' };
export const FACES = { gatinho: '🐱', coelho: '🐰', pato: '🦆', ourico: '🦔', cachorro: '🐶', ovelha: '🐑', lontra: '🦦', coruja: '🦉', raposa: '🦊', tartaruga: '🐢' };
const CELLS = 120;

/** Desenha a ilha vista de cima, a partir do relevo verdadeiro do mundo. */
export function drawMap(canvas, game, { wild = false } = {}) {
  const { world, player, animals } = game;
  const me = world.rooms[game.rooms.id]?.outside ?? player.position;
  const c = canvas.getContext('2d');
  const island = world.islandAt(me.x);
  const here = Object.values(world.places).filter((p) => world.islandAt(p.x) === island && p.id !== 'caixa');
  const reach = island.id === 'minha' ? island.size / 2 : Math.max(...here.map((p) => Math.hypot(p.x, p.z) + p.r)) * 1.3;
  const size = canvas.width;
  const cell = size / CELLS;
  const atX = (v) => ((v - island.x + reach) / (2 * reach)) * size;
  const atZ = (v) => ((v - island.z + reach) / (2 * reach)) * size;
  for (let j = 0; j < CELLS; j++) {
    for (let i = 0; i < CELLS; i++) {
      const x = ((i + 0.5) / CELLS) * 2 * reach - reach + island.x;
      const z = ((j + 0.5) / CELLS) * 2 * reach - reach + island.z;
      const h = world.heightAt(x, z) - world.waterLevel;
      if (world.isWater(x, z)) c.fillStyle = h > -1.2 ? '#49b9bf' : '#2592a3';
      else if (h < 0.7) c.fillStyle = '#f3d999';
      else c.fillStyle = `hsl(${98 - h * 2} 45% ${Math.min(74, 50 + h * 2.2)}%)`;
      c.fillRect(i * cell, j * cell, cell + 1, cell + 1);
    }
  }
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '30px sans-serif';
  for (const p of [...here, { ...island.dock, id: 'viagem' }]) if (ICONS[p.id]) c.fillText(ICONS[p.id], atX(p.x), atZ(p.z));
  c.font = '22px sans-serif';
  for (const a of animals.list) if (a.adopted && !world.roomAt(a.position.x) && world.islandAt(a.position.x) === island) c.fillText('🐾', atX(a.position.x), atZ(a.position.z));
  if (wild) {
    c.font = '34px sans-serif';
    for (const a of animals.list) if (!a.adopted && world.islandAt(a.position.x) === island) c.fillText(FACES[a.species] ?? '🐾', atX(a.position.x), atZ(a.position.z));
  }
  const goal = game.goal;
  if (goal) {
    c.font = '34px sans-serif';
    c.fillText('⭐', atX(goal.x) + 20, atZ(goal.z) - 20);
  }
  c.beginPath();
  c.arc(atX(me.x), atZ(me.z), 10, 0, Math.PI * 2);
  c.fillStyle = '#e63946';
  c.fill();
  c.lineWidth = 4;
  c.strokeStyle = '#fff';
  c.stroke();
}
