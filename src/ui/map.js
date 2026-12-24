const ICONS = { aldeia: '🏡', balao: '🎈', pista: '🪩', roseiral: '🌹', lanternas: '🏮', cafe: '🥤', fogueira: '🔥', gruta: '💎', cinema: '🎬', loja: '👗', termas: '♨️', barco: '⛵', baloico: '🌳', aboboras: '🎃', cascata: '💦', moinho: '🌾', cerejeiras: '🌸', outono: '🍂', casa: '🏠', lago: '💧', bosque: '🌲', praia: '🏖️', praca: '⛲', horta: '🥕', cais: '🎣', banca: '🧺', vizinho1: '🥖', vizinho2: '🔧', vizinho3: '🗼' };
export const FACES = { gatinho: '🐱', coelho: '🐰', pato: '🦆', ourico: '🦔', cachorro: '🐶', ovelha: '🐑', lontra: '🦦', coruja: '🦉', raposa: '🦊', tartaruga: '🐢' };
const CELLS = 120;

/** Desenha a ilha vista de cima, a partir do relevo verdadeiro do mundo. */
export function drawMap(canvas, game, { wild = false } = {}) {
  const { world, player, animals, quests } = game;
  const me = world.rooms[game.rooms.id]?.outside ?? player.position;
  const c = canvas.getContext('2d');
  const reach = Math.max(...Object.values(world.places).map((p) => Math.hypot(p.x, p.z) + p.r)) * 1.3;
  const size = canvas.width;
  const cell = size / CELLS;
  const at = (v) => ((v + reach) / (2 * reach)) * size;
  for (let j = 0; j < CELLS; j++) {
    for (let i = 0; i < CELLS; i++) {
      const x = ((i + 0.5) / CELLS) * 2 * reach - reach;
      const z = ((j + 0.5) / CELLS) * 2 * reach - reach;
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
  for (const p of Object.values(world.places)) if (ICONS[p.id]) c.fillText(ICONS[p.id], at(p.x), at(p.z));
  c.font = '22px sans-serif';
  for (const a of animals.list) if (a.adopted && !world.roomAt(a.position.x)) c.fillText('🐾', at(a.position.x), at(a.position.z));
  if (wild) {
    c.font = '34px sans-serif';
    for (const a of animals.list) if (!a.adopted) c.fillText(FACES[a.species] ?? '🐾', at(a.position.x), at(a.position.z));
  }
  const goal = game.guide ?? quests.now()?.target;
  if (goal) {
    c.font = '34px sans-serif';
    c.fillText('⭐', at(goal.x) + 20, at(goal.z) - 20);
  }
  c.beginPath();
  c.arc(at(me.x), at(me.z), 10, 0, Math.PI * 2);
  c.fillStyle = '#e63946';
  c.fill();
  c.lineWidth = 4;
  c.strokeStyle = '#fff';
  c.stroke();
}
