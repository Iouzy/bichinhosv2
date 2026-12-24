import { ITEMS } from '../items/items.js';
import { packSave, unpackSave } from '../core/luggage.js';
import { cleanCode, cleanText } from '../net/protocol.js';
import { canVisit } from '../net/transport.js';
import { GESTURES } from '../net/visits.js';
import { FRIEND_MAX } from '../people/neighbours.js';
import { RECIPES, canMake, make } from '../items/recipes.js';
import { CLOTH_COLORS } from '../player/look.js';
import { TRACKS } from '../audio/music.js';
import { HOME } from '../items/home.js';
import { DECOR } from '../items/decor.js';
import { FISH } from '../items/fish.js';
import { SHAKES } from '../core/spots.js';
import { FIRESIDE } from '../quests/fireside.js';
import { SPECIES } from '../animals/species/index.js';
import { BuildBar } from './BuildBar.js';
import { HOME_PANELS } from './homePanels.js';
import { button, el } from './dom.js';
import { drawMap } from './map.js';
import { clothesOf } from '../player/look.js';
import { MAX_DATES } from '../quests/dates.js';
import { MAX_OUTFITS, Wardrobe } from './Wardrobe.js';

const SEASON_ICONS = { primavera: '🌸', verao: '☀️', outono: '🍂', inverno: '❄️' };
const meter = (value, label) => el('div.fio', { role: 'meter', 'aria-label': label, 'aria-valuenow': Math.round(value), 'aria-valuemin': 0, 'aria-valuemax': 100 }, el('i', { style: `width:${value}%` }));

export class Hud {
  constructor(root, game) {
    this.game = game;
    this.root = root;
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
    this.build = new BuildBar(game);
    root.append(
      el('header.topo', {}, el('div.placa', {}, this.clock, this.coins, this.wool), this.quest, this.pet),
      el('nav.menu', {}, button('🏗️', () => game.builder.open(), 'redondo', { title: 'Construir (X)', 'aria-label': 'Construir' }), open('mochila', '🎒', 'Mochila', 'B'), open('oficina', '🔨', 'Oficina', 'C'), open('diario', '📖', 'Diário', 'J'), open('mapa', '🗺️', 'Mapa', 'M'), open('visitas', '👥', 'Visitas', 'V'), open('aspeto', '👕', 'Guarda-roupa', 'G'), open('opcoes', '⚙️', 'Opções', 'Esc fecha')),
      this.actionsBox, this.toastBox, this.bubble, this.stick, this.build.node, this.overlay, this.night,
    );

    game.events.on('animal:falou', ({ animal, text }) => this.say(animal, text));
    game.events.on('visita:estado', () => this.panel?.id === 'visitas' && this.refresh());
    game.events.on('visita:chegou', () => this.panel?.id === 'visitas' && this.refresh());
    game.events.on('aviso', ({ text }) => this.toast(text));
    game.events.on('item:apanhado', ({ kind, n }) => this.toast(`${ITEMS[kind].icon} +${n} ${ITEMS[kind].name.toLowerCase()}`));
    game.events.on('horta:colheu', () => this.toast('🥕 +3 cenouras'));
    game.events.on('missao:capitulo', ({ title, reward }) => this.toast(`Capítulo «${title}» completo! +${reward} 🪙`));
    for (const name of ['animal:adotado', 'animal:nasceu']) game.events.on(name, ({ animal }) => this.openPanel('nome', animal));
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
    p.y += this.speech.animal.height ?? 1.1;
    const near = p.distanceTo(camera.position) < 22;
    p.project(camera);
    this.bubble.hidden = this.speech.left <= 0 || !near || p.z > 1 || !!this.panel;
    this.bubble.style.transform = `translate(${Math.min(innerWidth - 150, Math.max(90, ((p.x + 1) / 2) * innerWidth))}px, ${((1 - p.y) / 2) * innerHeight}px) translate(-50%, -100%)`;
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
    this.root.classList.toggle('sessao', this.game.cinema.watching);
    const { game } = this;
    this.build.update();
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
    this.clock.textContent = `${SEASON_ICONS[game.world.season.id] ?? ''} Dia ${game.clock.day} · ${game.clock.label()}`;
    this.clock.title = game.world.season.name;
    this.coins.textContent = `🪙 ${game.save.coins}`;
    this.updateQuest();
    this.updatePet();
    this.updateWool();
    if (!game.paused) this.tellStory();
  }

  updateWool() {
    const wool = this.game.quests.wool();
    const n = wool.filter((w) => w.found).length;
    const count = `${n}/${wool.length}`;
    if (count === this.woolCount) return;
    this.woolCount = count;
    this.wool.setAttribute('aria-label', `Pedaços do fio: ${n} de ${wool.length}`);
    this.wool.replaceChildren(...wool.map((w) => el('i', { style: w.found ? `background-color:${w.color}` : '' })));
  }

  /** Abre o que houver por contar: a caixa do dia, uma carta ou a página seguinte da história. */
  tellStory() {
    const { days, visits } = this.game;
    const together = visits.duo.takePage();
    if (together) return this.openPanel('livro', { ...together, at: 0 });
    const box = days.greet();
    if (box) return this.openPanel('regresso', box);
    const letter = days.takeLetter();
    if (letter) return this.openPanel('carta', letter);
    const story = this.game.quests.nextPages();
    const page = story ?? this.game.neighbours.nextTale();
    if (page) this.openPanel('livro', { ...page, at: 0 });
  }

