import { EDGES, FLOORS, WALLS } from '../build/plan.js';
import { TOOLS } from '../build/builder.js';
import { DECOR } from '../items/decor.js';
import { ITEMS } from '../items/items.js';
import { tally } from '../items/household.js';
import { missing } from '../items/ladders.js';
import { button, el } from './dom.js';

const COLORS = ['#fff6e6', '#fbeed6', '#f2b5bd', '#d9798e', '#b8323c', '#f2545b', '#e8743b', '#ffb627', '#c98a4b', '#8a5a3c', '#4f9a52', '#9ed8c6', '#2f8f95', '#8fc0dc', '#3f7fa8', '#27476e', '#a99bff', '#7b5ea7', '#b9aea6', '#4b4654'];
const ROOMS = { guardado: 'Guardado', cozinha: 'Cozinha', banho: 'Casa de banho', quarto: 'Quarto', sala: 'Sala', resto: 'Enfeites', rua: 'Lá fora' };
const roomOf = (d) => (d.room ?? (d.home ? 'resto' : 'rua'));

/** Os comandos de quem está a construir. */
export class BuildBar {
  constructor(game) {
    this.game = game;
    this.room = 'cozinha';
    this.part = 'dentro';
    this.node = el('section.obra', { hidden: true, 'aria-label': 'Construir' });
    for (const e of ['obra', 'obra:abriu', 'obra:fechou', 'decor:pos', 'casa:desbloqueou']) game.events.on(e, () => this.draw());
  }

  /** O que é posto agora, para o painel mudar quando a peça na mão muda. */
  update() {
    const { held } = this.game.decor;
    const now = this.game.builder.active ? `${held?.type}|${held?.ok}` : '';
    if (now === this.last) return;
    this.last = now;
    this.draw();
  }

  draw() {
    const { builder, decor } = this.game;
    this.node.hidden = !builder.active;
    this.node.parentElement?.classList.toggle('construir', builder.active);
    if (!builder.active) return;
    const { state } = builder;
    const scroll = this.node.querySelector('.catalogo')?.scrollLeft ?? 0;
    const act = (fn) => () => {
      fn();
      this.draw();
    };
    const round = (icon, label, fn, extra = {}) => button(icon, act(fn), 'redondo', { title: label, 'aria-label': label, ...extra });
    const views = { baixo: ['Paredes baixas', 'alto'], alto: ['Paredes altas', 'teto'], teto: ['Com telhado', 'baixo'] };
    this.node.replaceChildren(
      el('div.obra-topo', {},
        el('p.obra-dica', {}, TOOLS[state.tool].text),
        el('div.obra-camara', {},
          round('↩️', 'Desfazer', builder.undo, { disabled: !builder.canUndo }),
          round('↪️', 'Refazer', builder.redo, { disabled: !builder.canRedo }),
          round('🔄', 'Rodar a vista', () => builder.turn(1)),
          round({ baixo: '⬇️', alto: '🧱', teto: '⛺' }[state.view], `Vista: ${views[state.view][0]}`, () => (state.view = views[state.view][1])),
          button('Pronto', () => builder.close(), 'principal'))),
      el('div.obra-baixo', {},
        el('div.obra-opcoes', {}, this.options(state, decor, act)),
        el('nav.obra-pecas', { 'aria-label': 'Ferramentas' }, Object.entries(TOOLS).map(([id, t]) => button([el('span.simbolo', {}, t.icon), t.name], act(() => builder.use(id)), id === state.tool ? 'ferramenta.escolhido' : 'ferramenta', { 'aria-pressed': String(id === state.tool) })))),
    );
    const shelf = this.node.querySelector('.catalogo');
    if (shelf) shelf.scrollLeft = scroll;
  }

