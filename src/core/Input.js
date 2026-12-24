const KEYS = {
  ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
};
const STICK_RADIUS = 52; // píxeis
const MAX_JUMP = 160; // píxeis por evento: às vezes o navegador inventa saltos
const SETTLE = 120; // ms depois de prender o rato em que o primeiro salto não conta
const EDGE = 0.03; // margem da janela, em fração da largura
const EDGE_SPEED = 420; // píxeis por segundo

/**
 * Teclado, rato e toque. No toque, o polegar esquerdo anda (o manípulo aparece
 * onde se toca) e o direito roda a câmara; dois dedos à direita fazem zoom.
 * Com o rato basta mexê-lo para olhar à volta: fica preso ao jogo, e Esc solta-o.
 * Um clique no jogo volta a prendê-lo.
 */
export class Input {
  constructor(canvas, game) {
    this.game = game;
    this.canvas = canvas;
    this.loose = false; // o navegador não deixou prender o rato, mas ele roda a câmara na mesma
    this.edge = 0;
    this.lockedAt = 0;
    this.told = false; // já se disse como se solta o rato
    this.down = new Set();
    this.stick = null; // { id, x, y, dx, dy }
    this.looking = new Map();

    addEventListener('keydown', (e) => this.key(e));
    addEventListener('keyup', (e) => this.down.delete(e.code));
    addEventListener('blur', () => this.clear());
    canvas.addEventListener('pointerdown', (e) => this.pointerDown(e, canvas));
    canvas.addEventListener('pointermove', (e) => this.pointerMove(e));
    for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, (e) => this.pointerUp(e));
    document.addEventListener('pointerlockchange', () => {
      this.looking.clear();
      if (!this.locked) return;
      this.lockedAt = performance.now();
      this.explain();
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      game.cam.zoom(Math.exp(e.deltaY * 0.0012), game.builder.active);
    }, { passive: false });
  }

  get locked() {
    return document.pointerLockElement === this.canvas;
  }

  /** O rato roda a câmara sem se carregar em nada. */
  get steering() {
    return this.locked || this.loose;
  }

  /**
   * Prende o rato ao jogo. Onde o navegador não deixar, o cursor só se esconde,
   * e encostado à margem da janela continua a rodar.
   */
  async lock() {
    if (this.steering || matchMedia('(pointer: coarse)').matches) return;
    try {
      await this.canvas.requestPointerLock();
    } catch {
      // Uma janela aberta entretanto precisa do cursor.
      if (!this.game.paused && !this.game.builder.active) this.steer(true);
    }
  }

  steer(on) {
    this.loose = on;
    this.edge = 0;
    this.looking.clear();
    if (on) this.explain();
  }

  release() {
    if (this.locked) document.exitPointerLock();
    this.steer(false);
  }

  explain() {
    if (this.told) return;
    this.told = true;
    this.game.notify('🖱️ Mexe o rato para olhar à volta. Esc solta-o, para usares os botões.');
  }

  /** Devolve o cursor quando há janelas, obras ou móveis na mão, e prende-o outra vez a seguir. */
  update(dt) {
    const { paused, builder, decor, waiting, cam } = this.game;
    const pointing = waiting || paused || builder.active || !!decor.held;
    if (pointing && this.steering) {
      this.resume = true;
      this.release();
    } else if (!pointing && this.resume) {
      this.resume = false;
      this.lock();
    }
    if (this.loose && this.edge) cam.rotate(this.edge * EDGE_SPEED * dt, 0);
    this.canvas.classList.toggle('a-olhar', this.loose || (!pointing && this.looking.size > 0));
  }

  clear() {
    this.down.clear();
    this.stick = null;
    this.looking.clear();
  }

  key(e) {
    if (e.target.closest?.('input, textarea')) return;
    if (e.code === 'Escape' && this.loose) return this.steer(false);
    if (e.code === 'Escape') return this.game.builder.active ? this.game.builder.close() : this.game.hud.closePanel();
    if (this.game.paused || e.ctrlKey || e.metaKey || e.altKey) return;
    if (KEYS[e.code]) e.preventDefault();
    this.down.add(e.code);
    if (e.repeat) return;
    if (this.game.builder.active) return void (e.code === 'KeyR' && (this.game.decor.held ? this.game.decor.turn() : this.game.builder.turn(1)));
    if (e.code === 'KeyX') return this.game.builder.open();
    if (e.code === 'KeyE' || e.code === 'Space') {
      e.preventDefault();
      this.game.doAction(0);
    } else if (/^Digit[1-9]$/.test(e.code)) this.game.doAction(Number(e.code.slice(5)) - 1);
    else if (e.code === 'KeyC') this.game.hud.openPanel('oficina');
    else if (e.code === 'KeyG') this.game.hud.openPanel('aspeto');
    else if (e.code === 'KeyB') this.game.hud.openPanel('mochila');
    else if (e.code === 'KeyJ') this.game.hud.openPanel('diario');
    else if (e.code === 'KeyM') this.game.hud.openPanel('mapa');
    else if (e.code === 'KeyV') this.game.hud.openPanel('visitas');
  }

  pointerDown(e, canvas) {
    canvas.focus();
    if (this.steering) return;
    canvas.setPointerCapture(e.pointerId);
    if (this.game.builder.active) return this.game.builder.pointerDown(e);
    if (!this.game.paused && e.pointerType === 'touch' && !this.stick && e.clientX < innerWidth * 0.45) {
      this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
    } else this.looking.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (e.pointerType === 'mouse' && !this.game.paused && !this.game.decor.held) this.lock();
  }

  pointerMove(e) {
    if (this.game.builder.active) return this.game.builder.pointerMove(e);
    if (this.steering && e.pointerType !== 'touch') {
      const { clientX: x } = e;
      this.edge = this.locked ? 0 : x < innerWidth * EDGE ? -1 : x > innerWidth * (1 - EDGE) ? 1 : 0;
      if (performance.now() - this.lockedAt < SETTLE) return;
      const clamp = (v) => Math.max(-MAX_JUMP, Math.min(MAX_JUMP, v));
      return this.game.cam.rotate(clamp(e.movementX), clamp(e.movementY));
    }
    if (this.stick?.id === e.pointerId) {
      const dx = e.clientX - this.stick.x;
      const dy = e.clientY - this.stick.y;
      const k = 1 / Math.max(STICK_RADIUS, Math.hypot(dx, dy));
      this.stick.dx = dx * k;
      this.stick.dy = dy * k;
      return;
    }
    const last = this.looking.get(e.pointerId);
    if (!last) return;
    if (this.looking.size === 2) {
      const other = [...this.looking].find(([id]) => id !== e.pointerId)[1];
      const before = Math.hypot(last.x - other.x, last.y - other.y);
      const after = Math.hypot(e.clientX - other.x, e.clientY - other.y);
      if (after > 0) this.game.cam.zoom(before / after);
    } else this.game.cam.rotate(e.clientX - last.x, e.clientY - last.y);
    last.x = e.clientX;
    last.y = e.clientY;
  }

  pointerUp(e) {
    if (this.game.builder.active) return this.game.builder.pointerUp(e);
    if (this.stick?.id === e.pointerId) this.stick = null;
    this.looking.delete(e.pointerId);
  }

  /** Direção pedida, relativa à câmara, com comprimento até 1, e se é para correr. */
  move() {
    let x = 0;
    let z = 0;
    for (const code of this.down) {
      if (!KEYS[code]) continue;
      x += KEYS[code][0];
      z += KEYS[code][1];
    }
    let run = this.down.has('ShiftLeft') || this.down.has('ShiftRight');
    if (this.stick) {
      x = this.stick.dx;
      z = this.stick.dy;
      run = Math.hypot(x, z) > 0.92;
    }
    const len = Math.hypot(x, z);
    if (len > 1) {
      x /= len;
      z /= len;
    }
    return { x, z, run };
  }
}
