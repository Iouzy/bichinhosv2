const MAX_WADE = 0.55;
const MAX_SLOPE = 1.25;

/** Altura onde se anda, e como não atravessar paredes nem entrar no mar. */
export function createPhysics(terrain, colliders, decks, interiors) {
  const { groundHeightAt, slopeAt, waterLevelAt } = terrain;

  const toCentre = (pos) => {
    const { cx, cz } = terrain.reliefAt(pos.x);
    const d = Math.hypot(cx - pos.x, cz - pos.z) || 1;
    return [(cx - pos.x) / d, (cz - pos.z) / d];
  };

  // Grelha para só testar os obstáculos que estão perto.
  const CELL = 8;
  const cells = new Map();
  const key = (cx, cz) => cx * 1000 + cz;
  for (const c of colliders) {
    const reach = (c.r ?? Math.hypot(c.hw, c.hd)) + 1.5;
    for (let cx = Math.floor((c.x - reach) / CELL); cx <= Math.floor((c.x + reach) / CELL); cx++) {
      for (let cz = Math.floor((c.z - reach) / CELL); cz <= Math.floor((c.z + reach) / CELL); cz++) {
        if (!cells.has(key(cx, cz))) cells.set(key(cx, cz), []);
        cells.get(key(cx, cz)).push(c);
      }
    }
  }

  function deckAt(x, z) {
    for (const deck of decks) {
      const dx = x - deck.x;
      const dz = z - deck.z;
      const sin = Math.sin(deck.yaw);
      const cos = Math.cos(deck.yaw);
      const side = dx * cos - dz * sin;
      const along = dx * sin + dz * cos;
      if (Math.abs(side) <= deck.hw && Math.abs(along) <= deck.hl) return deck.height((along + deck.hl) / (2 * deck.hl));
    }
    return null;
  }

  function heightAt(x, z) {
    const floor = interiors.floorAt(x, z);
    if (floor !== null) return floor;
    const deck = deckAt(x, z);
    return deck === null ? groundHeightAt(x, z) : Math.max(deck, groundHeightAt(x, z));
  }

  const isWater = (x, z) => interiors.floorAt(x, z) === null && deckAt(x, z) === null && waterLevelAt(x, z) !== null;

  function pushOut(pos, radius, c) {
    if (c.off) return;
    if (c.r !== undefined) {
      const dx = pos.x - c.x;
      const dz = pos.z - c.z;
      const reach = c.r + radius;
      const d = Math.hypot(dx, dz);
      if (d >= reach) return;
      pos.x = c.x + (d ? dx / d : 1) * reach;
      pos.z = c.z + (d ? dz / d : 0) * reach;
      return;
    }
    const sin = Math.sin(c.yaw);
    const cos = Math.cos(c.yaw);
    let side = (pos.x - c.x) * cos - (pos.z - c.z) * sin;
    let along = (pos.x - c.x) * sin + (pos.z - c.z) * cos;
    const overSide = c.hw + radius - Math.abs(side);
    const overAlong = c.hd + radius - Math.abs(along);
    if (overSide <= 0 || overAlong <= 0) return;
    if (overSide < overAlong) side += Math.sign(side || 1) * overSide;
    else along += Math.sign(along || 1) * overAlong;
    pos.x = c.x + side * cos + along * sin;
    pos.z = c.z - side * sin + along * cos;
  }

  /** Empurra `pos` para fora de obstáculos, de água funda e de encostas a pique. */
  function resolve(pos, radius = 0.3) {
    const nearby = cells.get(key(Math.floor(pos.x / CELL), Math.floor(pos.z / CELL))) ?? [];
    for (let pass = 0; pass < 2; pass++) for (const c of nearby) pushOut(pos, radius, c);

    for (let i = 0; i < 12 && deckAt(pos.x, pos.z) === null && interiors.floorAt(pos.x, pos.z) === null; i++) {
      const level = waterLevelAt(pos.x, pos.z);
      const deep = level !== null && level - groundHeightAt(pos.x, pos.z) > MAX_WADE;
      const steep = !deep && slopeAt(pos.x, pos.z) > MAX_SLOPE;
      if (!deep && !steep) break;
      const gx = groundHeightAt(pos.x + 0.6, pos.z) - groundHeightAt(pos.x - 0.6, pos.z);
      const gz = groundHeightAt(pos.x, pos.z + 0.6) - groundHeightAt(pos.x, pos.z - 0.6);
      let d = Math.hypot(gx, gz);
      // No fundo plano do mar não há encosta que ajude: volta-se para o centro da ilha.
      const [ux, uz] = d > 0.02 ? [gx / d, gz / d] : toCentre(pos);
      const step = deep ? 0.12 : -0.12;
      pos.x += ux * step;
      pos.z += uz * step;
    }
    return pos;
  }

  return { heightAt, isWater, resolve };
}