  options(state, decor, act) {
    const { tool, finish } = state;
    if (tool === 'mobilia') return this.furniture(decor, act);
    const chip = (label, on, fn, extra) => button(label, act(fn), on ? 'botao.escolhido' : 'botao', { 'aria-pressed': String(on), ...extra });
    const colors = (it) => el('div.obra-cores', {}, COLORS.map((c) => button('', act(() => (it.c = c)), c === it.c ? 'cor.escolhido' : 'cor', { style: `background:${c}`, 'aria-label': `Cor ${c}`, 'aria-pressed': String(c === it.c) })),
      el('input.cor', { type: 'color', value: it.c, 'aria-label': 'Outra cor', onchange: (e) => act(() => (it.c = e.target.value))() }));
    const patterns = (it, list, key = 'p') => el('div.obra-linha', {}, Object.entries(list).map(([p, name]) => chip(name, it[key] === p, () => (it[key] = p))));
    const kinds = TOOLS[tool].kinds;
    const kind = state.kind[tool];
    const out = [];
    if (tool === 'apagar') return el('div.obra-linha', {}, Object.entries({ tudo: 'Tudo', paredes: 'Paredes', chao: 'Chão', telhado: 'Telhado' }).map(([k, name]) => chip(name, k === kind, () => (state.kind.apagar = k))));
    if (tool === 'lareira') return el('p', {}, 'Outro toque na lareira roda-a.');
    if (kinds) out.push(el('div.obra-linha', {}, kinds.map((k) => chip(`${EDGES[k].icon} ${EDGES[k].name}`, k === kind, () => (state.kind[tool] = k)))));
    if (tool === 'quintal') out.push(colors(finish[kind === 'portao' ? 'vedacao' : kind]));
    if (tool === 'chao') out.push(patterns(finish.chao, FLOORS), colors(finish.chao));
    if (tool === 'telhado') out.push(colors(finish.telhado));
    if (tool === 'parede' || tool === 'divisao') {
      const parts = { dentro: 'Por dentro', fora: 'Por fora', ...(tool === 'divisao' ? { chao: 'Chão', telhado: 'Telhado' } : { porta: 'Porta' }) };
      if (!parts[this.part]) this.part = 'dentro';
      const it = finish[this.part];
      out.push(el('div.obra-linha', {}, Object.entries(parts).map(([k, name]) => chip(name, k === this.part, () => (this.part = k)))));
      if (it.p) out.push(patterns(it, this.part === 'chao' ? FLOORS : WALLS));
      out.push(colors(it));
    }
    if (tool === 'pintar') {
      out.push(el('div.obra-linha', {}, chip('A divisão toda', state.whole, () => (state.whole = true)), chip('Só onde toco', !state.whole, () => (state.whole = false))));
      out.push(patterns(finish.pintar, WALLS), patterns(finish.pintar, FLOORS, 'floor'), colors(finish.pintar));
    }
    return out;
  }

  furniture(decor, act) {
    const { save, bag } = this.game;
    const { held } = decor;
    if (held) {
      return el('div.obra-linha', {}, el('p', {}, held.ok ? held.name : `${held.name}: aqui não cabe`),
        button('📍 Pôr aqui', act(() => decor.confirm()), 'principal', { disabled: !held.ok }),
        button('🔄 Rodar', act(() => decor.turn()), 'botao'),
        held.moving && button('🎒 Guardar', act(() => decor.store()), 'botao'),
        button('Cancelar', act(() => decor.cancel()), 'botao'));
    }
    const stored = Object.keys(save.gifts).filter((t) => DECOR[t]);
    if (this.room === 'guardado' && !stored.length) this.room = 'cozinha';
    const types = this.room === 'guardado' ? stored : Object.keys(DECOR).filter((t) => !DECOR[t].gift && roomOf(DECOR[t]) === this.room);
    const card = (type) => {
      const d = DECOR[type];
      const gift = this.room === 'guardado';
      const lock = !gift && missing(save, type);
      const price = Object.entries(d.cost).map(([k, n]) => (k === 'moedas' ? `🪙 ${n}` : `${ITEMS[k].icon} ${bag.count(k)}/${n}`)).join(' ');
      return el('li', {}, button([
        el('span.simbolo', {}, lock ? '🔒' : d.icon), el('b', {}, d.name),
        el('small', {}, lock ? `No teu ${DECOR[lock.from].name.toLowerCase()}: ${tally(lock)}` : d.text),
        el('span', {}, gift ? (save.gifts[type] > 1 ? `Tens ${save.gifts[type]}` : 'É teu') : lock ? '' : price),
      ], act(() => decor.begin(type, 0, false, gift)), lock ? 'peca.fechada' : 'peca', { disabled: !gift && !decor.canPay(type) }));
    };
    return [
      el('div.obra-linha', {}, el('b.obra-moedas', {}, `🪙 ${save.coins}`), Object.entries(ROOMS).filter(([id]) => id !== 'guardado' || stored.length).map(([id, name]) => button(name, act(() => (this.room = id)), id === this.room ? 'botao.escolhido' : 'botao', { 'aria-pressed': String(id === this.room) }))),
      el('ul.catalogo', {}, types.map(card)),
    ];
  }
}
