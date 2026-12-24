import { ITEMS } from '../items/items.js';
import { FRIEND_MAX } from '../people/neighbours.js';
import { DECOR } from '../items/decor.js';
import { FISH } from '../items/fish.js';
import { button, el } from './dom.js';
import { drawMap } from './map.js';
import { Wardrobe } from './Wardrobe.js';

const meter = (value, label) => el('div.fio', { role: 'meter', 'aria-label': label, 'aria-valuenow': Math.round(value), 'aria-valuemin': 0, 'aria-valuemax': 100 }, el('i', { style: `width:${value}%` }));

export class Hud {
  constructor(root, game) {
    this.game = game;
    this.panel = null;
    this.actionKey = '';
    this.petKey = '';
    this.toasts = [];
    this.slow = 0;

    this.clock = el('div.relogio');
    this.coins = el('div.moedas');
    this.wool = el('div.las', { role: 'img' });
    this.quest = el('section.missao', { 'aria-live': 'polite' });
    this.pet = el('section.bicho', { hidden: true });
    this.actionsBox = el('div.acoes');
    this.toastBox = el('div.avisos', { role: 'status', 'aria-live': 'polite' });
    this.bubble = el('div.balao', { hidden: true });
    this.speech = null; // { animal, left }
    this.stick = el('div.manipulo', { hidden: true }, el('i'));
    this.overlay = el('div.janela', { hidden: true, onclick: (e) => e.target === this.overlay && !this.wardrobe && this.closePanel() });
    this.night = el('div.noite', { hidden: true }, 'Boa noite');
    const open = (id, icon, label, key) => button(icon, () => this.openPanel(id), 'redondo', { title: `${label} (${key})`, 'aria-label': label });
    root.append(
      el('header.topo', {}, el('div.placa', {}, this.clock, this.coins, this.wool), this.quest),
      el('nav.menu', {}, open('mochila', '🎒', 'Mochila', 'B'), open('oficina', '🔨', 'Oficina', 'C'), open('diario', '📖', 'Diário', 'J'), open('mapa', '🗺️', 'Mapa', 'M'), open('aspeto', '👕', 'Guarda-roupa', 'G'), open('opcoes', '⚙️', 'Opções', 'Esc fecha')),
      this.pet, this.actionsBox, this.toastBox, this.bubble, this.stick, this.overlay, this.night,
    );

    game.events.on('animal:falou', ({ animal, text }) => this.say(animal, text));
    game.events.on('aviso', ({ text }) => this.toast(text));
    game.events.on('item:apanhado', ({ kind, n }) => this.toast(`${ITEMS[kind].icon} +${n} ${ITEMS[kind].name.toLowerCase()}`));
    game.events.on('horta:colheu', () => this.toast('🥕 +3 cenouras'));
    game.events.on('missao:capitulo', ({ title, reward }) => this.toast(`Capítulo «${title}» completo! +${reward} 🪙`));
    game.events.on('animal:adotado', ({ animal }) => this.openPanel('nome', animal));
  }

  /** Na primeira vez, cria-se a personagem e explica-se como se joga. */
  welcome() {
    const { seen } = this.game.save;
    if (seen.ajuda) return;
    if (!seen.aspeto) {
      seen.aspeto = true;
      this.openPanel('aspeto');
      return;
    }
    seen.ajuda = true;
    this.openPanel('ajuda');
  }

  /** Um balão por cima de um bicho. */
  say(animal, text) {
    this.bubble.textContent = text;
    this.speech = { animal, left: 2.2 + text.length * 0.05 };
  }

  updateSpeech(dt) {
    if (!this.speech) return;
    this.speech.left -= dt;
    const { camera } = this.game;
    const { position } = this.speech.animal;
    const p = position.clone();
    p.y += 1.1;
    const near = p.distanceTo(camera.position) < 22;
    p.project(camera);
    this.bubble.hidden = this.speech.left <= 0 || !near || p.z > 1 || !!this.panel;
    this.bubble.style.transform = `translate(${((p.x + 1) / 2) * innerWidth}px, ${((1 - p.y) / 2) * innerHeight}px) translate(-50%, -100%)`;
    if (this.speech.left <= 0) this.speech = null;
  }

