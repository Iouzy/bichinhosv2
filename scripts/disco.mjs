// Grava um disco da ilha num ficheiro: node scripts/disco.mjs <id> <segundos> <saida.m4a> (precisa de ffmpeg)
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { TRACKS, playStep } from '../src/audio/music.js';

const RATE = 32000;
const DIR = 'src/audio/sons';
const [id, seconds, out] = process.argv.slice(2);
const track = TRACKS[id];
const STEPS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const cache = {};
const load = (name) => (cache[name] ??= (() => {
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', `${DIR}/${name}.mp3`, '-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-'], { maxBuffer: 1 << 26 });
  return new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
})());
const kits = {};
for (const file of readdirSync(DIR)) {
  const [, kit, letter, sharp, octave] = /^nota-(\w+)-([A-G])(s?)(\d)\.mp3$/.exec(file) ?? [];
  if (kit) (kits[kit] ??= []).push({ n: STEPS[letter] + (sharp ? 1 : 0) + octave * 12 - 45, name: file.slice(0, -4) });
}
const HITS = { bombo: ['bombo', 0.3, 1], tarola: ['palmas', 0.12, 1.1], prato: ['pano2', 0.05, 1.8], escova: ['pano1', 0.12, 1.3] };

const total = Number(seconds);
const mix = new Float32Array((total + 4) * RATE);
function put(name, at, gain, rate, length = Infinity) {
  const from = load(name);
  const start = Math.round(at * RATE);
  for (let i = 0; i * rate < from.length - 1 && start + i < mix.length; i++) {
    const t = i / RATE;
    if (t > length + 0.35) break;
    const fade = t > length ? 1 - (t - length) / 0.35 : 1;
    const p = i * rate;
    const k = Math.floor(p);
    mix[start + i] += (from[k] + (from[k + 1] - from[k]) * (p - k)) * gain * fade;
  }
}
for (let step = 0; step * track.beat < total; step++) {
  // A primeira volta é só acompanhamento: o disco gravado começa logo na melodia
  const { notes, hits } = playStep(track, step + (track.steps ?? 8) * track.chords.length);
  const at = step * track.beat;
  for (const { n, kit, length, gain, wet } of notes) {
    const near = kits[kit].reduce((a, b) => (Math.abs(b.n - n) < Math.abs(a.n - n) ? b : a));
    const rate = 2 ** ((n - near.n) / 12);
    put(near.name, at, gain, rate, length);
    if (wet) for (let i = 1; i < 4; i++) put(near.name, at + 0.38 * i, gain * 0.35 * 0.3 ** (i - 1), rate, length);
  }
  for (const h of hits) put(HITS[h][0], at, HITS[h][1], HITS[h][2]);
}
const peak = mix.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
console.log(id, 'pico no jogo', (peak * 0.8).toFixed(2));
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', '-', '-af', `loudnorm=I=-16:TP=-1.5,afade=t=out:st=${total}:d=4`, '-ar', '44100', '-b:a', '128k', out], { input: Buffer.from(mix.buffer), maxBuffer: 1 << 26 });
