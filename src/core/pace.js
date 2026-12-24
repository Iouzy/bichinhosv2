const SLOW = 1 / 42; // abaixo disto nota-se aos solavancos
const LOOK = 1.5; // segundos a observar antes de decidir
const FLOOR = 0.6;
const STEP = 0.82;

/**
 * Ajusta a resolução ao aparelho: `frame(dt)` devolve a nova escala quando muda, ou null.
 * Se baixar não adianta (ecrã a 30 Hz, poupança de bateria), repõe e deixa de tentar.
 */
export function createPace() {
  let scale = 1;
  let time = 0;
  let frames = 0;
  let before = null; // ritmo anterior à última descida
  let settled = false;

  return {
    get scale() { return scale; },
    frame(dt) {
      if (settled || dt <= 0 || dt > 0.25) return null; // parado, ou de volta de outro separador
      time += dt;
      frames++;
      if (time < LOOK || frames < 12) return null;
      const mean = time / frames;
      time = 0;
      frames = 0;
      if (before && mean > before * 0.93) {
        settled = true;
        scale = Math.min(1, scale / STEP);
        return scale;
      }
      if (mean <= SLOW) {
        before = null;
        return null;
      }
      if (scale * STEP < FLOOR) {
        settled = true;
        return null;
      }
      before = mean;
      scale *= STEP;
      return scale;
    },
  };
}