  updateQuest() {
    if (this.game.visit) return this.updateVisit();
    const q = this.game.quests.now();
    const { days } = this.game;
    const knots = days.open() ? days.plan() : [];
    const missing = this.game.quests.missing();
    const waiting = missing > 0 && `A história continua daqui a ${missing} ${missing === 1 ? 'carta' : 'cartas'}.`;
    const duo = this.game.visits.duo.now();
    const key = JSON.stringify([q, knots, missing, duo]);
    if (key === this.questKey) return;
    this.questKey = key;
    if (duo) {
      this.quest.replaceChildren(el('h2', {}, 'Dois fios'), ...this.duoTasks(duo));
    } else if (q) {
      this.quest.replaceChildren(
        el('h2', {}, q.title),
        el('p', {}, q.text, q.of > 1 ? ` (${q.n}/${q.of})` : ''),
        el('div.pontos', { 'aria-label': `Passo ${q.step + 1} de ${q.steps}` }, Array.from({ length: q.steps }, (_, i) => el(i < q.step ? 'i.feito' : i === q.step ? 'i.agora' : 'i'))),
      );
    } else {
      this.quest.replaceChildren(el('h2', {}, 'Os três nós de hoje'), ...knots.map((k) => el(k.done ? 'p.cumprido' : 'p', {}, `${k.icon} ${k.text}`, k.n > 1 ? ` (${Math.min(k.had, k.n)}/${k.n})` : '')), ...(waiting ? [el('p.cargo', {}, waiting)] : []));
    }
    if ((q || duo) && knots.length) {
      const n = knots.filter((k) => k.done).length;
      this.quest.append(button(['Hoje', ...knots.map((k) => el(k.done ? 'span.no.dado' : 'span.no', { 'aria-hidden': 'true' }, k.icon))], () => this.openPanel('hoje'), 'nos', { 'aria-label': `Os três nós de hoje: ${n} de 3` }));
    }
  }

  /** As tarefas do capítulo a dois. */
  duoTasks({ title, tasks }) {
    return [el('p.cargo', {}, `A dois: ${title}`), ...tasks.map((t) => el(t.done ? 'p.cumprido' : 'p', {}, `${t.icon} ${t.text}`))];
  }

  updateVisit() {
    const { visits, visit } = this.game;
    const duo = visits.duo.now();
    const key = JSON.stringify([visits.people().map((p) => p.name), duo]);
    if (key === this.questKey) return;
    this.questKey = key;
    this.quest.replaceChildren(el('h2', {}, `Ilha de ${visit.owner}`), ...(duo ? this.duoTasks(duo) : []), ...(duo ? [] : [el('p', {}, visits.people().length ? 'Passeia, conversa e faz festas aos bichos. O que apanhares vai contigo.' : `À espera de ${visit.owner}…`)]), button('Voltar para casa', () => this.game.goHome(), 'nos'));
  }

  updatePet() {
    const { animals, player } = this.game;
    const animal = animals.nearest(player.position, 3.2);
    this.pet.hidden = !animal || !!this.panel || this.game.spots.flying;
    if (this.pet.hidden) return;
    const v = animals.view(animal);
    const key = JSON.stringify([animal.id, v]);
    if (key === this.petKey) return;
    this.petKey = key;
    this.pet.replaceChildren(...this.petCard(animal, v));
  }

  petCard(animal, v) {
    if (!animal.adopted) return [el('h3', {}, v.speciesName), el('div.linha', {}, el('span', {}, '🤝 Confiança'), meter(v.trust, 'Confiança')), v.wish ? el('p.vontade', {}, v.wish) : ''];
    return [
      el('h3', {}, v.name, el('small', {}, v.nature ? `${v.nature.icon} ${v.nature.name}` : v.stage)),
      el('div.coracoes', { 'aria-label': `Ligação: ${Math.round(v.bond)} em 100` }, Array.from({ length: 5 }, (_, i) => el(v.bond >= (i + 1) * 20 ? 'i.cheio' : 'i', {}, '♥'))),
      ...v.needs.map((n) => el('div.linha.medidor', {}, el('span', {}, n.icon, el('span.rotulo', {}, ` ${n.label}`)), meter(n.value, n.label))),
    ];
  }

  // ---- Janelas ----

