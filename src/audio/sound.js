import { TRACKS, playStep } from './music.js';

const SCALE = [0, 2, 4, 7, 9, 12, 14, 16]; // pentatónica maior
const hz = (n) => 220 * 2 ** (n / 12);

/** Som todo sintetizado: música que se inventa a si própria e efeitos curtos. */
export function createSound(game) {
  let ctx = null;
  let master = null;
  let echo = null;
  let nextNote = 0;
  let stepPhase = 0;
  let last = 3;
  let rain = null;
  let rainTone = null;
  let hiss = null; // ruído, para a bateria
  let track = Object.hasOwn(TRACKS, game.save.track ?? '') ? game.save.track : 'ilha';
  let musicStep = 0;
  let muted = !!game.save.muted;

  function unlock() {
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);
      echo = ctx.createDelay(1);
      echo.delayTime.value = 0.38;
      const back = ctx.createGain();
      back.gain.value = 0.35;
      echo.connect(back).connect(echo);
      echo.connect(master);
      nextNote = ctx.currentTime + 1;
      // Chuva: ruído filtrado, com o volume a seguir o tempo que faz
      const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      hiss = noise;
      const source = ctx.createBufferSource();
      source.buffer = noise;
      source.loop = true;
      const soft = ctx.createBiquadFilter();
      soft.type = 'bandpass';
      soft.frequency.value = 1800;
      soft.Q.value = 0.4;
      rainTone = soft.frequency;
      rain = ctx.createGain();
      rain.gain.value = 0;
      source.connect(soft).connect(rain).connect(master);
      source.start();
    }
    if (ctx.state === 'suspended') ctx.resume();
  }
  for (const type of ['pointerdown', 'keydown']) addEventListener(type, unlock);

  function tone(freq, { at = 0, length = 0.4, gain = 0.15, type = 'sine', to = freq, wet = false } = {}) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + length);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(env).connect(master);
    if (wet) env.connect(echo);
    osc.start(t);
    osc.stop(t + length + 0.05);
  }
  /** Uma nota de um disco: entra devagar se for de cordas. */
  function sing({ n, length, gain, type, slow }, at) {
    const t = ctx.currentTime + at;
    const env = ctx.createGain();
    const soft = ctx.createBiquadFilter();
    soft.type = 'lowpass';
    soft.frequency.value = type === 'sawtooth' ? 1500 : 2400;
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(gain, t + (slow ? length * 0.35 : 0.02));
    env.gain.linearRampToValueAtTime(0.0001, t + length);
    // Duas vozes quase iguais, como numa fita antiga
    for (const detune of [-5, 5]) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = hz(n);
      osc.detune.value = detune;
      osc.connect(env);
      osc.start(t);
      osc.stop(t + length + 0.05);
    }
    env.connect(soft).connect(master);
    soft.connect(echo);
  }

  const HITS = { tarola: [0.13, 0.07, 1700], prato: [0.04, 0.022, 7000], escova: [0.22, 0.035, 3200] };
  function hit(name, at) {
    if (name === 'bombo') return tone(105, { at, length: 0.2, gain: 0.13, to: 42 });
    const [length, gain, freq] = HITS[name];
    const t = ctx.currentTime + at;
    const source = ctx.createBufferSource();
    const band = ctx.createBiquadFilter();
    const env = ctx.createGain();
    source.buffer = hiss;
    band.type = 'bandpass';
    band.frequency.value = freq;
    env.gain.setValueAtTime(gain, t);
    env.gain.exponentialRampToValueAtTime(0.0001, t + length);
    source.connect(band).connect(env).connect(master);
    source.start(t, Math.random());
    source.stop(t + length);
  }

  const chime = (notes, gap = 0.09) => notes.forEach((n, i) => tone(hz(n + 12), { at: i * gap, length: 0.5, gain: 0.12, type: 'triangle', wet: true }));

  const effects = {
    'item:apanhado': () => chime([4, 9], 0.06),
    'item:vendido': () => chime([12, 16], 0.05),
    'item:comprado': () => chime([7, 4], 0.06),
    'animal:festas': () => tone(70, { length: 0.9, gain: 0.12, type: 'triangle', to: 64 }),
    'animal:comeu': () => [0, 0.14, 0.28].forEach((at) => tone(190, { at, length: 0.07, gain: 0.12, type: 'square', to: 90 })),
    'animal:brincou': () => chime([7, 12, 9, 14], 0.07),
    'animal:truque': () => chime([9, 14, 12, 19], 0.06),
    'animal:adotado': () => chime([0, 4, 7, 12, 16], 0.1),
    'decor:pos': () => [0, 0.12].forEach((at) => tone(150, { at, length: 0.09, gain: 0.2, type: 'triangle', to: 80 })),
    'receita:feita': () => chime([4, 7, 11, 16], 0.08),
    'casa:entrou': () => tone(130, { length: 0.16, gain: 0.18, type: 'triangle', to: 70 }),
    'segredo': () => chime([12, 16, 19, 24], 0.07),
    'dia:no': () => chime([4, 9, 12], 0.08),
    'dia:completo': () => chime([0, 7, 12, 16, 19, 24], 0.12),
    'lago:desejo': () => chime([12, 19, 16, 24], 0.1),
    'missao:passo': () => chime([7, 12]),
    'missao:capitulo': () => chime([0, 4, 7, 12, 7, 12, 16], 0.11),
    'horta:semeou': () => tone(160, { length: 0.12, to: 90 }),
    'horta:regou': () => [0, 0.07, 0.15, 0.2].forEach((at) => tone(900, { at, length: 0.09, gain: 0.05, to: 1500 })),
    'horta:colheu': () => chime([2, 7, 14], 0.07),
    'pesca:lancou': () => tone(700, { length: 0.3, gain: 0.07, to: 260 }),
    'pesca:mordeu': () => tone(500, { length: 0.16, gain: 0.2, to: 150 }),
    'peixe:apanhado': () => chime([4, 7, 12, 16], 0.06),
  };
  game.events.on('*', (_, name) => effects[name]?.());

  return {
    get muted() {
      return muted;
    },
    get track() {
      return track;
    },
    /** Põe outro disco a tocar, desde o princípio. */
    choose(id) {
      track = game.save.track = id;
      musicStep = 0;
      if (ctx) nextNote = ctx.currentTime + 0.3;
    },
    toggle() {
      muted = !muted;
      game.save.muted = muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
    },
    update() {
      if (!ctx || muted) return;
      // A neve quase não se ouve: é um sopro grave.
      const { rain: wet, snow } = game.world.weather;
      rain.gain.setTargetAtTime(wet * 0.16 + snow * 0.07, ctx.currentTime, 0.6);
      rainTone.setTargetAtTime(snow > wet ? 320 : 1800, ctx.currentTime, 0.6);
      const phase = Math.floor(game.player.person.phase / Math.PI);
      if (phase !== stepPhase && game.player.speed > 0.8) tone(110 + Math.random() * 25, { length: 0.06, gain: 0.045, type: 'triangle', to: 60 });
      stepPhase = phase;
      if (game.homeCinema.live) return void (nextNote = ctx.currentTime + 1); // está a dar um filme
      const disc = TRACKS[track];
      if (disc.chords) {
        // Marca-se um pouco à frente, para o compasso não depender dos fotogramas.
        if (nextNote < ctx.currentTime - 0.5) nextNote = ctx.currentTime + 0.1;
        while (nextNote < ctx.currentTime + 0.25) {
          const at = Math.max(0, nextNote - ctx.currentTime);
          const { notes, hits } = playStep(disc, musicStep++);
          for (const n of notes) sing(n, at);
          for (const h of hits) hit(h, at);
          nextNote += disc.beat;
        }
        return;
      }
      if (ctx.currentTime < nextNote) return;
      const night = game.clock.hour < 6 || game.clock.hour > 20;
      last = Math.max(0, Math.min(SCALE.length - 1, last + Math.round((Math.random() - 0.5) * 4)));
      tone(hz(SCALE[last] + (night ? 0 : 12)), { length: 1.8, gain: 0.05, wet: true });
      if (Math.random() < 0.3) tone(hz(SCALE[last] - 12), { length: 2.6, gain: 0.05 });
      nextNote = ctx.currentTime + [0.4, 0.8, 0.8, 1.6, 2.4][Math.floor(Math.random() * 5)] * (night ? 1.6 : 1);
    },
  };
}
