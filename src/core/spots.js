import { canMake } from '../items/recipes.js';
import { FIRESIDE } from '../quests/fireside.js';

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
const SIDE = 1.9;
const NIGHT = { from: 19.5, to: 5 };

const isNight = ({ hour }) => hour >= NIGHT.from || hour < NIGHT.to;
/** A noite que começa num dia acaba na madrugada do seguinte, e é a mesma. */
const nightOf = ({ hour, day }) => (hour < NIGHT.to ? day - 1 : day);

/** O que se faz com os bichos na Fogueira da Praia e no Café da Maré. */
export function createSpots(game) {
  const { save, bag, clock, animals, events } = game;
  const state = (save.spots ??= { tales: [], night: null, snack: null, tastes: {} });
  const { seats } = game.world.places.fogueira;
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

  return {
    actions(pos) {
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
