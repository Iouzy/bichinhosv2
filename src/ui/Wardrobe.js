import { CHOICES, CLOTH_COLORS, PATTERNED, PATTERNS, PRESETS, STYLES, SHAPES, SLOTS, TINTS, TOGGLES, normalizeLook, randomLook } from '../player/look.js';
import { button, el } from './dom.js';
import { createPortraits } from './portraits.js';

const TABS = {
  corpo: { name: 'Corpo', icon: '🧍', parts: ['presets', 'skin', ...Object.keys(SHAPES)] },
  cara: { name: 'Cara', icon: '🙂', parts: ['eyes', 'eyeColor', 'lashes', 'brows', 'mouth', 'lipstick', 'lips', 'cheeks', 'freckles', 'beard'] },
  cabelo: { name: 'Cabelo', icon: '💇', parts: ['hairStyle', 'fringe', 'hair'] },
  roupa: { name: 'Roupa', icon: '👕', parts: ['top', 'bottom', 'coat'] },
  vestidos: { name: 'Vestidos', icon: '👗', parts: ['dress'] },
  sapatos: { name: 'Calçado', icon: '👠', parts: ['shoes', 'socks'] },
  chapeus: { name: 'Chapéus', icon: '🎩', parts: ['hat'] },
  vintage: { name: 'Vintage', icon: '📼', parts: ['styles'] },
  extras: { name: 'Extras', icon: '👓', parts: ['glasses', 'ears', 'neck', 'bag', 'gloves', 'back'] },
  conjuntos: { name: 'Conjuntos', icon: '💾', parts: ['outfits'] },
};
const CLOSE_UP = new Set(['cara', 'cabelo', 'chapeus']); // separadores em que a câmara vai à cara
export const MAX_OUTFITS = 12;

/** O guarda-roupa: muda-se uma coisa e vê-se logo na personagem. */
export class Wardrobe {
  constructor(game, onDone, tab = 'corpo') {
    this.game = game;
    this.onDone = onDone;
    this.look = normalizeLook(game.save.look);
    this.tab = tab;
    this.past = [];
    this.portraits = createPortraits(game);
    this.body = el('div.pecas');
    this.tabs = el('div.separadores', { role: 'tablist' });
    this.undo = button('Desfazer', () => {
      this.look = this.past.pop();
      this.show();
    });
    this.node = el('div.aspeto', {}, this.tabs, this.body, el('footer', {},
      this.undo,
      button('Surpresa', () => this.set(randomLook())),
      button('Pronto', onDone, 'principal'),
    ));
    this.show();
  }

  get closeUp() {
    return CLOSE_UP.has(this.tab);
  }

  /** `quiet` não refaz os botões (para barras e seletores que se estão a arrastar). */
  set(changes, { quiet = false, remember = true } = {}) {
    if (remember) {
      this.past.push(this.look);
      if (this.past.length > 40) this.past.shift();
    }
    this.look = { ...this.look, ...changes };
    if (quiet) {
      this.game.player.setLook(this.look);
      this.undo.disabled = false;
    } else this.show();
  }

