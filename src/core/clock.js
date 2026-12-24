/** Um dia na ilha dura 16 minutos reais. */
export const DAY_SECONDS = 16 * 60;

export function createClock(state) {
  return {
    get hour() {
      return state.hour;
    },
    get day() {
      return state.day;
    },
    advance(dt) {
      this.skip((dt / DAY_SECONDS) * 24);
    },
    /** Avança `hours` horas de jogo. */
    skip(hours) {
      const total = state.hour + hours;
      state.day += Math.floor(total / 24);
      state.hour = total % 24;
    },
    label() {
      const h = Math.floor(state.hour);
      const m = Math.floor((state.hour % 1) * 6) * 10;
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    },
  };
}