  toast(text) {
    if (this.toasts.some((t) => t.text === text)) return;
    const node = el('p', {}, text);
    this.toastBox.append(node);
    this.toasts.push({ text, node, left: 3.6 });
    if (this.toasts.length > 3) this.toasts.shift().node.remove();
  }

  update(dt) {
    const { game } = this;
    this.updateSpeech(dt);
    for (const t of this.toasts) if ((t.left -= dt) <= 0) t.node.remove();
    this.toasts = this.toasts.filter((t) => t.left > 0);

    const key = game.actions.map((a) => a.id + a.label).join('|');
    if (key !== this.actionKey) {
      this.actionKey = key;
      this.actionsBox.replaceChildren(...game.actions.slice(0, 5).map((a, i) =>
        button([el('span.simbolo', {}, a.icon), a.label, el('kbd', {}, i ? String(i + 1) : 'E')], () => game.doAction(i), a.urgent ? 'acao.urgente' : 'acao')));
    }

    const { stick } = game.input;
    this.stick.hidden = !stick;
    if (stick) {
      this.stick.style.transform = `translate(${stick.x}px, ${stick.y}px)`;
      this.stick.firstChild.style.transform = `translate(${stick.dx * 40}px, ${stick.dy * 40}px)`;
    }

    if ((this.slow -= dt) > 0) return;
    this.slow = 0.2;
    this.clock.textContent = `Dia ${game.clock.day} · ${game.clock.label()}`;
    this.coins.textContent = `🪙 ${game.save.coins}`;
    this.updateQuest();
    this.updatePet();
    this.updateWool();
    if (!game.paused) this.tellStory();
  }

  updateWool() {
    const wool = this.game.quests.wool();
    const n = wool.filter((w) => w.found).length;
    if (n === this.woolCount) return;
    this.woolCount = n;
    this.wool.setAttribute('aria-label', `Pedaços do fio: ${n} de ${wool.length}`);
    this.wool.replaceChildren(...wool.map((w) => el('i', { style: w.found ? `background-color:${w.color}` : '' })));
  }

  /** Abre a página seguinte da história, quando há uma por contar. */
  tellStory() {
    const story = this.game.quests.nextPages();
    if (story) this.openPanel('livro', { ...story, at: 0 });
  }

  updateQuest() {
    const q = this.game.quests.now();
    const wishes = q ? [] : this.game.quests.wishes();
    const key = JSON.stringify([q, wishes]);
    if (key === this.questKey) return;
    this.questKey = key;
    if (q) {
      this.quest.replaceChildren(
        el('h2', {}, q.title),
        el('p', {}, q.text, q.of > 1 ? ` (${q.n}/${q.of})` : ''),
        el('div.pontos', { 'aria-label': `Passo ${q.step + 1} de ${q.steps}` }, Array.from({ length: q.steps }, (_, i) => el(i < q.step ? 'i.feito' : i === q.step ? 'i.agora' : 'i'))),
      );
    } else {
      this.quest.replaceChildren(el('h2', {}, 'Desejos do dia'), ...wishes.map((w) => el(w.had >= w.n ? 'p.cumprido' : 'p', {}, w.text, ` (${w.had}/${w.n})`)));
    }
  }

  updatePet() {
    const { animals, player } = this.game;
    const animal = animals.nearest(player.position, 3.2);
    this.pet.hidden = !animal || !!this.panel;
    if (this.pet.hidden) return;
    const v = animals.view(animal);
    const key = JSON.stringify([animal.id, v]);
    if (key === this.petKey) return;
    this.petKey = key;
    this.pet.replaceChildren(...this.petCard(animal, v));
  }

