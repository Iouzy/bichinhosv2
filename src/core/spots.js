import { canMake } from '../items/recipes.js';
import { FIRESIDE } from '../quests/fireside.js';
import { CONSTELLATIONS, STARS } from '../world/lanterns.js';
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
const SIDE = 1.9;
const NIGHT = { from: 19.5, to: 5 };

const isNight = ({ hour }) => hour >= NIGHT.from || hour < NIGHT.to;
/** A noite que começa num dia acaba na madrugada do seguinte, e é a mesma. */
const nightOf = ({ hour, day }) => (hour < NIGHT.to ? day - 1 : day);

/** O que se faz com os bichos na fogueira, no café, no jardim de rosas e no miradouro das lanternas. */
export function createSpots(game) {
  const { save, bag, clock, animals, events, world } = game;
  const state = (save.spots = { tales: [], night: null, snack: null, tastes: {}, roses: {}, watered: {}, lanterns: 0, lit: null, ...save.spots });
  for (const [species, stage] of Object.entries(state.roses)) world.roses.grow(species, stage, true);
  world.lanterns.setCount(state.lanterns);
  let rising = null; // a lanterna que ainda vai a caminho do céu
  const { seats } = world.places.fogueira;
  let atFire = false;

  const company = () => animals.list.filter((a) => a.adopted && a.state.follow);
  const closer = (animal, n) => (animal.state.bond = Math.min(100, animal.state.bond + n));
  const comfort = (animal, need, n) => (animal.state.needs[need] = Math.min(100, animal.state.needs[need] + n));

  function sit(seat) {
    game.player.sit({ ...seat, seat: { y: seat.y, z: 0 } });
    game.cam.reset(game.player.position, seat.yaw + SIDE); // de lado, para se verem o lume, tu e os bichos
    for (const a of company()) animals.fetch(a, 1.3);
    atFire = true;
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

  return {
    update() {
      if (!rising || world.lanterns.flying) return;
      arrive(rising);
      rising = null;
    },
    actions(pos) {
      const bush = world.roses.bushes.find((it) => Math.hypot(it.x - pos.x, it.z - pos.z) < 1.7);
      if (bush) return rose(bush);
      const { lanternas } = world.places;
      if (Math.hypot(lanternas.x - pos.x, lanternas.z - pos.z) < 3.4) {
        if (!isNight(clock)) return [{ id: 'lanterna', label: 'Ver as lanternas', icon: '🏮', run: () => game.notify('Lançam-se depois de escurecer, uma por noite. Cada uma fica no céu como estrela.') }];
        return state.lit === nightOf(clock) ? [] : [{ id: 'lanterna', label: 'Lançar uma lanterna', icon: '🏮', run: launch }];
      }
      const seat = seats.find((s) => Math.hypot(s.x - pos.x, s.z - pos.z) < 1.4);
      return seat ? [{ id: 'fogueira', label: 'Sentar à fogueira', icon: '🔥', run: () => sit(seat) }] : [];
    },
    /** O que se faz já sentado à fogueira. */
    seated() {
      atFire &&= !!game.player.seat && seats.some((s) => Math.hypot(s.x - game.player.position.x, s.z - game.player.position.z) < 0.5);
      if (!atFire || !isNight(clock) || state.night === nightOf(clock)) return [];
      return [{ id: 'historia', label: 'Ouvir a história desta noite', icon: '📖', run: tell }];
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
