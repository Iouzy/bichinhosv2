import { canMake } from '../items/recipes.js';
import { createDance } from './dance.js';
import { createVillageLife } from './village.js';
import { createFlight } from './flight.js';
import { FIRESIDE } from '../quests/fireside.js';
import { CONSTELLATIONS, STARS } from '../world/lanterns.js';
import { EGGS, STAGES } from '../world/festivals.js';
import { HUES } from '../world/rainbow.js';
import { SEASON_DAYS } from '../world/seasons.js';
import { SWING } from '../world/details.js';
import { FULL } from '../world/roses.js';

/** Batidos do Café da Maré. Cada espécie tem um preferido, que só se descobre a provar. */
export const SHAKES = [
  { id: 'rosa', name: 'Batido cor-de-rosa', icon: '🌸', cost: { baga: 2, flor: 1 }, text: 'Com uma pétala por cima' },
  { id: 'mare', name: 'Batido da maré', icon: '🐚', cost: { concha: 1, baga: 1 }, text: 'Servido numa concha' },
  { id: 'maca', name: 'Batido de maçã e canela', icon: '🍎', cost: { maca: 2 }, text: 'Cheira a tarte acabada de fazer' },
  { id: 'horta', name: 'Batido da horta', icon: '🥕', cost: { cenoura: 2 }, text: 'Cor de laranja e muito sério' },
  { id: 'milho', name: 'Batido de milho doce', icon: '🌽', cost: { milho: 2 }, text: 'Faz bigodes amarelos' },
  { id: 'bosque', name: 'Batido do bosque', icon: '🍄', cost: { cogumelo: 1, baga: 1 }, text: 'Sabe a passeio depois da chuva' },
];
export const FAVOURITES = { gatinho: 'mare', coelho: 'horta', pato: 'milho', ourico: 'bosque', cachorro: 'maca', ovelha: 'rosa', lontra: 'mare', coruja: 'bosque', raposa: 'rosa', tartaruga: 'horta' };

const TALE_BOND = 3; // ligação que os bichos ganham com uma história
const SHAKE_BOND = 1;
const FAVOURITE_BOND = 5;
const ROSE_BOND = 2;
const BLOOM_BOND = 8; // quando a roseira de um bicho fica toda em flor
const GARDEN_COINS = 150;
const LANTERN_COST = { madeira: 1, flor: 1 };
const LANTERN_BOND = 2;
const SKY_BOND = 6;
const SKY_COINS = 40;
const BATH = { seconds: 8, bond: 2 };
const RIDE = { seconds: 10, bond: 2, first: 0.28, most: 0.75 };
const SEA_GIFTS = [['concha', 2], ['madeira', 3], ['peixe', 1], ['novelo', 1], ['concha', 3], ['cristal', 1], ['semente', 4]];
const PAW = { bond: 40, coins: 15, all: 150 }; // amizade que acende uma pedra
const PUMPKIN = { days: 4, coins: 30, gifts: { sopa: 2, semente: 4 } };
const STAR_BOND = 3;
const RAINBOW = { bond: 3, coins: 20, all: 150 };
const EGG_COINS = 25;
const BUILT = { bond: 4, coins: 40 }; // o castelo ou o iglu prontos
const NEWS = [
  'Chegou a primavera! Há cinco ovos de lã por dia, escondidos perto dos caminhos. 🥚',
  'Chegou o verão! Na praia há boa areia para um castelo. 🏰',
  'Chegou o outono! Há um monte de folhas ao pé das abóboras, mesmo bom para saltar. 🍂',
  'Chegou o inverno! Entre a casa e a praça há neve que chegue para um iglu. ❄️',
];
const VIEW = { fogueira: 1.9, termas: 0.75, baloico: 1.2 }; // de que lado fica a câmara
const NIGHT = { from: 19.5, to: 5 };

const isNight = ({ hour }) => hour >= NIGHT.from || hour < NIGHT.to;
/** A noite que começa num dia acaba na madrugada do seguinte, e é a mesma. */
const nightOf = ({ hour, day }) => (hour < NIGHT.to ? day - 1 : day);

