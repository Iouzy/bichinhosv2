// Prepara as gravações de src/audio/sons: node scripts/sons.mjs <pasta dos pacotes npm descompactados> (precisa de ffmpeg)
// Fontes e licenças em docs/SONS.md.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const root = process.argv[2];
const OUT = 'src/audio/sons';
const FX = `${root}/gse/package/public/sounds`;
const ff = (...args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args]);
const encode = (rate) => ['-ac', '1', '-ar', '32000', '-b:a', rate, '-map_metadata', '-1'];

const EFFECTS = {
  gato: 'opengameart/cat-1', cao1: 'opengameart/dog-1', cao2: 'opengameart/dog-3', cao3: 'opengameart/dog-5', ovelha1: 'opengameart/sheep-1', ovelha2: 'opengameart/sheep-2',
  asas: 'opengameart/wing_flap-2', folhas1: 'opengameart/leaves-1', folhas2: 'opengameart/leaves-3', bolhas: 'opengameart/bubbles-1',
  comer1: 'opengameart/eat-1', comer2: 'opengameart/eat-3', comer3: 'opengameart/eat-5', salpico1: 'opengameart/splash-1', salpico2: 'opengameart/splash-2', nadar: 'opengameart/swim-1',
  regar: 'opengameart/pour-1', cavar: 'opengameart/dig-1', martelo1: 'opengameart/hammer-1', martelo2: 'opengameart/hammer-2', palmas: 'opengameart/clap-1',
  porta: 'rpg-audio/doorOpen_1', fecho: 'rpg-audio/doorClose_1', moedas1: 'rpg-audio/handleCoins', moedas2: 'rpg-audio/handleCoins2', pano1: 'rpg-audio/cloth1', pano2: 'rpg-audio/cloth3', folha1: 'rpg-audio/bookFlip1', folha2: 'rpg-audio/bookFlip2',
  bombo: 'impact-sounds/impactSoft_heavy_000',
  ...Object.fromEntries(['grass', 'wood', 'snow', 'carpet'].flatMap((s, k) => [0, 1, 2].map((i) => [`passo-${['relva', 'madeira', 'neve', 'areia'][k]}${i + 1}`, `impact-sounds/footstep_${s}_00${i}`]))),
};
for (const [name, from] of Object.entries(EFFECTS)) ff('-i', `${FX}/${from}.mp3`, '-t', '2.4', ...encode('48k'), `${OUT}/${name}.mp3`);

/**
 * Ambientes em ciclo: o fim funde-se com o princípio e o ficheiro leva mais um
 * bocadinho do ciclo, para o motor o poder repetir sem se ouvir a emenda.
 */
const LOOPS = { 'ciclo-floresta': ['forest-2'], 'ciclo-grilos': ['crickets-2'], 'ciclo-chuva': ['rain-2'], 'ciclo-vento': ['wind-4'], 'ciclo-mar': ['ocean_wave-1', 'ocean_wave-4', 'ocean_wave-1', 'ocean_wave-4'], 'ciclo-fogo': ['campfire-1'], 'ciclo-rio': ['water_flow-2'] };
const PERIOD = { 'ciclo-mar': 8, 'ciclo-rio': 6, 'ciclo-chuva': 8 };
const RATE = 32000;
const pcm = (path) => {
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', path, '-ac', '1', '-ar', String(RATE), '-f', 'f32le', '-'], { maxBuffer: 1 << 27 });
  return new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
};
/** Junta `b` ao fim de `a`, a fundir `d` amostras com potência constante. */
function join(a, b, d) {
  const out = new Float32Array(a.length + b.length - d);
  out.set(a);
  out.set(b.subarray(d), a.length);
  for (let i = 0; i < d; i++) {
    const t = ((i / d) * Math.PI) / 2;
    out[a.length - d + i] = a[a.length - d + i] * Math.cos(t) + b[i] * Math.sin(t);
  }
  return out;
}
for (const [name, parts] of Object.entries(LOOPS)) {
  const long = parts.map((p) => pcm(`${FX}/opengameart/${p}.mp3`)).reduce((a, b) => join(a, b, RATE * 0.8));
  const n = (PERIOD[name] ?? 11) * RATE;
  const skip = Math.min(RATE * 0.2, long.length - n - RATE);
  if (skip < 0) throw new Error(`${name}: gravação curta`);
  const cycle = join(long.subarray(skip + RATE, skip + RATE + n), long.subarray(skip, skip + RATE), RATE);
  const out = new Float32Array(n + RATE * 0.4);
  out.set(cycle);
  out.set(cycle.subarray(0, RATE * 0.4), n);
  const level = 0.08 / Math.sqrt(out.reduce((sum, v) => sum + v * v, 0) / out.length);
  const peak = out.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  const gain = Math.min(level, 0.9 / peak);
  for (let i = 0; i < out.length; i++) out[i] *= gain;
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', '-', ...encode('48k'), `${OUT}/${name}.mp3`], { input: Buffer.from(out.buffer) });
}

/** Notas de instrumentos verdadeiros; as que faltam tocam-se a partir da mais próxima. */
const NOTES = {
  piano: ['C2', 'Fs2', 'C3', 'Fs3', 'C4', 'Fs4', 'C5', 'Fs5', 'C6', 'Fs6'], 'guitar-nylon': ['A2', 'D3', 'G3', 'B3', 'E4', 'A4', 'D5'], cello: ['C3', 'Fs3', 'C4', 'Fs4', 'C5'], harp: ['A4', 'E5', 'B5', 'F6'], contrabass: ['E2', 'A2', 'D2', 'Cs3'],
};
const SHORT = { piano: 'piano', 'guitar-nylon': 'guitarra', cello: 'violoncelo', harp: 'harpa', contrabass: 'contrabaixo' };
for (const [kit, notes] of Object.entries(NOTES)) {
  for (const note of notes) {
    const from = `${root}/ti-${kit}/package/${note}.mp3`;
    if (!existsSync(from)) throw new Error(from);
    ff('-i', from, '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,atrim=0:3.6,afade=t=out:st=2.6:d=1', ...encode('48k'), `${OUT}/nota-${SHORT[kit]}-${note}.mp3`);
  }
}
