const urls = import.meta.glob('./sons/*.mp3', { eager: true, query: '?url', import: 'default' });
const FILES = Object.fromEntries(Object.entries(urls).map(([path, url]) => [path.slice(7, -4), url]));
const STEPS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** `Cs3` em meios-tons acima do lá de 220 Hz, como nos discos. */
export function semitones(note) {
  const [, letter, sharp, octave] = /^([A-G])(s?)(\d)$/.exec(note);
  return STEPS[letter] + (sharp ? 1 : 0) + octave * 12 - 45;
}

/** Notas gravadas por instrumento: `{ piano: [{ n, name }] }`. */
const KITS = {};
for (const name of Object.keys(FILES)) {
  const [, kit, note] = /^nota-(\w+)-(\w+)$/.exec(name) ?? [];
  if (kit) (KITS[kit] ??= []).push({ n: semitones(note), name });
}

/** Na página de um só ficheiro os sons vêm lá dentro, e aí não se pode usar `fetch`. */
async function bytes(url) {
  if (!url.startsWith('data:')) {
    const reply = await fetch(url);
    if (!reply.ok) throw new Error(`${url}: ${reply.status}`);
    return reply.arrayBuffer();
  }
  return Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (c) => c.charCodeAt(0)).buffer;
}

/** Toca as gravações de `sons/`. O que ainda não chegou fica calado. */
export function createSampler(ctx, out) {
  const buffers = {};
  for (const [name, url] of Object.entries(FILES)) {
    bytes(url)
      .then((data) => ctx.decodeAudioData(data))
      .then((buffer) => (buffers[name] = buffer))
      .catch((error) => console.warn(`Som ${name} por tocar`, error));
  }

  function play(name, { at = 0, gain = 0.5, rate = 1, to = out, length } = {}) {
    if (!buffers[name]) return;
    const source = ctx.createBufferSource();
    const env = ctx.createGain();
    const t = ctx.currentTime + at;
    source.buffer = buffers[name];
    source.playbackRate.value = rate;
    env.gain.setValueAtTime(gain, t);
    if (length) {
      env.gain.setValueAtTime(gain, t + length);
      env.gain.exponentialRampToValueAtTime(0.001, t + length + 0.35);
    }
    source.connect(env).connect(to);
    source.start(t);
    if (length) source.stop(t + length + 0.4);
  }

  return {
    buffers,
    play,
    /** Uma nota de um instrumento, a partir da gravação mais próxima. */
    note(kit, n, options) {
      const near = KITS[kit].reduce((a, b) => (Math.abs(b.n - n) < Math.abs(a.n - n) ? b : a));
      play(near.name, { ...options, rate: 2 ** ((n - near.n) / 12) });
    },
    /** Um ambiente em ciclo, calado até lhe darem volume. */
    loop(name, period, to = out) {
      const env = ctx.createGain();
      env.gain.value = 0;
      env.connect(to);
      let source = null;
      return (level) => {
        env.gain.setTargetAtTime(level, ctx.currentTime, 0.8);
        if (source || level === 0 || !buffers[name]) return;
        source = ctx.createBufferSource();
        source.buffer = buffers[name];
        source.loop = true;
        source.loopStart = 0.15;
        source.loopEnd = 0.15 + period;
        source.connect(env);
        source.start(0, 0.15);
      };
    },
  };
}
