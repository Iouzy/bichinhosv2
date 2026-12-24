import { TRACKS, playStep } from './music.js';
import { createSampler } from './sampler.js';

const SCALE = [0, 2, 4, 7, 9, 12, 14, 16]; // pentatónica maior
/** Uma nota por mosaico da pista de dança, para se decorar de ouvido. */
const FLOOR = [0, 2, 4, 7, 9, 12, 14, 16, 19];
const VOLUME = 1.4;
const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** Ambientes gravados e a duração do ciclo de cada um, em segundos (ver scripts/sons.mjs). */
const LOOPS = { floresta: 11, grilos: 11, chuva: 8, vento: 11, mar: 8, fogo: 11, rio: 6 };

/** A voz de cada bicho: gravações possíveis, velocidade e volume. Quem não tem voz faz-se ouvir a mexer. */
const VOICES = {
  gatinho: [['gato'], 1.2, 0.3], cachorro: [['cao1', 'cao2', 'cao3'], 1.35, 0.3], ovelha: [['ovelha1', 'ovelha2'], 1.15, 0.28], raposa: [['cao3'], 1.8, 0.16],
  pato: [['asas', 'nadar'], 1.1, 0.25], coruja: [['asas'], 0.85, 0.25], lontra: [['bolhas', 'nadar'], 1.2, 0.22], coelho: [['folhas2'], 1.4, 0.16], ourico: [['folhas1'], 1.2, 0.16], tartaruga: [['folhas1'], 0.7, 0.16],
};