  show() {
    this.game.player.setLook(this.look);
    this.undo.disabled = !this.past.length;
    this.tabs.replaceChildren(...Object.entries(TABS).map(([id, t]) => button([el('span', { 'aria-hidden': 'true' }, t.icon), t.name], () => {
      this.tab = id;
      this.show();
      this.body.scrollTop = 0;
      if (id === 'roupa' || id === 'vestidos') this.game.player.play('vaidade');
    }, id === this.tab ? 'separador.escolhido' : 'separador', { role: 'tab', 'aria-selected': String(id === this.tab) })));
    const top = this.body.scrollTop;
    this.body.replaceChildren(...TABS[this.tab].parts.flatMap((id) => this.part(id)));
    this.body.scrollTop = top;
    this.tabs.querySelector('.escolhido').scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  group(title, ...kids) {
    return el('fieldset', {}, el('legend', {}, title), ...kids);
  }

  picks(options, current, choose) {
    return Object.entries(options).map(([id, name]) => button(name, () => choose(id), id === current ? 'botao.escolhido' : 'botao', { 'aria-pressed': String(id === current) }));
  }

  colors(label, list, current, choose) {
    let first = true;
    const free = el('input.cor', { type: 'color', value: current, 'aria-label': `${label}: outra cor`, title: 'Outra cor', oninput: () => {
      choose(free.value, { quiet: true, remember: first });
      first = false;
    } });
    return [
      ...list.map((c) => button('', () => choose(c), c === current ? 'cor.escolhido' : 'cor', { style: `background:${c}`, 'aria-label': `${label} ${c}`, 'aria-pressed': String(c === current) })),
      el('span.livre', {}, free),
    ];
  }

  part(id) {
    const { look } = this;
    if (id === 'presets') return this.group('Começar por', ...Object.values(PRESETS).map((p) => button(p.name, () => this.set(p.look))));
    if (id === 'styles') return [el('p', {}, 'Conjuntos com ar de outros tempos. Veste um e muda o que quiseres nos outros separadores.'), el('div.montra', {}, Object.values(STYLES).map((s) => button([this.portraits.of(normalizeLook({ ...look, ...s.look })), `${s.icon} ${s.name}`], () => {
      this.set(s.look);
      this.game.player.play('vaidade');
    }, 'vestuario')))];
    if (id === 'outfits') return this.outfits();
    if (SHAPES[id]) {
      let first = true;
      const range = el('input', { type: 'range', min: 0, max: 1, step: 0.02, value: look[id], 'aria-label': SHAPES[id].name, oninput: () => {
        this.set({ [id]: Number(range.value) }, { quiet: true, remember: first });
        first = false;
      }, onchange: () => (first = true) });
      return el('label.barra', {}, SHAPES[id].name, range);
    }
    if (TOGGLES[id]) return this.group(TOGGLES[id], ...this.picks({ sim: 'Sim', nao: 'Não' }, look[id] ? 'sim' : 'nao', (v) => this.set({ [id]: v === 'sim' })));
    if (id === 'lips' && !look.lipstick) return [];
    if (TINTS[id]) return this.group(TINTS[id].name, ...this.colors(TINTS[id].name, TINTS[id].colors, look[id], (c, o) => this.set({ [id]: c }, o)));
    if (CHOICES[id]) return this.group(CHOICES[id].name, ...this.picks(CHOICES[id].options, look[id], (v) => this.set({ [id]: v })));
    return this.slot(id);
  }

  slot(id) {
    const { look } = this;
    const { name, options } = SLOTS[id];
    const change = (changes, o) => this.set({ [id]: { ...this.look[id], ...changes } }, o);
    const wearing = (v) => {
      // Escolher uma blusa ou umas calças despe o vestido que as tapava
      const off = (id === 'top' || id === 'bottom') && !['nenhum', 'jardineiras'].includes(look.dress.id) ? { dress: { ...look.dress, id: 'nenhum' } } : {};
      this.set({ ...off, [id]: { ...look[id], id: v } });
    };
    const out = [this.group(name, ...this.picks(options, look[id].id, wearing))];
    if (look[id].id === 'nenhum' || look[id].id === 'descalco') return out;
    out.push(this.group('Cor', ...this.colors(`${name}, cor`, CLOTH_COLORS, look[id].color, (c, o) => change({ color: c }, o))));
    if (PATTERNED.includes(id)) out.push(this.group('Padrão', ...this.picks(PATTERNS, look[id].pattern, (v) => change({ pattern: v }))));
    out.push(this.group('Segunda cor', ...this.colors(`${name}, segunda cor`, CLOTH_COLORS, look[id].color2, (c, o) => change({ color2: c }, o))));
    return out;
  }

  outfits() {
    const list = (this.game.save.outfits ??= []);
    return [
      el('p', {}, 'Guarda o que tens vestido e volta a vesti-lo quando quiseres.'),
      list.length > 0 && el('div.montra', {}, list.map((look, i) => el('div.conjunto', {},
        button([this.portraits.of(normalizeLook(look)), look.from ? `De ${look.from}` : `Conjunto ${i + 1}`], () => this.set(normalizeLook(look)), 'vestuario'),
        button('✕', () => {
          list.splice(i, 1);
          this.show();
        }, 'fechar', { 'aria-label': `Apagar o conjunto ${i + 1}` })))),
      button('Guardar este conjunto', () => {
        list.push(this.look);
        this.show();
      }, 'principal', { disabled: list.length >= MAX_OUTFITS }),
    ].filter(Boolean);
  }
}