/** O que se faz com os bichos na fogueira, no café, no jardim de rosas, no miradouro, nas termas, no baloiço e no barco. */
export function createSpots(game) {
  const { save, bag, clock, animals, events, world } = game;
  const state = (save.spots = { tales: [], night: null, snack: null, tastes: {}, roses: {}, watered: {}, lanterns: 0, lit: null, done: {}, paws: [], pumpkin: 0, season: null, hues: 0, ...save.spots });
  for (const [species, stage] of Object.entries(state.roses)) world.roses.grow(species, stage, true);
  world.lanterns.setCount(state.lanterns);
  for (const species of state.paws) world.stones.light(species, true);
  world.pumpkin.grow(state.pumpkin, true);
  const { festivals, rainbow } = world;
  rainbow.paint(Math.min(state.hues, HUES.length), true);
  let landed = null; // o dia do arco-íris que está no céu
  const dance = createDance(game, state);
  const flight = createFlight(game, state);
  const homes = createVillageLife(game, state);
  let rising = null; // a lanterna que ainda vai a caminho do céu
  const { pedras, praia, vizinho3, fogueira, termas, baloico, barco, lanternas } = world.places;
  let rest = null; // onde estás sentado: { id, t } e, no baloiço, a altura e a fase

  const company = () => animals.list.filter((a) => a.adopted && a.state.follow);
  const closer = (animal, n) => (animal.state.bond = Math.min(100, animal.state.bond + n));
  const comfort = (animal, need, n) => (animal.state.needs[need] = Math.min(100, animal.state.needs[need] + n));

  const nearest = (seats, pos, r) => {
    const far = (s) => Math.hypot(s.x - pos.x, s.z - pos.z);
    const seat = seats.reduce((a, b) => (far(b) < far(a) ? b : a));
    return far(seat) < r ? seat : null;
  };

  function sit(id, seat) {
    game.player.sit({ ...seat, seat: { y: seat.y, z: 0 } });
    game.cam.reset(game.player.position, seat.yaw + VIEW[id]);
    for (const a of company()) animals.fetch(a, 1.3);
    rest = { id, seat, t: 0, high: RIDE.first, swing: 0, phase: 0, y: game.player.position.y };
    if (id !== 'fogueira') return;
    if (!isNight(clock)) game.notify('As histórias só se contam depois de escurecer. Mas o lugar já está quentinho.');
  }

  function tell() {
    state.night = nightOf(clock);
    const fresh = FIRESIDE.find((t) => !state.tales.includes(t.id));
    const tale = fresh ?? FIRESIDE[state.night % FIRESIDE.length];
    if (fresh) state.tales.push(tale.id);
    const friends = company();
    for (const a of friends) {
      closer(a, TALE_BOND);
      comfort(a, 'carinho', 20);
    }
    game.hud.openPanel('livro', { title: tale.title, pages: tale.pages, at: 0 });
    game.notify(friends.length ? 'Os teus bichos ouviram a história encostados a ti. ❤️' : 'Que bonita história! Da próxima, traz os teus bichos.');
    events.emit('fogueira', { id: tale.id, friends: friends.length });
  }

  /** Uma vez por dia, passado um bocado, o descanso faz bem a todos. */
  function enjoy(id, { bond }, needs, text) {
    if (state.done[id] === clock.day) return;
    state.done[id] = clock.day;
    const friends = company();
    for (const a of friends) {
      closer(a, bond);
      for (const [need, n] of Object.entries(needs)) comfort(a, need, n);
      animals.effects.burst('coracao', a.body.above(), 4, { spread: 0.3 });
    }
    game.notify(friends.length ? text : 'Que bem que soube! Com os teus bichos ainda sabe melhor.');
    events.emit(id, { friends: friends.length });
  }

  /** As cordas e quem lá vai sentado mexem-se juntos. */
  function ride(dt) {
    const { player } = game;
    rest.phase += dt * 2.05; // o ritmo de um pêndulo deste tamanho
    rest.swing += (rest.high - rest.swing) * (1 - Math.exp(-dt * 0.9));
    const angle = Math.sin(rest.phase) * rest.swing;
    world.swing.rotation.x = -angle;
    player.object.rotation.x = -angle;
    player.position.z = rest.seat.z + Math.sin(angle) * SWING;
    player.position.y = rest.y + (1 - Math.cos(angle)) * SWING;
  }

  function leave() {
    if (rest.id === 'baloico') world.swing.rotation.x = game.player.object.rotation.x = 0;
    rest = null;
  }

  /** Cada pedra acende-se quando lhe apresentas um bicho dessa espécie de quem já sejas bom amigo. */
  function stone({ species }) {
    if (state.paws.includes(species)) return [];
    const friends = animals.list.filter((a) => a.adopted && a.species === species);
    const friend = friends.find((a) => a.state.follow && a.state.bond >= PAW.bond);
    if (!friend) return [{ id: 'pedra', label: 'Ver a pata gravada', icon: '🐾', run: () => game.notify(friends.length ? `A pedra está à espera de ${friends[0].name}. Traz-lhe esse amigo quando forem mesmo chegados.` : 'Esta pata é de um bicho que ainda não vive contigo.') }];
    return [{ id: 'pedra', label: `Apresentar à pedra: ${friend.name}`, icon: '🐾', run: () => {
      state.paws.push(species);
      world.stones.light(species);
      animals.effects.burst('estrela', friend.body.above(), 10, { spread: 0.4 });
      game.player.play('mimo');
      const all = state.paws.length === world.stones.list.length;
      game.addCoins(all ? PAW.all : PAW.coins);
      game.notify(all ? `Todas as pedras acesas! De noite, a luz delas vê-se de longe. +${PAW.all} 🪙` : `A pata de ${friend.name} acendeu-se para sempre (${state.paws.length}/${world.stones.list.length}). +${PAW.coins} 🪙`);
      events.emit('pedra', { species, n: state.paws.length });
    } }];
  }

  /** A abóbora gigante: quatro dias de rega e no fim uma sopa para todos. */
  function pumpkin() {
    if (state.done.abobora === clock.day) return [];
    if (state.pumpkin < PUMPKIN.days) return [{ id: 'abobora', label: 'Regar a abóbora', icon: '🎃', run: () => {
      state.done.abobora = clock.day;
      state.pumpkin += 1;
      world.pumpkin.grow(state.pumpkin);
      game.player.play('apanhar');
      game.notify(state.pumpkin === PUMPKIN.days ? 'Que abóbora enorme! Amanhã já se pode colher.' : `A abóbora cresceu (${state.pumpkin}/${PUMPKIN.days}). Volta amanhã.`);
      events.emit('abobora', { stage: state.pumpkin });
    } }];
    return [{ id: 'abobora', label: 'Colher a abóbora gigante', icon: '🎃', run: () => {
      state.done.abobora = clock.day;
      state.pumpkin = 0;
      world.pumpkin.grow(0);
      game.player.play('apanhar');
      for (const [kind, n] of Object.entries(PUMPKIN.gifts)) bag.add(kind, n);
      game.addCoins(PUMPKIN.coins);
      for (const a of company()) comfort(a, 'fome', 40);
      game.notify(`Deu sopa para todos! 🍲 +${PUMPKIN.gifts.sopa}, 🌱 +${PUMPKIN.gifts.semente}, +${PUMPKIN.coins} 🪙`);
      events.emit('abobora', { stage: 0 });
    } }];
  }

  /** Cada estação começa do zero, e na primavera há ovos novos todos os dias. */
  function turnSeason(now = false) {
    const index = Math.floor((clock.day - 1) / SEASON_DAYS);
    const { season } = state;
    if (season?.index === index && season.day === clock.day && !now) return;
    const same = season?.index === index;
    state.season = { index, day: clock.day, eggs: season?.day === clock.day ? season.eggs : [], built: same ? season.built : 0 };
    festivals.layEggs(clock.day, state.season.eggs);
    festivals.castle.build(state.season.built, now);
    festivals.igloo.build(state.season.built, now);
    if (!same && !now) game.notify(NEWS[index % NEWS.length]);
  }
  turnSeason(true);

  function seasonal(pos) {
    const near = (p, r) => Math.hypot(p.x - pos.x, p.z - pos.z) < r;
    switch (world.season.id) {
      case 'primavera': {
        const egg = festivals.eggs.find((e) => !e.found && near(e, 1.8));
        return egg ? [{ id: 'ovo', label: 'Apanhar o ovo de lã', icon: '🥚', run: () => findEgg(egg) }] : [];
      }
      case 'verao':
        return near(festivals.castle, 3.6) ? raise(festivals.castle, 'o castelo de areia', '🏰') : [];
      case 'outono':
        if (!near(festivals.leaves, 2) || state.done.folhas === clock.day) return [];
        return [{ id: 'folhas', label: 'Saltar para as folhas', icon: '🍂', run: jumpIn }];
      default:
        return near(festivals.igloo, 3.8) ? raise(festivals.igloo, 'o iglu', '❄️') : [];
    }
  }

  function findEgg(egg) {
    egg.found = true;
    state.season.eggs.push(egg.id);
    const n = state.season.eggs.length;
    game.player.face(egg);
    game.player.play('apanhar');
    if (n === EGGS) {
      game.addCoins(EGG_COINS);
      bag.add('novelo', 1);
      for (const a of company()) closer(a, 2);
      game.notify(`Encontraste os ${EGGS} ovos de hoje! +${EGG_COINS} 🪙 e um novelo 🧶`);
    } else game.notify(`Ovo de lã ${n} de ${EGGS}. Os outros estão perto dos caminhos.`);
    events.emit('ovo', { n });
  }

  /** Constrói-se uma parte por dia; a última é festa para todos. */
  function raise(site, what, icon) {
    const { season } = state;
    if (season.built === STAGES || state.done.obra === clock.day) return [];
    return [{ id: 'obra', label: season.built ? `Continuar ${what}` : `Começar ${what}`, icon, run: () => {
      state.done.obra = clock.day;
      season.built += 1;
      site.build(season.built);
      game.player.face(site);
      game.player.play('apanhar');
      const ready = season.built === STAGES;
      const friends = company();
      for (const a of friends) {
        closer(a, ready ? BUILT.bond : 1);
        comfort(a, 'diversao', 20);
        if (ready) animals.effects.burst('coracao', a.body.above(), 8, { spread: 0.35 });
      }
      if (ready) game.addCoins(BUILT.coins);
      game.notify(ready ? `Está pronto ${what}! Fica até ao fim da estação. +${BUILT.coins} 🪙` : `Está a ficar bonito ${what} (${season.built}/${STAGES}). Amanhã há mais.`);
      events.emit('obra', { id: world.season.id, stage: season.built });
    } }];
  }

  function jumpIn() {
    const { player } = game;
    state.done.folhas = clock.day;
    player.position.x = festivals.leaves.x;
    player.position.z = festivals.leaves.z;
    player.position.y += 1.2;
    player.play('acenar');
    festivals.jump();
    for (const a of company()) {
      animals.fetch(a, 1.3);
      a.body.play('saltar');
      closer(a, 2);
      comfort(a, 'diversao', 35);
    }
    game.notify('Folhas por todo o lado! 🍂');
    events.emit('folhas', { friends: company().length });
  }

  /** Em noite de chuva de estrelas pede-se um desejo num sítio de onde se veja bem o céu. */
  function wish(pos) {
    if (!(world.weather.stars > 0.3) || state.done.estrelas === nightOf(clock)) return [];
    if (![praia, lanternas, vizinho3].some((p) => Math.hypot(p.x - pos.x, p.z - pos.z) < p.r + 2)) return [];
    return [{ id: 'estrela', label: 'Pedir um desejo às estrelas', icon: '🌠', run: () => {
      state.done.estrelas = nightOf(clock);
      const friends = company();
      for (const a of friends) {
        closer(a, STAR_BOND);
        animals.effects.burst('estrela', a.body.above(), 6, { spread: 0.35 });
      }
      bag.add('cristal', 1);
      game.player.play('mimo');
      game.cam.pitch = -0.2;
      game.notify(friends.length ? 'Todos fecharam os olhos ao mesmo tempo. E caiu um cristal do céu! 💎' : 'Fechaste os olhos e caiu um cristal do céu! 💎');
      events.emit('estrelas', { friends: friends.length });
    } }];
  }

  /** Avisa quando começa, uma vez por noite. */
  function lookUp() {
    if (!(world.weather.stars > 0.3) || state.done.aviso === nightOf(clock)) return;
    state.done.aviso = nightOf(clock);
    game.notify('Hoje chovem estrelas! Da praia, do farol ou do miradouro veem-se melhor. 🌠');
  }

  /** Depois da chuva, o arco-íris assenta num sítio da ilha até se desfazer. */
  function follow() {
    if (world.weather.rainbow < 0.1) return (landed = null);
    if (landed === clock.day) return;
    landed = clock.day;
    const taken = state.done.arcoiris === clock.day;
    rainbow.land(clock.day, state.hues % HUES.length, taken);
    if (!taken && !game.visit) game.notify('Um arco-íris! A ponta assentou na ilha, e dizem que há lá qualquer coisa. 🌈');
  }

  /** O cesto da ponta do arco traz lã de uma cor, que pinta mais uma bandeirinha da praça. */
  function treasure() {
    const hue = HUES[state.hues % HUES.length];
    state.done.arcoiris = clock.day;
    state.hues += 1;
    rainbow.end.taken = true;
    rainbow.paint(Math.min(state.hues, HUES.length));
    const friends = company();
    const last = state.hues === HUES.length;
    for (const a of friends) {
      closer(a, last ? RAINBOW.bond * 3 : RAINBOW.bond);
      animals.effects.burst('estrela', a.body.above(), 8, { spread: 0.35 });
    }
    game.player.face(rainbow.end);
    game.player.play('apanhar');
    game.addCoins(last ? RAINBOW.all : RAINBOW.coins);
    bag.add('novelo', 1);
    game.notify(last ? 'Já tens as sete cores! As bandeirinhas da praça são um arco-íris inteiro. 🌈' : state.hues < HUES.length ? `Lã ${hue.name}! Na praça há uma bandeirinha à espera desta cor (${state.hues}/${HUES.length}). 🌈` : `Um novelo ${hue.name}, ainda quentinho do sol! 🌈`);
    events.emit('arcoiris', { n: state.hues });
  }

  /** O mar deixa sempre qualquer coisa ao pé do barco; quem tem bom faro encontra a dobrar. */
  function comb() {
    state.done.barco = clock.day;
    const [kind, n] = SEA_GIFTS[clock.day % SEA_GIFTS.length];
    const friends = company();
    const finder = friends[clock.day % friends.length];
    const total = finder ? n * 2 : n;
    game.player.play('apanhar');
    bag.add(kind, total);
    if (finder) {
      closer(finder, 1);
      animals.effects.burst('estrela', finder.body.above(), 6, { spread: 0.3 });
    }
    game.notify(finder ? `${finder.name} farejou a areia e encontrou o dobro! 🌊` : 'O mar deixou-te uma prenda. Com um bicho a farejar encontravas mais.');
    events.emit('item:apanhado', { kind, n: total });
    events.emit('barco', { kind, n: total });
  }

  /** Cada roseira é de uma espécie: rega-se uma vez por dia e só floresce com um bicho dessa espécie em casa. */
  function rose({ species }) {
    const owners = animals.list.filter((a) => a.adopted && a.species === species);
    if (!owners.length) return [{ id: 'roseira', label: 'Ver a roseira', icon: '🥀', run: () => game.notify('Esta roseira está à espera de um bicho que ainda não vive contigo.') }];
    if (state.watered[species] === clock.day) return [];
    const stage = state.roses[species] ?? 0;
    const { name } = owners[0];
    if (stage === FULL) return [{ id: 'roseira', label: `Apanhar flores da roseira: ${name}`, icon: '🌹', run: () => {
      state.watered[species] = clock.day;
      game.player.play('apanhar');
      bag.add('flor', 2);
      events.emit('item:apanhado', { kind: 'flor', n: 2 });
    } }];
    return [{ id: 'roseira', label: `Regar a roseira: ${name}`, icon: '🌹', run: () => {
      state.watered[species] = clock.day;
      state.roses[species] = stage + 1;
      world.roses.grow(species, stage + 1);
      game.player.play('apanhar');
      const bloomed = stage + 1 === FULL;
      for (const a of owners) closer(a, bloomed ? BLOOM_BOND : ROSE_BOND);
      const all = bloomed && world.roses.bushes.every((it) => state.roses[it.species] === FULL);
      if (all) game.addCoins(GARDEN_COINS);
      game.notify(all ? `O jardim está todo em flor! +${GARDEN_COINS} 🪙` : bloomed ? `A roseira está em flor, tal como a vossa amizade: ${name} ❤️` : `A roseira cresceu um bocadinho. Volta amanhã (${stage + 1}/${FULL}).`);
      events.emit('roseira', { species, stage: stage + 1 });
    } }];
  }

  function launch() {
    if (!canMake(bag, { cost: LANTERN_COST })) return game.notify('Para uma lanterna é preciso 1 madeira e 1 flor.');
    for (const [k, n] of Object.entries(LANTERN_COST)) bag.take(k, n);
    state.lit = nightOf(clock);
    state.lanterns += 1;
    const drawing = drawnBy(state.lanterns);
    rising = { at: state.lanterns, drawing };
    const friends = company();
    for (const a of friends) closer(a, LANTERN_BOND);
    if (drawing) {
      for (const a of animals.list) if (a.adopted) closer(a, SKY_BOND);
      game.addCoins(SKY_COINS);
      events.emit('constelacao', { id: drawing.id });
    }
    const { player, cam } = game;
    player.play('mimo');
    player.yaw = -0.35;
    world.lanterns.launch(player.position);
    // De baixo para cima, virado para o mar, para se ver a lanterna subir.
    cam.reset(player.position, -0.35 + Math.PI);
    cam.pitch = -0.2;
    game.notify(friends.length ? `A tua lanterna leva um nome: ${friends[clock.day % friends.length].name} 🏮` : 'Lá vai ela. Da próxima, traz os teus bichos para verem.');
    events.emit('lanterna', { n: state.lanterns, friends: friends.length });
  }

  /** O desenho que a lanterna número `n` acaba, ou `null`. */
  function drawnBy(n) {
    for (const c of CONSTELLATIONS) if ((n -= c.points.length) <= 0) return n === 0 ? c : null;
    return null;
  }

  /** A lanterna chegou: acende-se a estrela, e às vezes fecha-se um desenho. */
  function arrive({ at, drawing }) {
    world.lanterns.setCount(at);
    if (drawing) game.notify(`As tuas lanternas desenharam uma constelação: ${drawing.name}! +${SKY_COINS} 🪙`);
    else if (at <= STARS) game.notify('A tua lanterna ficou lá em cima. É mais uma estrela ✨');
  }

  /** Os recantos com uma só coisa para fazer. */
  function nook(pos) {
    if (Math.hypot(lanternas.x - pos.x, lanternas.z - pos.z) < 3.4) {
      if (!isNight(clock)) return [{ id: 'lanterna', label: 'Ver as lanternas', icon: '🏮', run: () => game.notify('Lançam-se depois de escurecer, uma por noite. Cada uma fica no céu como estrela.') }];
      return state.lit === nightOf(clock) ? [] : [{ id: 'lanterna', label: 'Lançar uma lanterna', icon: '🏮', run: launch }];
    }
    if (Math.hypot(barco.x - pos.x, barco.z - pos.z) < 4) return state.done.barco === clock.day ? [] : [{ id: 'barco', label: 'Ver o que o mar trouxe', icon: '🌊', run: comb }];
    for (const [id, place, r, label, icon] of [
      ['fogueira', fogueira, 1.4, 'Sentar à fogueira', '🔥'],
      ['termas', termas, 2.6, 'Entrar na água quente', '♨️'],
      ['baloico', baloico, 1.6, 'Andar de baloiço', '🌸'],
    ]) {
      const seat = nearest(place.seats, pos, r);
      if (seat) return [{ id, label, icon, run: () => sit(id, seat) }];
    }
    return [];
  }

  return {
    get flying() {
      return flight.active;
    },
    get ground() {
      return flight.ground;
    },
    /** Bichos por conhecer, vistos do balão. */
    get sights() {
      return flight.sights;
    },
    get dancing() {
      return dance.active;
    },
    update(dt) {
      lookUp();
      follow();
      turnSeason();
      dance.update(dt);
      flight.update(dt);
      homes.update(dt);
      if (rest && !game.player.seat) leave();
      if (rest) {
        rest.t += dt;
        if (rest.id === 'baloico') ride(dt);
        if (rest.id === 'termas' && rest.t > BATH.seconds) enjoy('termas', BATH, { sono: 40, carinho: 15 }, 'Que banho quentinho! Os teus bichos ficaram como novos. ♨️');
        if (rest.id === 'baloico' && rest.t > RIDE.seconds) enjoy('baloico', RIDE, { diversao: 30 }, 'Tão alto! Os teus bichos não tiraram os olhos de ti. 🌸');
      }
      if (!rising || world.lanterns.flying) return;
      arrive(rising);
      rising = null;
    },
    actions(pos) {
      if (dance.active) return dance.actions(pos);
      if (flight.active) return flight.actions(pos);
      const bush = world.roses.bushes.find((it) => Math.hypot(it.x - pos.x, it.z - pos.z) < 1.7);
      if (bush) return rose(bush);
      if (Math.hypot(pedras.x - pos.x, pedras.z - pos.z) < pedras.r + 1.5) {
        const near = nearest(world.stones.list, pos, 1.5);
        if (near) return stone(near);
      }
      if (Math.hypot(world.pumpkin.x - pos.x, world.pumpkin.z - pos.z) < 2.7) return pumpkin();
      // Na ilha de outra pessoa fica-se a gozar os sítios, sem mexer no que é dela.
      if (game.visit) return nook(pos).filter((a) => ['fogueira', 'termas', 'baloico'].includes(a.id));
      if (rainbow.end.here && Math.hypot(rainbow.end.x - pos.x, rainbow.end.z - pos.z) < 2) return [{ id: 'arcoiris', label: 'Abrir o cesto do arco-íris', icon: '🌈', run: treasure }];
      return [...dance.actions(pos), ...flight.actions(pos), ...homes.actions(pos), ...wish(pos), ...seasonal(pos), ...nook(pos)];
    },
    homeOf: homes.homeOf,
    bedOf: homes.bedOf,
    /** O que se faz já sentado. */
    seated() {
      if (rest?.id === 'baloico' && rest.high < RIDE.most) return [{ id: 'balancar', label: 'Mais alto!', icon: '🌸', run: () => (rest.high = Math.min(RIDE.most, rest.high + 0.16)) }];
      if (rest?.id !== 'fogueira' || !isNight(clock) || state.night === nightOf(clock)) return [];
      return [{ id: 'historia', label: 'Ouvir a história desta noite', icon: '📖', run: tell }];
    },
    /** O que há hoje para fazer na ilha: `{ icon, text, place, done, later }`; `later` diz quando se pode. */
    agenda() {
      const { places } = world;
      const today = (id) => state.done[id] === clock.day;
      const night = isNight(clock);
      const tonight = nightOf(clock);
      const dry = world.roses.bushes.filter((b) => state.watered[b.species] !== clock.day && animals.list.some((a) => a.adopted && a.species === b.species));
      const { built, eggs } = state.season;
      const building = (site, what, icon) => ({ icon, text: built === STAGES ? `Está pronto ${what}` : `Construir ${what} (${built}/${STAGES})`, place: { x: site.x, z: site.z, r: 2 }, done: built === STAGES || today('obra') });
      const season = {
        primavera: () => ({ icon: '🥚', text: `Procurar ovos de lã (${eggs.length}/${EGGS})`, place: festivals.eggs.find((e) => !e.found), done: eggs.length === EGGS }),
        verao: () => building(festivals.castle, 'o castelo de areia', '🏰'),
        outono: () => ({ icon: '🍂', text: 'Saltar para o monte de folhas', place: { ...festivals.leaves, r: 1 }, done: today('folhas') }),
        inverno: () => building(festivals.igloo, 'o iglu', '❄️'),
      }[world.season.id]();
      const list = [
        season,
        { icon: '🌹', text: 'Tratar das roseiras', place: places.roseiral, done: !dry.length },
        { icon: '🥤', text: 'Lanchar um batido com os bichos', place: places.cafe, done: state.snack === clock.day },
        { icon: '🌊', text: 'Ver o que o mar trouxe', place: barco, done: today('barco') },
        { icon: '💎', text: 'Apanhar um cristal e pedir um desejo', place: places.gruta, done: save.crystalDay === clock.day && save.wishDay === clock.day },
        { icon: '♨️', text: 'Tomar banho nas termas', place: termas, done: today('termas') },
        { icon: '🌸', text: 'Andar de baloiço', place: baloico, done: today('baloico') },
        { icon: '🎃', text: state.pumpkin === PUMPKIN.days ? 'Colher a abóbora gigante' : 'Regar a abóbora gigante', place: { x: world.pumpkin.x, z: world.pumpkin.z, r: 1.5 }, done: today('abobora') },
        { icon: '🪩', text: 'Dançar na pista com os bichos', place: places.pista, done: today('pista') },
        { icon: '🎈', text: 'Dar uma volta de balão', place: { x: world.balloon.position.x, z: world.balloon.position.z, r: 2 }, done: today('balao') },
        { icon: '🔥', text: 'Ouvir uma história à fogueira', place: fogueira, done: state.night === tonight, later: !night && 'à noite' },
        { icon: '🏮', text: 'Lançar uma lanterna', place: lanternas, done: state.lit === tonight, later: !night && 'à noite' },
        { icon: '🎬', text: 'Ver o filme ao luar', place: places.cinema, done: save.film === clock.day, later: !night && 'à noite' },
      ];
      if (homes.left() !== null) list.push({ icon: '🏡', text: homes.left() ? `Bater às portas das casinhas (faltam ${homes.left()})` : 'Bater às portas das casinhas', place: homes.next(game.player.position) ?? places.casa, done: !homes.left() });
      if (world.weather.stars > 0.3) list.unshift({ icon: '🌠', text: 'Pedir um desejo às estrelas', place: lanternas, done: state.done.estrelas === tonight });
      if (landed) list.unshift({ icon: '🌈', text: 'Procurar a ponta do arco-íris', place: rainbow.end, done: today('arcoiris') });
      return list.map((it) => ({ later: false, ...it, place: { r: 1, ...it.place } }));
    },
    /** As histórias já ouvidas, para reler no diário. */
    tales: () => FIRESIDE.filter((t) => state.tales.includes(t.id)),
    get hadSnack() {
      return state.snack === clock.day;
    },
    /** Cada espécie que vive contigo e o batido preferido dela, se já o descobriste. */
    tastes: () => [...new Set(animals.list.filter((a) => a.adopted).map((a) => a.species))].map((species) => ({ species, shake: SHAKES.find((s) => s.id === state.tastes[species]) ?? null })),
    /** Um lanche por dia, para ti e para os bichos que vieram contigo. */
    drink(shake) {
      if (state.snack === clock.day || !canMake(bag, shake)) return false;
      for (const [k, n] of Object.entries(shake.cost)) bag.take(k, n);
      state.snack = clock.day;
      const friends = company();
      const found = [];
      for (const a of friends) {
        const loved = FAVOURITES[a.species] === shake.id;
        animals.fetch(a, 1.3);
        closer(a, loved ? FAVOURITE_BOND : SHAKE_BOND);
        comfort(a, 'fome', 30);
        comfort(a, 'diversao', 15);
        if (!loved) continue;
        animals.effects.burst('coracao', a.body.above(), 8, { spread: 0.35 });
        if (state.tastes[a.species]) continue;
        state.tastes[a.species] = shake.id;
        found.push(a.name);
      }
      if (found.length) game.notify(`${shake.icon} Descobriste o batido preferido: ${found.join(', ')} ❤️`);
      else if (friends.length) game.notify(`${shake.icon} Soube bem a todos! Amanhã provam outro?`);
      else game.notify(`${shake.icon} Que bom! Com os teus bichos ao lado sabia ainda melhor.`);
      events.emit('batido', { id: shake.id, friends: friends.length });
      return true;
    },
  };
}