  openPanel(id, data) {
    const { game } = this;
    const [title, body] = HOME_PANELS[id]?.(this, data) ?? this[`panel_${id}`](data);
    this.panel = { id, data };
    game.paused = true;
    game.input.clear();
    const box = el('div.folha', { role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, el('header', {}, el('h2', {}, title), button('✕', () => this.closePanel(), 'fechar', { 'aria-label': 'Fechar' })), el('div.corpo', {}, body));
    this.overlay.replaceChildren(box);
    this.overlay.hidden = false;
    this.overlay.classList.toggle('batismo', !!this.friend);
    this.root.classList.toggle('apresentar', !!this.friend);
    this.root.classList.toggle('vestir', id === 'aspeto' || id === 'decorar');
    (box.querySelector('[data-foco]') ?? box.querySelector('.fechar')).focus();
  }

  /** O bicho a quem se está a dar nome, se estiver aqui ao pé e à vista. */
  get friend() {
    if (this.panel?.id !== 'nome') return null;
    const { player, world, spots } = this.game;
    const { position: p, asleep, onWater } = this.panel.data;
    const near = Math.hypot(p.x - player.position.x, p.z - player.position.z) < 5 && !spots.flying && !asleep && !onWater.call(this.panel.data);
    return near && world.roomAt(p.x, p.z) === world.roomAt(player.position.x, player.position.z) ? this.panel.data : null;
  }

  refresh() {
    const scroller = () => this.overlay.querySelector('.decorar') ?? this.overlay.querySelector('.corpo');
    const top = scroller()?.scrollTop ?? 0;
    this.openPanel(this.panel.id, this.panel.data);
    scroller().scrollTop = top;
  }

  closePanel() {
    if (!this.panel) return;
    const { id, data } = this.panel;
    this.panel = null;
    this.wardrobe?.portraits.close();
    this.wardrobe = null;
    this.root.classList.remove('vestir', 'apresentar');
    this.overlay.hidden = true;
    this.overlay.replaceChildren();
    this.game.paused = false;
    this.game.persist();
    this.game.canvas.focus();
    if (id === 'aspeto') this.game.cam.release();
    // Quem fecha sem escrever fica com o nome da espécie, e a história segue.
    if (id === 'nome' && !this.game.save.seen.nome) {
      this.game.save.seen.nome = true;
      this.game.events.emit('animal:nome', { animal: data });
    }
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

  /** Uma peça oferecida, com o botão para a pôr logo. */
  giftRow(type) {
    const d = DECOR[type];
    return el('li', {}, el('span.grande', {}, d.icon), el('span.nome', {}, el('b', {}, d.name), el('small', {}, d.text)), button('Pôr aqui', () => {
      this.closePanel();
      this.game.decor.begin(type, 0, false, true);
    }, 'botao', { 'aria-label': `Pôr ${d.name}` }));
  }

  panel_hoje() {
    const { days, save } = this.game;
    const knots = days.plan();
    const all = knots.every((k) => k.done);
    const gifts = Object.keys(save.gifts);
    return ['Os três nós de hoje', [
      el('p', {}, all ? 'Deste os três nós. Quando o dia mudar na ilha, há mais.' : days.posted() ? 'A carta de hoje já chegou. Se voltares a dar os três nós, vem um postal de um bicho teu.' : 'Um nó por cada coisa. Quando deres os três, chega uma carta, com uma prenda no embrulho.'),
      el('ul.lista', {}, knots.map((k) => el('li', {}, el(k.done ? 'span.no.dado.grande' : 'span.no.grande', {}, k.icon), el(k.done ? 'span.nome.cumprido' : 'span.nome', {}, el('b', {}, k.text), k.n > 1 && el('small', {}, `${Math.min(k.had, k.n)} de ${k.n}`))))),
      el('p.cargo', {}, `Cartas: ${days.letters().length} de ${days.total}`),
      gifts.length > 0 && [el('h3', {}, 'Prendas por pôr'), el('ul.lista', {}, gifts.map((t) => this.giftRow(t)))],
    ]];
  }

  panel_carta(letter) {
    return [letter.title, el('div.carta', {},
      el('small', {}, letter.from),
      ...letter.pages.map((t) => el('p.pagina', {}, t)),
      letter.gift && el('ul.lista', {}, this.giftRow(letter.gift)),
      letter.coins && el('p', {}, `No envelope vinham 🪙 ${letter.coins}.`),
      button('Guardar a carta', () => this.closePanel(), 'principal', { 'data-foco': '' }),
    )];
  }

  panel_regresso({ first, gifts, stamps, card, news, party = [] }) {
    return [first ? 'Uma caixa para ti' : 'Que bom ver-te!', [
      party.length > 0 && el('p.festa', {}, `🎂 Hoje é dia especial: ${party.join(' e ')}! Há bolo na praça, à espera de quem sopre as velas.`),
      el('p', {}, first ? 'Por cada dia em que vieres à ilha, há uma caixa destas à tua espera. Se um dia não puderes, não faz mal: ela espera.' : 'Os teus bichos sentiram a tua falta. Está tudo como deixaste.'),
      news.length > 0 && el('ul.novas', {}, news.slice(0, 4).map((n) => el('li', {}, n.text, n.gift && ` (${ITEMS[n.gift.kind].icon} ${n.gift.n})`))),
      el('ul.grelha', {}, gifts.map((g) => el('li', {}, el('span.grande', {}, g.icon), el('b', {}, g.type ? DECOR[g.type].name : g.text)))),
      gifts.some((g) => g.type) && el('p', {}, 'O que é para pôr em casa fica guardado em "Hoje" e na oficina.'),
      el('div.selos', { role: 'img', 'aria-label': `Cartão de visitas: ${stamps} de ${card}` }, Array.from({ length: card }, (_, i) => el(i < stamps ? 'i.cheio' : 'i', {}, i === card - 1 ? '🎁' : '🐾'))),
      button('Vamos lá', () => this.closePanel(), 'principal', { 'data-foco': '' }),
    ]];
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

  /** Uma linha de uma lista de coisas que se fazem: o que é, quanto custa e o botão. */
  craftRow({ icon, name, text, cost, able, run, verb = 'Fazer' }) {
    const { bag } = this.game;
    return el('li', {},
      el('span.grande', {}, icon),
      el('span.nome', {}, el('b', {}, name), el('small', {}, text), el('span.custo', {}, Object.entries(cost).map(([k, n]) => k === 'moedas' ? el(this.game.save.coins < n ? 'span.falta' : 'span', { title: 'Moedas' }, `🪙 ${n}`) : el(bag.count(k) < n ? 'span.falta' : 'span', { title: ITEMS[k].name }, `${ITEMS[k].icon} ${bag.count(k)}/${n}`)))),
      button(verb, run, 'botao', { disabled: !able, 'aria-label': `${verb} ${name}` }));
  }

  panel_oficina({ special = false } = {}) {
    const { decor } = this.game;
    return [special ? 'A bancada do Xavier' : 'Oficina', [
      Object.keys(this.game.save.gifts).length > 0 && [el('h3', {}, 'Prendas por pôr'), el('ul.lista', {}, Object.keys(this.game.save.gifts).map((t) => this.giftRow(t)))],
      el('p', {}, special ? 'Aqui fazem-se as construções mais difíceis. Depois põe-nas onde quiseres.' : 'Constrói coisas e põe-nas onde quiseres, na ilha ou em casa. As mais difíceis fazem-se na bancada do Xavier.'),
      el('ul.lista', {}, Object.entries(DECOR).filter(([, d]) => !d.home && !d.gift && (special || !d.special)).map(([type, d]) => this.craftRow({ ...d, able: decor.canPay(type), run: () => {
        this.closePanel();
        decor.begin(type);
      } }))),
    ]];
  }

  panel_discos() {
    const { sound } = this.game;
    return ['Os discos da ilha', [el('p', {}, sound.muted ? 'O som está desligado. Liga-o nas opções para ouvires.' : 'O disco que escolheres toca pela ilha toda.'),
      el('ul.lista', {}, Object.entries(TRACKS).map(([id, t]) => el('li', {}, el('span.grande', {}, t.icon), el('span.nome', {}, el('b', {}, t.name), el('small', {}, t.text)),
        button(id === sound.track ? 'A tocar' : 'Ouvir', () => {
          sound.choose(id);
          this.refresh();
        }, id === sound.track ? 'botao.escolhido' : 'botao', { 'aria-label': `Ouvir ${t.name}`, 'aria-pressed': String(id === sound.track) }))))]];
  }

  panel_cinemaAjuda() {
    const touch = matchMedia('(pointer: coarse)').matches;
    const tap = touch ? 'Toca em' : 'Carrega em';
    const steps = [
      `${tap} «Abrir a Partilha» e entra na vossa sala, como sempre.`,
      `Num computador, uma pessoa carrega em «Partilhar ecrã» e escolhe o filme.${touch ? ' No telemóvel só dá para ver.' : ''}`,
      `${tap} «Ver na sala»: a Partilha fica ligada e o filme passa no ecrã do cinema.`,
      `Para o ecrã inteiro, volta a abrir a Partilha. Para acabar, ${tap.toLowerCase()} «Desligar».`,
    ];
    return ['Como funciona o cinema', [
      el('ol.historia.passos', {}, steps.map((s) => el('li', {}, s))),
      el('p', {}, 'O sofá e as poltronas de «Decorar a casa» dão bons lugares: sentado também chegas ao comando.'),
      button('Abrir a Partilha', () => {
        this.game.save.seen.cinema = true;
        this.closePanel();
        this.game.homeCinema.show();
      }, 'principal', { 'data-foco': '' }),
    ]];
  }

  panel_decorar() {
    const { decor, rooms, save } = this.game;
    const paint = (k, v) => () => {
      rooms.paint({ [k]: v });
      this.refresh();
    };
    const choices = Object.entries(HOME).filter(([k]) => k !== 'second' || save.home.pattern !== 'liso').map(([k, { name, colors, options }]) => el('fieldset', {}, el('legend', {}, name),
      colors?.map((c) => button('', paint(k, c), c === save.home[k] ? 'cor.escolhido' : 'cor', { style: `background:${c}`, 'aria-label': `${name} ${c}`, 'aria-pressed': String(c === save.home[k]) }))
        ?? Object.entries(options).map(([id, label]) => button(label, paint(k, id), id === save.home[k] ? 'botao.escolhido' : 'botao', { 'aria-pressed': String(id === save.home[k]) }))));
    return ['Decorar a casa', el('div.pecas.decorar', {}, ...choices, el('h3', {}, `Móveis (tens ${save.coins} 🪙)`), el('ul.lista', {}, Object.entries(DECOR).filter(([, d]) => d.home).map(([type, d]) => this.craftRow({ ...d, able: decor.canPay(type), verb: 'Comprar', run: () => {
      this.closePanel();
      decor.begin(type);
    } }))))];
  }

  panel_fazer({ place, title }) {
    const { bag, events } = this.game;
    return [title, el('ul.lista', {}, RECIPES[place].map((r) => this.craftRow({ icon: ITEMS[r.id].icon, name: `${ITEMS[r.id].name}${r.n > 1 ? ` × ${r.n}` : ''}`, text: r.text, cost: r.cost, able: canMake(bag, r), run: () => {
      make(bag, r);
      events.emit('receita:feita', { id: r.id, place });
      this.refresh();
    } })))];
  }

  /** Tudo o que há para fazer hoje, e quem quiser é levado até lá pelo fio. */
  panel_quadro() {
    const { game } = this;
    const list = game.spots.agenda().sort((a, b) => a.done - b.done || !!a.later - !!b.later);
    const left = list.filter((it) => !it.done).length;
    return ['Quadro da ilha', [
      el('p', {}, left ? 'O que há para fazer hoje com os teus bichos. Nada foge: amanhã há outra vez.' : 'Hoje fizeste tudo o que a ilha tinha para dar. Amanhã há mais!'),
      el('ul.lista', {}, list.map((it) => el('li', {}, el('span.grande', {}, it.icon),
        el(it.done ? 'span.nome.cumprido' : 'span.nome', {}, el('b', {}, it.text), it.later && !it.done && el('small', {}, `Só ${it.later}`)),
        it.done ? el('span', { 'aria-label': 'Feito' }, '✓') : button('Leva-me', () => {
          game.guide = it.place;
          this.closePanel();
          this.toast('🧶 Segue o fio.');
        }, 'botao', { 'aria-label': `Leva-me: ${it.text}` })))),
    ]];
  }

  panel_cafe() {
    const { bag, spots } = this.game;
    const tastes = spots.tastes();
    return ['Café da Maré', [
      el('p', {}, spots.hadSnack ? 'Hoje já lancharam. Amanhã há mais!' : 'Um batido por dia, para ti e para os bichos que vieram contigo. Cada um tem o seu preferido, e só se descobre a provar.'),
      el('ul.lista', {}, SHAKES.map((s) => this.craftRow({ ...s, verb: 'Pedir', able: !spots.hadSnack && canMake(bag, s), run: () => {
        this.closePanel();
        spots.drink(s);
      } }))),
      tastes.length > 0 && [
        el('h3', {}, 'Os preferidos'),
        el('ul.desejos', {}, tastes.map(({ species, shake }) => el(shake ? 'li.cumprido' : 'li', {}, `${SPECIES[species].name}: ${shake ? `${shake.icon} ${shake.name}` : '???'}`))),
      ],
    ]];
  }

  /** Fotografia com moldura branca e legenda à mão. */
  polaroid({ name, image, day, names }) {
    return el('figure.polaroide', {},
      image ? el('img', { src: image, alt: `Fotografia em ${name}` }) : el('div.vazia', {}, '📷'),
      el('figcaption', {}, el('b', {}, name), day ? el('small', {}, `Dia ${day}${names.length ? `, com ${names.join(', ')}` : ''}`) : null));
  }

  panel_foto(id) {
    const { photos } = this.game;
    const page = [...photos.pages(), ...photos.together()].find((p) => p.id === id);
    return [page.name, el('div.revelar', {}, this.polaroid(page), el('footer', {},
      button('Repetir', () => {
        photos.again(id);
        this.closePanel();
        this.toast('📷 Escolhe o teu lado, roda a câmara e tira outra.');
      }),
      button('Ver o álbum', () => this.openPanel('album'), 'principal', { 'data-foco': '' })))];
  }

  panel_album() {
    const pages = this.game.photos.pages();
    const visits = this.game.photos.together();
    const sheet = (list) => el('div.album', {}, list.map((p) => {
      const node = p.taken ? button('', () => this.openPanel('foto', p.id), 'pagina-foto', { 'aria-label': `Ver a fotografia: ${p.name}` }) : el('div.pagina-foto', {});
      node.replaceChildren(this.polaroid(p));
      return node;
    }));
    return [`Álbum (${pages.filter((p) => p.taken).length}/${pages.length})`, [
      el('p', {}, 'Uma fotografia por cada sítio bonito, tu e os teus bichos. Estão guardadas só neste aparelho.'),
      sheet(pages),
      visits.length > 0 && el('h3', {}, 'Com visitas'),
      visits.length > 0 && sheet(visits),
    ]];
  }

  panel_telescopio() {
    const canvas = el('canvas.mapa', { width: 720, height: 720, role: 'img', 'aria-label': 'A ilha vista do farol, com os bichos por conhecer' });
    drawMap(canvas, this.game, { wild: true });
    const rain = this.game.world.weather?.rain ?? 0;
    return ['Telescópio', [canvas, el('p.legenda', {}, `Aqui veem-se os bichos por conhecer. ${rain > 0.1 ? 'Está a chover, mas há de passar.' : 'O céu está bom.'}`)]];
  }

  fishList() {
    const { fish } = this.game.save;
    return el('ul.desejos', {}, Object.entries(FISH).map(([id, f]) => el('li', {}, fish[id]
      ? `${f.name}: ${fish[id].n}× apanhado, o maior com ${fish[id].best} cm`
      : `??? (${f.where.join(' ou ')}, ${f.hours[1] - f.hours[0] === 24 ? 'a qualquer hora' : `das ${f.hours[0]} às ${f.hours[1]} h`})`)));
  }

  panel_peixes() {
    return ['O aquário do Tomé', [el('p', {}, 'O Tomé guarda aqui um retrato de cada peixe que encontras.'), this.fishList()]];
  }

  panel_vestirBicho(chosen = {}) {
    const { animals } = this.game;
    const mine = animals.list.filter((a) => a.adopted);
    if (!mine.length) return ['Vestir os bichos', el('p', {}, 'Ainda não tens nenhum bicho a viver contigo.')];
    const animal = mine.includes(chosen.animal) ? chosen.animal : mine[0];
    const worn = animals.wearing(animal);
    const redo = (data) => {
      this.panel.data = data;
      this.refresh();
    };
    const put = (slot, id, color = null) => {
      animals.wear(animal, slot, id, color);
      redo({ animal });
    };
    return ['Vestir os bichos', [
      mine.length > 1 && el('fieldset', {}, mine.map((a) => button(a.name, () => redo({ animal: a }), a === animal ? 'botao.escolhido' : 'botao', { 'aria-pressed': String(a === animal) }))),
      el('h3', {}, animal.name),
      ...animals.wardrobe().flatMap(({ slot, name, options }) => [
        el('fieldset', {}, el('legend', {}, name), button('Nada', () => put(slot, null), worn[slot] ? 'botao' : 'botao.escolhido'), options.map((o) => button(`${o.icon} ${o.name}`, () => put(slot, o.id), worn[slot] === o.id ? 'botao.escolhido' : 'botao', { 'aria-pressed': String(worn[slot] === o.id) }))),
        worn[slot] && el('fieldset', { 'aria-label': `Cor: ${name}` }, CLOTH_COLORS.map((c) => button('', () => put(slot, worn[slot], c), animals.wornColor(animal, slot) === c ? 'cor.escolhido' : 'cor', { style: `background:${c}`, 'aria-label': `${name} ${c}` }))),
      ]),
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
    const { quests, days, animals, neighbours, visits, spots, save: { fish } } = this.game;
    const mine = animals.list.filter((a) => a.adopted);
    return ['Diário', [
      el('h3', {}, 'Os meus bichos'),
      mine.length
        ? el('ul.bichos', {}, mine.map((a) => el('li', {}, ...this.petCard(a, animals.view(a)), button('Mudar o nome', () => this.openPanel('nome', a)))))
        : el('p', {}, 'Ainda nenhum. Dizem que há uma caixa a miar perto de casa.'),
      el('h3', {}, `Cartas do novelo (${days.letters().length}/${days.total})`),
      days.letters().length
        ? el('ol.historia', {}, days.letters().map((l, i) => el('li', {}, button(l.title, () => this.openPanel('carta', { title: l.title, pages: l.text, from: `Carta ${i + 1} de ${days.total}` }), 'ligacao'))))
        : el('p', {}, 'Dá os três nós de um dia e a primeira há de chegar.'),
      neighbours.tales().length > 0 && [
        el('h3', {}, 'O que me contaram'),
        el('ul.historia', {}, neighbours.tales().map((t) => el('li', {}, button(`${t.who}: ${t.title}`, () => this.openPanel('livro', { title: t.title, pages: t.pages, at: 0 }), 'ligacao')))),
      ],
      button('📔 Abrir o álbum de fotografias', () => this.openPanel('album')),
      visits.duo.told().length > 0 && [
        el('h3', {}, `Dois fios (${visits.duo.told().length}/${visits.duo.total})`),
        el('ol.historia', {}, visits.duo.told().map((t) => el('li', {}, button(t.title, () => this.openPanel('livro', { title: t.title, pages: t.pages, at: 0 }), 'ligacao')))),
      ],
      el('h3', {}, `Histórias da fogueira (${spots.tales().length}/${FIRESIDE.length})`),
      spots.tales().length
        ? el('ul.historia', {}, spots.tales().map((t) => el('li', {}, button(t.title, () => this.openPanel('livro', { title: t.title, pages: t.pages, at: 0 }), 'ligacao'))))
        : el('p', {}, 'Contam-se na praia, depois de escurecer. Uma por noite.'),
      el('h3', {}, `Peixes (${Object.keys(FISH).filter((id) => fish[id]).length}/${Object.keys(FISH).length})`),
      this.fishList(),
      el('h3', {}, `Novelinhos dourados (${this.game.save.secrets.length}/${this.game.world.secrets.length})`),
      el('p', {}, 'Estão bem escondidos, nos recantos mais bonitos da ilha.'),
      el('h3', {}, 'História'),
      el('ol.historia', {}, quests.chapters().map((c, i) => el('li', {}, c.done || c.current ? button(`${c.title}${c.done ? ' ✓' : ''}`, () => this.openPanel('livro', { ...quests.pagesOf(i), at: 0 }), 'ligacao') : '…'))),
    ]];
  }

  panel_mapa() {
    const canvas = el('canvas.mapa', { width: 720, height: 720, role: 'img', 'aria-label': 'Mapa da ilha' });
    drawMap(canvas, this.game);
    return ['Mapa', [canvas, !this.game.visit && button('📌 O que há para fazer hoje', () => this.openPanel('quadro')), el('p.legenda', {}, '🔴 tu · ⭐ próximo passo · 🐾 os teus bichos')]];
  }

  panel_opcoes() {
    const { game } = this;
    const again = (fn) => () => {
      fn();
      this.refresh();
    };
    return ['Opções', el('div.opcoes', {},
      button(`Som: ${game.sound.muted ? 'desligado' : 'ligado'}`, again(() => game.sound.toggle())),
      button(`Música: ${TRACKS[game.sound.track].name}`, () => this.openPanel('discos')),
      button(`Gráficos: ${game.quality === 'alta' ? 'bonitos' : 'rápidos'}`, again(() => game.setQuality(game.quality === 'alta' ? 'baixa' : 'alta'))),
      button('Como se joga', () => this.openPanel('ajuda')),
      game.visit ? null : button('Dias especiais', () => this.openPanel('datas')),
      button('Levar o jogo para outro sítio', () => this.openPanel('mala')),
      button('Créditos', () => this.openPanel('creditos')),
    )];
  }

  /** Passar a gravação de um aparelho ou endereço para outro. */
  panel_mala() {
    const { game } = this;
    const mine = el('textarea', { readOnly: true, rows: 3, value: 'A fazer a mala…', 'aria-label': 'O código do teu jogo', onfocus: () => mine.select() });
    packSave(game.save).then((code) => (mine.value = code));
    const copy = button('Copiar o código', async () => {
      mine.select();
      const done = await navigator.clipboard?.writeText(mine.value).then(() => true, () => false);
      copy.textContent = done || document.execCommand('copy') ? 'Copiado!' : 'Copia o texto à mão';
    }, 'principal');
    const other = el('textarea', { rows: 3, placeholder: 'Cola aqui o código', 'aria-label': 'Código de outro jogo', autocomplete: 'off', spellcheck: false });
    const say = el('p', { role: 'status' });
    let found = null;
    const bring = button('Abrir este jogo', async () => {
      if (found) return game.replaceSave(found);
      found = await unpackSave(other.value);
      if (!found) return void (say.textContent = 'Este código não está completo. Copia-o outra vez, do princípio ao fim.');
      const pets = found.animals?.list?.filter((a) => a.adopted).length ?? 0;
      say.textContent = `É um jogo no dia ${found.clock.day}, com ${pets} ${pets === 1 ? 'bicho' : 'bichos'}. Vai ficar no lugar do jogo que está aqui, no dia ${game.save.clock.day}.`;
      bring.textContent = 'Sim, trocar';
    });
    other.oninput = () => {
      found = null;
      bring.textContent = 'Abrir este jogo';
    };
    return ['Levar o jogo', el('div.mala', {},
      el('h3', {}, 'Levar este jogo'), el('p', {}, 'Copia o código e cola-o no jogo, no outro sítio.'), mine, copy,
      el('h3', {}, 'Trazer um jogo para aqui'), other, say, bring,
    )];
  }

  // ---- Visitas ----

  panel_visitas() {
    const { game } = this;
    const { visits, visit, save } = game;
    if (visit) {
      const people = visits.people();
      return [`Ilha de ${visit.owner}`, el('div.mala', {},
        people.length ? el('ul.lista', {}, people.map((p) => el('li', {}, el('span.nome', {}, el('b', {}, p.name)), button('Estar juntos', () => this.openPanel('pessoa', p.id))))) : el('p', {}, 'Ainda não se vê ninguém.'),
        this.talkBox(), button('Voltar para casa', () => game.goHome(), 'principal'))];
    }
    const status = el('p', { role: 'status' }, 'A ver se há caminho até às outras ilhas…');
    const body = el('div.mala', {}, status);
    const name = el('input', { value: save.name, maxLength: 16, placeholder: 'O teu nome', 'aria-label': 'O teu nome', autocomplete: 'off', oninput: () => (save.name = cleanText(name.value).slice(0, 16)) });
    const named = (fn) => () => (save.name ? fn() : (name.focus(), game.notify('Diz primeiro como te chamas.')));
    const code = el('input.codigo', { value: save.invited ?? '', maxLength: 9, placeholder: 'CÓDIGO', 'aria-label': 'Código da ilha a visitar', autocomplete: 'off', autocapitalize: 'characters', spellcheck: false });
    const go = named(() => {
      const clean = cleanCode(code.value);
      if (!clean) return game.notify('O código tem 6 letras e números. Confirma-o com quem te convidou.');
      delete save.invited;
      game.goVisit(clean);
    });
    const link = () => {
      const url = new URL(location.href);
      url.hash = '';
      url.searchParams.set('visita', visits.code);
      return url.href;
    };
    const share = button('Copiar o convite', async () => {
      const done = await navigator.clipboard?.writeText(link()).then(() => true, () => false);
      share.textContent = done ? 'Convite copiado!' : 'Diz o código a quem vier';
    });
    const opening = visits.state === 'a abrir' || visits.state === 'a voltar';
    canVisit().then((yes) => {
      if (yes === 'senha') return void (status.textContent = 'Falta a palavra-passe do site. Entra primeiro na Partilha, neste browser, e volta aqui.');
      if (!yes) return void (status.textContent = 'Aqui não há caminho para outras ilhas. As visitas fazem-se no jogo aberto na Partilha. Para continuares lá o mesmo jogo: Opções, "Levar o jogo para outro sítio".');
      status.remove();
      body.append(
        el('h3', {}, 'O teu nome'), name,
        el('h3', {}, 'Receber visitas'),
        ...(visits.state === 'fechada'
          ? [el('p', {}, 'Abre a tua ilha e dá o código a quem quiseres convidar. Só entra quem o tiver.'), button('Abrir a minha ilha', named(() => (visits.open(), this.refresh())), 'principal')]
          : opening ? [el('p', {}, 'A abrir a ilha…'), button('Cancelar', () => (visits.close(), this.refresh()))]
          : [el('output.codigo', {}, visits.code), share, el('p', {}, visits.people().length ? `Estão cá: ${visits.people().map((p) => p.name).join(', ')}.` : 'Ainda não chegou ninguém. Podes continuar a jogar.'), this.talkBox(),
            button('Fechar a ilha', () => (visits.close(), this.refresh())), button('Fechar e mudar o código', () => (visits.close(), visits.open(true), this.refresh()))]),
        el('h3', {}, 'Visitar uma ilha'), code, button('Bater à porta', go, visits.state === 'fechada' ? 'botao' : 'botao'),
      );
    });
    return ['Visitas', body];
  }

  /** Uma linha para dizer qualquer coisa a quem está na ilha. */
  talkBox() {
    const { visits } = this.game;
    if (!visits.people().length) return null;
    const input = el('input', { maxLength: 120, placeholder: 'Diz qualquer coisa…', 'aria-label': 'Mensagem', autocomplete: 'off' });
    return el('form.fala', { onsubmit: (e) => {
      e.preventDefault();
      if (!input.value.trim()) return;
      visits.talk(input.value);
      this.closePanel();
    } }, input, el('button.botao', { type: 'submit' }, 'Dizer'));
  }

  panel_pessoa(id) {
    const { visits, bag, save } = this.game;
    const p = visits.people().find((x) => x.id === id);
    if (!p) return ['Visitas', el('p', {}, 'Já não está cá.')];
    const items = Object.entries(ITEMS).filter(([k]) => bag.count(k) > 0);
    return [p.name, el('div.mala', {},
      this.talkBox(),
      el('div.gestos', {}, Object.entries(GESTURES).map(([g, label]) => button(label, () => (visits.gesture(g), this.closePanel())))),
      button(`Guardar o conjunto de ${p.name}`, () => {
        const list = (save.outfits ??= []);
        if (list.length >= MAX_OUTFITS) return this.toast('Os conjuntos guardados já enchem o guarda-roupa. Apaga um para guardares outro.');
        list.push({ ...save.look, ...clothesOf(p.person.look), from: p.name });
        this.toast('👗 Já podes vestir a condizer. Está no guarda-roupa, em Conjuntos.');
      }),
      el('h3', {}, 'Dar uma prenda'),
      items.length ? el('div.gestos', {}, items.map(([k, it]) => button(`${it.icon} ${it.name} (${bag.count(k)})`, () => (visits.give(id, k), this.refresh())))) : el('p', {}, 'A tua mochila está vazia.'),
    )];
  }

  panel_datas() {
    const { dates } = this.game;
    const list = dates.list();
    const name = el('input', { placeholder: 'Anos da Rosa', maxLength: 28, 'aria-label': 'O que se festeja', autocomplete: 'off', required: true });
    const day = el('input', { type: 'date', 'aria-label': 'Data', required: true });
    const when = (d) => (d.left === 0 ? 'É hoje! Há bolo na praça.' : d.left === 1 ? 'É amanhã' : `Faltam ${d.left} dias`);
    return ['Dias especiais', el('div.mala', {},
      el('p', {}, 'Marca os dias que importam. Quando chegarem, a ilha faz uma festa.'),
      list.length > 0 && el('ul.lista', {}, list.map((d) => el('li', {}, el('span.grande', {}, '🎂'), el('span.nome', {}, el('b', {}, d.name), el('small', {}, `${d.day.split('-').reverse().join('/')} · ${when(d)}`)),
        button('✕', () => (dates.remove(d.i), this.refresh()), 'botao', { 'aria-label': `Apagar ${d.name}` })))),
      list.length < MAX_DATES && el('form.mala', { onsubmit: (e) => {
        e.preventDefault();
        if (dates.add(name.value, day.value)) this.refresh();
        else this.toast('Escreve um nome e escolhe uma data.');
      } }, name, day, el('button.principal', { type: 'submit' }, 'Marcar este dia')),
    )];
  }

  panel_creditos() {
    return ['Créditos', [
      el('p', {}, 'Efeitos e ambientes: Kenney e pessoas do OpenGameArt, em domínio público (CC0 1.0).'),
      el('p', {}, 'Notas de piano, guitarra, violoncelo, harpa e contrabaixo: tonejs-instruments, licença CC BY 3.0, cortadas e comprimidas.'),
      el('p', {}, 'As músicas, a história, a ilha e os bichos foram feitos de raiz para este jogo.'),
    ]];
  }

  panel_aspeto(tab) {
    const { player } = this.game;
    this.wardrobe = new Wardrobe(this.game, () => this.closePanel(), tab);
    player.play('vaidade');
    return ['Guarda-roupa', this.wardrobe.node];
  }

  /** Escurece, faz `change` às escuras e volta a clarear. */
  fade(change, { text = '', ms = 700 } = {}) {
    const { game } = this;
    if (game.paused) return;
    game.paused = true;
    game.input.clear();
    this.night.textContent = text;
    this.night.style.animationDuration = `${ms}ms`;
    this.night.hidden = false;
    setTimeout(change, ms * 0.5);
    setTimeout(() => {
      this.night.hidden = true;
      game.paused = false;
    }, ms);
  }

  /** Dormir: avança até às 7 h e tudo cresce entretanto. */
  sleep() {
    const { game } = this;
    this.fade(() => {
      game.clock.skip((31 - game.clock.hour) % 24 || 24);
      game.garden.grow(Infinity);
      game.events.emit('dormiu', {});
      game.persist();
    }, { text: 'Boa noite', ms: 2300 });
  }
}
