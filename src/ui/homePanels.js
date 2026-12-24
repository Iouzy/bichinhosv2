import { DECOR } from '../items/decor.js';
import { CHANNELS } from '../items/household.js';
import { ITEMS } from '../items/items.js';
import { progress } from '../items/ladders.js';
import { canMake } from '../items/recipes.js';
import { button, el } from './dom.js';

const COLD = ['baga', 'peixe', 'cenoura', 'cogumelo', 'maca', 'milho', 'biscoito', 'racao'];

const row = (icon, name, text, verb, run, able = true) => el('li', {},
  el('span.grande', {}, icon), el('span.nome', {}, el('b', {}, name), el('small', {}, text)),
  button(verb, run, 'botao', { disabled: !able, 'aria-label': `${verb} ${name}` }));

/** Os painéis dos móveis da casa: cada um recebe o Hud e o tipo do móvel. */

/** Quanto falta para o objeto seguinte. */
function next({ game }, type) {
  const p = progress(game.save, type);
  if (!p) return el('p', {}, 'Não há melhor do que este na ilha.');
  const { icon, name } = DECOR[p.next];
  return el('p.festa', {}, p.done ? `${icon} ${name}: já podes ter! Está em Construir, na mobília.` : `${icon} A seguir, ${name.toLowerCase()}: ${game.household.tally(p)}.`);
}

function choose(hud, type, verb, run) {
  const list = hud.game.household.dishes();
  return [next(hud, type), list.length
    ? el('ul.lista', {}, list.map(([k, n]) => row(ITEMS[k].icon, ITEMS[k].name, `Tens ${n}`, verb, () => {
      hud.closePanel();
      run(k);
    })))
    : el('p', {}, 'Primeiro cozinha qualquer coisa no fogão.')];
}

export const HOME_PANELS = {
  cozinha(hud, type) {
    const { household, bag } = hud.game;
    const batch = DECOR[type].batch;
    return [DECOR[type].name, [next(hud, type), el('ul.lista', {}, household.recipes(type).map((r) => hud.craftRow({
      icon: r.locked ? '🔒' : ITEMS[r.id].icon,
      name: `${ITEMS[r.id].name}${r.n * batch > 1 ? ` × ${r.n * batch}` : ''}`,
      text: r.locked ? (r.level === 2 ? 'Precisa de um forno' : 'Precisa de um fogão grande') : r.text,
      cost: r.cost,
      verb: 'Cozinhar',
      able: !r.locked && canMake(bag, r),
      run: () => {
        household.cook(type, r);
        hud.refresh();
      },
    })))]];
  },

  frigorifico(hud, type) {
    const { household, bag, save } = hud.game;
    const { shelves } = DECOR[type];
    const n = household.stored();
    const move = (fn) => () => {
      fn();
      hud.refresh();
    };
    return [DECOR[type].name, [
      next(hud, type),
      el('h3', {}, `Lá dentro (${n}/${shelves})`),
      n ? el('ul.lista', {}, Object.entries(save.fridge).map(([k, c]) => row(ITEMS[k].icon, ITEMS[k].name, `${c}`, 'Tirar', move(() => household.take(k))))) : el('p', {}, 'Está vazio, só com a luz.'),
      el('h3', {}, 'Na mochila'),
      el('ul.lista', {}, bag.entries().filter(([k]) => ITEMS[k].dish || COLD.includes(k)).map(([k, c]) => row(ITEMS[k].icon, ITEMS[k].name, `${c}`, 'Guardar', move(() => household.put(type, k)), n < shelves))),
    ]];
  },

  aquecer: (hud, type) => [DECOR[type].name, choose(hud, type, 'Aquecer', (k) => hud.game.household.warm(type, k))],
  refeicao: (hud, type) => ['Pôr a mesa', choose(hud, type, 'Servir', (k) => hud.game.household.serve(type, k))],

  canais: (hud, type) => ['O que está a dar', [next(hud, type), el('ul.lista', {}, CHANNELS.map((c, i) => {
    const off = i >= DECOR[type].channels;
    return row(off ? '🔒' : c.icon, c.name, off ? 'Esta antena não apanha' : c.text, 'Ver', () => {
      hud.closePanel();
      hud.game.household.watch(type, c);
    }, !off);
  }))]],
};