/** Gravações verdadeiras: ambientes, efeitos e instrumentos a tocar as músicas da ilha. Fontes em docs/SONS.md. */
export function createSound(game) {
  let ctx = null;
  let master = null;
  let echo = null;
  let outside = null; // o ambiente passa por aqui, para se ouvir abafado dentro de casa
  let sampler = null;
  let loops = null;
  let nextNote = 0;
  let nextLook = 0;
  let nextVoice = 0;
  let near = { mar: 0, rio: 0, fogo: 0 };
  let stepPhase = 0;
  let last = 3;
  let track = Object.hasOwn(TRACKS, game.save.track ?? '') ? game.save.track : 'ilha';
  let musicStep = 0;
  let muted = !!game.save.muted;

  function unlock() {
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : VOLUME;
      master.connect(ctx.destination);
      echo = ctx.createDelay(1);
      echo.delayTime.value = 0.38;
      const back = ctx.createGain();
      back.gain.value = 0.3;
      echo.connect(back).connect(echo);
      const wet = ctx.createGain();
      wet.gain.value = 0.35;
      echo.connect(wet).connect(master);
      outside = ctx.createBiquadFilter();
      outside.type = 'lowpass';
      outside.frequency.value = 16000;
      outside.connect(master);
      sampler = createSampler(ctx, master);
      loops = Object.fromEntries(Object.entries(LOOPS).map(([id, period]) => [id, sampler.loop(`ciclo-${id}`, period, id === 'fogo' ? master : outside)]));
      nextNote = ctx.currentTime + 1.5;
    }
    if (ctx.state === 'suspended') ctx.resume();
  }
  for (const type of ['pointerdown', 'keydown']) addEventListener(type, unlock);

  const quiet = () => !ctx || muted || ctx.state !== 'running';
  function play(names, options) {
    if (!quiet()) sampler.play(Array.isArray(names) ? pick(names) : names, { rate: 0.94 + Math.random() * 0.12, ...options });
  }
  function note(kit, n, { wet = false, ...options }) {
    if (quiet()) return;
    sampler.note(kit, n, options);
    if (wet) sampler.note(kit, n, { ...options, to: echo });
  }
  /** Uma frase curta na harpa. */
  const chime = (notes, gap = 0.09) => notes.forEach((n, i) => note('harpa', n + 12, { at: i * gap, gain: 0.3, wet: true }));

  const HITS = { bombo: ['bombo', 0.3, 1], tarola: ['palmas', 0.12, 1.1], prato: ['pano2', 0.05, 1.8], escova: ['pano1', 0.12, 1.3] };

  const effects = {
    'item:apanhado': () => (play(['folhas1', 'folhas2'], { gain: 0.25 }), chime([4, 9], 0.06)),
    'item:vendido': () => play(['moedas1', 'moedas2'], { gain: 0.45 }),
    'item:comprado': () => play(['moedas1', 'moedas2'], { gain: 0.45 }),
    'animal:falou': ({ species }) => {
      if (quiet() || ctx.currentTime < nextVoice || !VOICES[species]) return;
      const [names, rate, gain] = VOICES[species];
      nextVoice = ctx.currentTime + 1.2;
      play(names, { gain, rate: rate * (0.94 + Math.random() * 0.12) });
    },
    'animal:festas': ({ animal }) => (play(['pano1', 'pano2'], { gain: 0.2 }), effects['animal:falou'](animal ?? {})),
    'animal:comeu': () => play(['comer1', 'comer2', 'comer3'], { gain: 0.35 }),
    'animal:brincou': () => chime([7, 12, 9, 14], 0.07),
    'animal:jogo': () => chime([7, 9, 12, 16, 19], 0.07),
    'animal:truque': () => chime([9, 14, 12, 19], 0.06),
    'animal:adotado': () => chime([0, 4, 7, 12, 16], 0.1),
    'animal:nasceu': () => chime([0, 7, 12, 16, 19], 0.12),
    'decor:pos': () => play(['martelo1', 'martelo2'], { gain: 0.35 }),
    'receita:feita': () => chime([4, 7, 11, 16], 0.08),
    'casa:entrou': () => (play('porta', { gain: 0.45 }), play('fecho', { at: 0.75, gain: 0.35 })),
    'barco:partiu': () => (play('passo-madeira2', { gain: 0.4 }), play('salpico2', { at: 0.4, gain: 0.35, rate: 0.8 }), [0.9, 1.6, 2.3].forEach((at) => play('nadar', { at, gain: 0.3, rate: 0.75 }))),
    'barco:chegou': () => (play('salpico1', { gain: 0.3, rate: 0.8 }), play('passo-madeira1', { at: 0.35, gain: 0.45, rate: 0.8 })),
    obra: ({ tool }) => (tool === 'horta' ? play('cavar', { gain: 0.4 }) : play(['martelo1', 'martelo2'], { gain: 0.3 })),
    'obra:abriu': () => play(['folha1', 'folha2'], { gain: 0.35 }),
    'obra:fechou': () => play(['folha1', 'folha2'], { gain: 0.25, rate: 0.85 }),
    'casa:lavou': () => (play('regar', { gain: 0.3, length: 1.6 }), play('salpico2', { at: 0.5, gain: 0.2 })),
    'casa:banho': () => (play('regar', { gain: 0.3, length: 1.2 }), play('bolhas', { at: 0.4, gain: 0.4 }), play('salpico1', { at: 1, gain: 0.3 })),
    'casa:mesa': () => [0, 0.5, 1.1].forEach((at, i) => play(`comer${i + 1}`, { at, gain: 0.3 })),
    'casa:desbloqueou': () => chime([0, 7, 12, 16, 19], 0.1),
    segredo: () => chime([12, 16, 19, 24], 0.07),
    'dia:no': () => chime([4, 9, 12], 0.08),
    'dia:completo': () => (play(['folha1', 'folha2'], { gain: 0.4 }), chime([0, 7, 12, 16, 19, 24], 0.12)),
    'visita:chegou': () => chime([7, 12, 16], 0.12),
    'visita:no': () => chime([0, 7, 12, 16, 19, 24], 0.12),
    'visita:prenda': () => chime([4, 9, 16], 0.08),
    'visita:disse': () => play('pano2', { gain: 0.25 }),
    'pista:nota': ({ tile }) => note('piano', FLOOR[tile] ?? 0, { gain: 0.4, length: 0.5, wet: true }),
    casinha: ({ level }) => (play(['martelo1', 'martelo2'], { gain: 0.35 }), chime([0, 4, 7, 12, 16].slice(0, level + 2), 0.13)),
    'visitou:casinha': ({ species }) => (play('porta', { gain: 0.35, rate: 1.3 }), effects['animal:falou']({ species })),
    'festa:velas': () => (play('asas', { gain: 0.3, rate: 0.7 }), play('palmas', { at: 0.5, gain: 0.35 }), chime([0, 4, 7, 12, 7, 12, 16, 19], 0.12)),
    balao: () => chime([0, 7, 12, 14, 19, 24], 0.14),
    danca: () => chime([0, 4, 7, 12, 16, 19], 0.09),
    arcoiris: () => chime([0, 2, 4, 7, 9, 12, 14, 16], 0.08),
    'lago:desejo': () => (play('salpico2', { gain: 0.3 }), chime([12, 19, 16, 24], 0.1)),
    'missao:passo': () => chime([7, 12]),
    'missao:capitulo': () => (play(['folha1', 'folha2'], { gain: 0.4 }), chime([0, 4, 7, 12, 7, 12, 16], 0.11)),
    'horta:semeou': () => play('cavar', { gain: 0.4 }),
    'horta:regou': () => play('regar', { gain: 0.35 }),
    'horta:colheu': () => (play(['folhas1', 'folhas2'], { gain: 0.35 }), chime([2, 7, 14], 0.07)),
    'pesca:lancou': () => play('salpico2', { at: 0.35, gain: 0.25 }),
    'pesca:mordeu': () => play('salpico1', { gain: 0.5 }),
    'peixe:apanhado': () => (play('nadar', { gain: 0.35 }), chime([4, 7, 12, 16], 0.06)),
  };
  game.events.on('*', (data, name) => effects[name]?.(data ?? {}));

  /** Quão perto se está do mar, da água doce e do lume, de 0 a 1. */
  function listen() {
    const { world, player: { position: p } } = game;
    const heard = { mar: 0, rio: 0, fogo: 0 };
    for (const [r, level] of [[4, 1], [12, 0.6], [24, 0.25]]) {
      for (let i = 0; i < 8; i++) {
        const x = p.x + Math.sin(i * 0.785) * r;
        const z = p.z + Math.cos(i * 0.785) * r;
        if (!world.isWater(x, z)) continue;
        const kind = world.surfaceAt(x, z) > world.waterLevel ? 'rio' : 'mar';
        heard[kind] = Math.max(heard[kind], level);
      }
    }
    const fire = world.places.fogueira;
    if (fire) heard.fogo = Math.max(0, 1 - Math.hypot(fire.x - p.x, fire.z - p.z) / 12);
    return heard;
  }

  function ambience() {
    const { rain, snow } = game.world.weather;
    const inside = !!game.rooms.id || game.cam.roofed;
    if (ctx.currentTime > nextLook) {
      nextLook = ctx.currentTime + 0.5;
      if (!inside) near = listen();
    }
    const { hour } = game.clock;
    const night = hour < 6 || hour > 20;
    const dry = 1 - Math.max(rain, snow);
    const film = game.homeCinema.live ? 0 : 1; // durante um filme a ilha cala-se
    outside.frequency.setTargetAtTime(inside ? 700 : 16000, ctx.currentTime, 0.3);
    loops.floresta(night ? 0 : 0.3 * dry * film);
    loops.grilos(night ? 0.16 * dry * film : 0);
    loops.chuva(rain * 0.5 * film);
    const aloft = !!game.spots.flying;
    loops.vento((0.08 + snow * 0.3 + rain * 0.12 + (aloft ? 0.22 : 0)) * film);
    loops.mar(near.mar * 0.6 * film);
    loops.rio(near.rio * 0.35 * film);
    // No balão, o queimador sopra uns segundos e descansa.
    const burner = aloft ? (performance.now() % 7000 < 2200 ? 0.5 : 0.08) : 0;
    loops.fogo(inside ? 0 : Math.max(near.fogo * 0.5 * film, burner));
  }

  /** Ao entrar e sair da casa construída ouve-se a porta. */
  let roofed = false;
  function door() {
    if (game.cam.roofed === roofed) return;
    roofed = game.cam.roofed;
    if (!game.builder.active) play('porta', { gain: 0.3 });
  }

  function footsteps() {
    const { player, world } = game;
    const phase = Math.floor(player.person.phase / Math.PI);
    if (phase !== stepPhase && player.speed > 0.8) {
      const { x, y, z } = player.position;
      const wet = !game.rooms.id && world.isWater(x, z);
      const ground = game.rooms.id || game.cam.roofed ? 'madeira' : world.weather.snow > 0.4 ? 'neve' : y < 0.9 && near.mar >= 0.6 ? 'areia' : 'relva';
      if (wet) play(['salpico1', 'salpico2'], { gain: 0.12 });
      else play([1, 2, 3].map((i) => `passo-${ground}${i}`), { gain: 0.16 });
    }
    stepPhase = phase;
  }

  return {
    /** Quantas gravações já se podem tocar. */
    get ready() {
      return sampler ? Object.keys(sampler.buffers).length : 0;
    },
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
      if (master) master.gain.value = muted ? 0 : VOLUME;
    },
    update() {
      if (quiet()) return;
      ambience();
      door();
      footsteps();
      if (game.homeCinema.live) return void (nextNote = ctx.currentTime + 1); // está a dar um filme
      const disc = TRACKS[track];
      if (disc.chords) {
        // Marca-se um pouco à frente, para o compasso não depender dos fotogramas.
        if (nextNote < ctx.currentTime - 0.5) nextNote = ctx.currentTime + 0.1;
        while (nextNote < ctx.currentTime + 0.25) {
          const at = Math.max(0, nextNote - ctx.currentTime);
          const { notes, hits } = playStep(disc, musicStep++);
          for (const { n, kit, length, gain, wet } of notes) note(kit, n, { at, length, gain, wet });
          for (const h of hits) {
            const [name, gain, rate] = HITS[h];
            sampler.play(name, { at, gain, rate });
          }
          nextNote += disc.beat;
        }
        return;
      }
      if (ctx.currentTime < nextNote) return;
      const night = game.clock.hour < 6 || game.clock.hour > 20;
      last = Math.max(0, Math.min(SCALE.length - 1, last + Math.round((Math.random() - 0.5) * 4)));
      note(night ? 'piano' : 'guitarra', SCALE[last] + (night ? 12 : 0), { gain: 0.22, wet: true });
      if (Math.random() < 0.3) note('piano', SCALE[last] - 12, { gain: 0.16 });
      nextNote = ctx.currentTime + [0.4, 0.8, 0.8, 1.6, 2.4][Math.floor(Math.random() * 5)] * (night ? 1.6 : 1);
    },
  };
}
