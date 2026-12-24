/**
 * Discos da ilha, todos originais. Cada um é uma volta de acordes com uma
 * melodia escrita em colcheias: um número é um grau (meios-tons acima do lá),
 * `null` é silêncio e `'-'` deixa a nota anterior a soar.
 */
const _ = null;
export const TRACKS = {
  ilha: { name: 'A ilha a cantarolar', icon: '🌿', text: 'Notas soltas, sempre diferentes' },
  verao: {
    name: 'Verão em câmara lenta', icon: '🌹', text: 'Cordas longas e muita saudade', beat: 0.46, voice: 'triangle', drums: 'suave',
    chords: [[-12, 3, 7, 12], [-16, 3, 8, 12], [-9, 3, 7, 10], [-14, 2, 5, 10], [-7, 0, 5, 8], [-12, 3, 7, 12], [-5, 2, 7, 11], [-5, 2, 5, 11]],
    melody: [[12, '-', '-', 15, 14, '-', 12, _], [8, '-', '-', '-', 7, 8, 12, '-'], [10, '-', 7, '-', '-', '-', _, 7], [5, '-', 7, 5, 2, '-', '-', _], [8, '-', '-', 12, 10, '-', 8, _], [7, '-', '-', '-', 3, 5, 7, '-'], [11, '-', '-', 14, 12, '-', 11, '-'], [7, '-', '-', '-', '-', _, _, _]],
  },
  neon: {
    name: 'Néon na chuva', icon: '🌃', text: 'Sintetizadores e luzes cor-de-rosa', beat: 0.27, voice: 'sawtooth', drums: 'maquina', arpeggio: true,
    chords: [[-9, 3, 7, 10], [-9, 3, 7, 10], [-14, 2, 5, 10], [-14, 2, 5, 10], [-12, 0, 3, 7], [-12, 0, 3, 7], [-16, 0, 3, 8], [-14, 2, 5, 10]],
    melody: [[_, _, 15, '-', 14, '-', 10, '-'], ['-', '-', _, 7, 10, '-', _, _], [_, _, 14, '-', 12, '-', 10, '-'], ['-', _, 5, '-', 10, '-', '-', _], [_, _, 12, '-', 10, '-', 7, '-'], ['-', '-', _, 3, 7, '-', _, _], [8, '-', '-', 12, '-', '-', 15, '-'], [14, '-', '-', '-', _, _, _, _]],
  },
  cassete: {
    name: 'Cassete esquecida', icon: '📼', text: 'Guitarra preguiçosa de quarto', beat: 0.34, voice: 'triangle', drums: 'suave', arpeggio: true,
    chords: [[-10, 2, 6, 9], [-15, 1, 6, 9], [-5, 2, 7, 11], [-5, 2, 7, 10]],
    melody: [[14, '-', 13, '-', 9, '-', _, _], [_, 6, 9, '-', 13, '-', 9, '-'], [11, '-', '-', 14, '-', '-', 11, _], [10, '-', '-', 7, '-', '-', _, _]],
  },
  valsa: {
    name: 'Valsa do cinema mudo', icon: '🎞️', text: 'Um piano velho numa sala vazia', beat: 0.3, voice: 'sine', steps: 6, waltz: true,
    chords: [[-12, 3, 7, 12], [-5, 2, 5, 11], [-5, 2, 5, 11], [-12, 0, 3, 7], [-4, 3, 8, 12], [-7, 0, 5, 8], [-5, 2, 7, 11], [-12, 0, 3, 7]],
    melody: [[19, '-', 15, '-', 12, '-'], [14, '-', '-', '-', 11, '-'], [17, '-', 14, '-', 11, '-'], [15, '-', '-', '-', '-', '-'], [20, '-', 15, '-', 12, '-'], [17, '-', 12, '-', 8, '-'], [14, '-', 11, '-', 7, '-'], [12, '-', '-', '-', _, _]],
  },
};

/**
 * O que toca na colcheia `step`: `[{ n, length, gain, type, slow }]`, com `length`
 * em segundos, e os toques de bateria em `hits`.
 */
export function playStep(track, step) {
  const { beat, chords, melody, voice, steps = 8 } = track;
  const bar = Math.floor(step / steps) % chords.length;
  const at = step % steps;
  const [bass, ...chord] = chords[bar];
  const notes = [];
  const add = (n, length, gain, type, slow = false) => notes.push({ n, length, gain, type, slow });
  if (track.waltz) {
    if (at === 0) add(bass, beat * 3, 0.07, 'triangle');
    if (at === 2 || at === 4) for (const n of chord) add(n, beat * 1.6, 0.022, 'triangle');
  } else {
    if (at === 0) for (const n of chord) add(n, beat * steps * 1.05, 0.026, 'triangle', true);
    if (at === 0 || at === steps / 2) add(bass, beat * 3.4, 0.09, 'sine');
    if (track.arpeggio) add(chord[[0, 1, 2, 1][at % 4]] + 12, beat * 1.7, 0.02, 'triangle');
  }
  // A melodia só entra na segunda volta, e descansa em cada quarta.
  const round = Math.floor(step / (steps * chords.length)) % 4;
  const note = melody[bar][at];
  if (round > 0 && typeof note === 'number') {
    let held = 1;
    while (melody[bar][at + held] === '-') held++;
    add(note, beat * (held + 0.6), voice === 'sawtooth' ? 0.022 : 0.055, voice);
  }
  const hits = [];
  if (track.drums === 'maquina') {
    if (at % 4 === 0) hits.push('bombo');
    if (at === 2 || at === 6) hits.push('tarola');
    if (at % 2) hits.push('prato');
  } else if (track.drums === 'suave' && round > 0) {
    if (at === 0 || at === 5) hits.push('bombo');
    if (at === 4) hits.push('escova');
  }
  return { notes, hits };
}