  petCard(animal, v) {
    if (!animal.adopted) return [el('h3', {}, v.speciesName), el('div.linha', {}, el('span', {}, '🤝 Confiança'), meter(v.trust, 'Confiança'))];
    return [
      el('h3', {}, v.name, el('small', {}, v.stage)),
      el('div.coracoes', { 'aria-label': `Ligação: ${Math.round(v.bond)} em 100` }, Array.from({ length: 5 }, (_, i) => el(v.bond >= (i + 1) * 20 ? 'i.cheio' : 'i', {}, '♥'))),
      ...v.needs.map((n) => el('div.linha', {}, el('span', {}, `${n.icon} ${n.label}`), meter(n.value, n.label))),
    ];
  }

  // ---- Janelas ----

  openPanel(id, data) {
    const { game } = this;
    const [title, body] = this[`panel_${id}`](data);
    this.panel = { id, data };
    game.paused = true;
    game.input.clear();
    const box = el('div.folha', { role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, el('header', {}, el('h2', {}, title), button('✕', () => this.closePanel(), 'fechar', { 'aria-label': 'Fechar' })), el('div.corpo', {}, body));
    this.overlay.replaceChildren(box);
    this.overlay.hidden = false;
    (box.querySelector('[data-foco]') ?? box.querySelector('.fechar')).focus();
  }

  refresh() {
    const top = this.overlay.querySelector('.corpo')?.scrollTop ?? 0;
    this.openPanel(this.panel.id, this.panel.data);
    this.overlay.querySelector('.corpo').scrollTop = top;
  }

  closePanel() {
    if (!this.panel) return;
    const { id } = this.panel;
    this.panel = null;
    this.wardrobe = null;
    this.overlay.hidden = true;
    this.overlay.replaceChildren();
    this.game.paused = false;
    this.game.persist();
    this.game.canvas.focus();
    if (id === 'aspeto') this.game.cam.release();
    if (!this.game.save.seen.ajuda) this.welcome();
  }

  panel_livro(story) {
    const last = story.at === story.pages.length - 1;
    const next = () => {
      if (last) return this.closePanel();
      story.at++;
      this.refresh();
    };
    return [story.title, el('div.livro', {},
      el('p.pagina', {}, story.pages[story.at]),
      el('footer', {}, el('div.pontos', { 'aria-label': `Página ${story.at + 1} de ${story.pages.length}` }, story.pages.map((_, i) => el(i <= story.at ? 'i.feito' : 'i'))), button(last ? 'Vamos a isso' : 'Continuar', next, 'principal', { 'data-foco': '' })),
    )];
  }

  panel_ajuda() {
    const touch = matchMedia('(pointer: coarse)').matches;
    const rows = touch
      ? [['Andar', 'polegar esquerdo'], ['Olhar à volta', 'polegar direito'], ['Aproximar', 'dois dedos'], ['Fazer coisas', 'botões em baixo']]
      : [['Andar', 'WASD ou setas'], ['Correr', 'Shift'], ['Olhar à volta', 'arrastar o rato'], ['Aproximar', 'roda do rato'], ['Fazer coisas', 'E, ou 2, 3, 4…']];
    return ['Como se joga', [
      el('p', {}, 'Segue o fio de lã vermelho: leva-te sempre ao próximo passo da história.'),
      el('dl.teclas', {}, rows.map(([a, b]) => [el('dt', {}, a), el('dd', {}, b)])),
      button('Começar', () => this.closePanel(), 'principal', { 'data-foco': '' }),
    ]];
  }

  panel_mochila() {
    const items = this.game.bag.entries();
    return ['Mochila', items.length
      ? el('ul.grelha', {}, items.map(([k, n]) => el('li', {}, el('span.grande', {}, ITEMS[k].icon), el('b', {}, ITEMS[k].name), el('span', {}, `${n}`))))
      : el('p', {}, 'Ainda está vazia. Há bagas, flores e conchas espalhadas pela ilha.')];
  }

  panel_banca() {
    const { game } = this;
    const sell = game.bag.entries().filter(([k]) => ITEMS[k].price);
    const buy = Object.entries(ITEMS).filter(([, it]) => it.buy);
    const trade = (kind, n) => {
      if (n < 0) {
        if (!game.bag.take(kind, -n)) return;
        game.addCoins(ITEMS[kind].price * -n);
        game.events.emit('item:vendido', { kind, n: -n });
      } else {
        if (game.save.coins < ITEMS[kind].buy) return;
        game.addCoins(-ITEMS[kind].buy);
        game.bag.add(kind, 1);
        game.events.emit('item:comprado', { kind });
      }
      this.refresh();
    };
    const row = ([k, it], extra, ...buttons) => el('li', {}, el('span.grande', {}, it.icon), el('span.nome', {}, el('b', {}, it.name), el('small', {}, extra)), ...buttons);
    return ['Banca da praça', [
      el('p.saldo', {}, `Tens 🪙 ${game.save.coins}`),
      el('h3', {}, 'Comprar'),
      el('ul.lista', {}, buy.map(([k, it]) => row([k, it], `tens ${game.bag.count(k)}`, button(`🪙 ${it.buy}`, () => trade(k, 1), 'botao', { disabled: game.save.coins < it.buy, 'aria-label': `Comprar ${it.name} por ${it.buy}` })))),
      el('h3', {}, 'Vender'),
      sell.length
        ? el('ul.lista', {}, sell.map(([k, n]) => row([k, ITEMS[k]], `tens ${n} · 🪙 ${ITEMS[k].price} cada`, button('Vender 1', () => trade(k, -1)), n > 1 && button('Tudo', () => trade(k, -n)))))
        : el('p', {}, 'Não tens nada para vender. Apanha coisas pela ilha ou vai pescar.'),
    ]];
  }

  panel_oficina() {
    const { decor, bag } = this.game;
    return ['Oficina', [
      el('p', {}, 'Constrói coisas para ti e para os teus bichos, e põe-nas onde quiseres.'),
      el('ul.lista', {}, Object.entries(DECOR).map(([type, d]) => el('li', {},
        el('span.grande', {}, d.icon),
        el('span.nome', {}, el('b', {}, d.name), el('small', {}, d.text), el('span.custo', {}, Object.entries(d.cost).map(([k, n]) => el(bag.count(k) < n ? 'span.falta' : 'span', { title: ITEMS[k].name }, `${ITEMS[k].icon} ${bag.count(k)}/${n}`)))),
        button('Fazer', () => {
          this.closePanel();
          decor.begin(type);
        }, 'botao', { disabled: !decor.canPay(type), 'aria-label': `Fazer ${d.name}` })))),
    ]];
  }

  panel_conversa(n) {
    const { neighbours, bag } = this.game;
    n.line ??= neighbours.talk(n);
    const req = neighbours.request(n);
    const have = req ? bag.count(req.kind) : 0;
    const line = n.line;
    n.line = null;
    return [n.name, [
      el('p.cargo', {}, `${n.role} · amizade ${neighbours.friendship(n.id)}/${FRIEND_MAX}`),
      el('blockquote', {}, line),
      req
        ? el('div.pedido', {},
            el('p', {}, `Hoje dava-me jeito: ${ITEMS[req.kind].icon} ${req.n} × ${ITEMS[req.kind].name.toLowerCase()} (tens ${have}). Dou-te 🪙 ${req.coins}.`),
            button('Entregar', () => {
              if (!neighbours.deliver(n)) return;
              n.line = 'Que maravilha, era mesmo isto! Obrigado.';
              this.refresh();
            }, 'principal', { disabled: have < req.n }))
        : el('p', {}, 'Por hoje está tudo tratado. Volta amanhã.'),
    ]];
  }

  panel_nome(animal) {
    const { animals, events, save } = this.game;
    const input = el('input', { value: '', placeholder: animals.view(animal).speciesName, maxLength: 16, 'aria-label': 'Nome', 'data-foco': '', autocomplete: 'off' });
    const form = el('form.nome-form', { onsubmit: (e) => {
      e.preventDefault();
      const name = input.value.trim();
      if (name) animals.rename(animal, name);
      save.seen.nome = true;
      this.closePanel();
      events.emit('animal:nome', { animal });
    } }, el('p', {}, 'Agora vive contigo. Como se vai chamar?'), input, el('button.principal', { type: 'submit' }, 'É este o nome'));
    return ['Um novo amigo', form];
  }

  panel_diario() {
    const { quests, animals, save: { fish } } = this.game;
    const mine = animals.list.filter((a) => a.adopted);
    return ['Diário', [
      el('h3', {}, 'Os meus bichos'),
      mine.length
        ? el('ul.bichos', {}, mine.map((a) => el('li', {}, ...this.petCard(a, animals.view(a)), button('Mudar o nome', () => this.openPanel('nome', a)))))
        : el('p', {}, 'Ainda nenhum. Dizem que há uma caixa a miar perto de casa.'),
      el('h3', {}, 'Desejos do dia'),
      el('ul.desejos', {}, quests.wishes().map((w) => el(w.had >= w.n ? 'li.cumprido' : 'li', {}, `${w.text} (${w.had}/${w.n})`))),
      el('h3', {}, `Peixes (${Object.keys(FISH).filter((id) => fish[id]).length}/${Object.keys(FISH).length})`),
      el('ul.desejos', {}, Object.entries(FISH).map(([id, f]) => el('li', {}, fish[id]
        ? `${f.name}: ${fish[id].n}× apanhado, o maior com ${fish[id].best} cm`
        : `??? (${f.where.join(' ou ')}, ${f.hours[1] - f.hours[0] === 24 ? 'a qualquer hora' : `das ${f.hours[0]} às ${f.hours[1]} h`})`))),
      el('h3', {}, 'História'),
      el('ol.historia', {}, quests.chapters().map((c, i) => el('li', {}, c.done || c.current ? button(`${c.title}${c.done ? ' ✓' : ''}`, () => this.openPanel('livro', { ...quests.pagesOf(i), at: 0 }), 'ligacao') : '…'))),
    ]];
  }

  panel_mapa() {
    const canvas = el('canvas.mapa', { width: 720, height: 720, role: 'img', 'aria-label': 'Mapa da ilha' });
    drawMap(canvas, this.game);
    return ['Mapa', [canvas, el('p.legenda', {}, '🔴 tu · ⭐ próximo passo · 🐾 os teus bichos')]];
  }

  panel_opcoes() {
    const { game } = this;
    const again = (fn) => () => {
      fn();
      this.refresh();
    };
    return ['Opções', el('div.opcoes', {},
      button(`Som: ${game.sound.muted ? 'desligado' : 'ligado'}`, again(() => game.sound.toggle())),
      button(`Gráficos: ${game.quality === 'alta' ? 'bonitos' : 'rápidos'}`, again(() => game.setQuality(game.quality === 'alta' ? 'baixa' : 'alta'))),
      button('Como se joga', () => this.openPanel('ajuda')),
    )];
  }

  panel_aspeto() {
    const { player } = this.game;
    this.wardrobe = new Wardrobe(this.game, () => this.closePanel());
    player.play('vaidade');
    return ['Guarda-roupa', this.wardrobe.node];
  }

  /** Dormir: escurece, avança até às 7 h e tudo cresce entretanto. */
  sleep() {
    const { game } = this;
    if (game.paused) return;
    game.paused = true;
    this.night.hidden = false;
    setTimeout(() => {
      game.clock.skip((31 - game.clock.hour) % 24 || 24);
      game.garden.grow(Infinity);
      game.events.emit('dormiu', {});
      game.persist();
    }, 1100);
    setTimeout(() => {
      this.night.hidden = true;
      game.paused = false;
    }, 2300);
  }
}

