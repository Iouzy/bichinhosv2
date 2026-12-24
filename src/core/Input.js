const KEYS = {
  ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
};
const STICK_RADIUS = 52; // píxeis

/**
 * Teclado, rato e toque. No toque, o polegar esquerdo anda (o manípulo aparece
 * onde se toca) e o direito roda a câmara; dois dedos à direita fazem zoom.
 */
export class Input {
  constructor(canvas, game) {
    this.game = game;
    this.down = new Set();
    this.stick = null; // { id, x, y, dx, dy }
    this.looking = new Map();

    addEventListener('keydown', (e) => this.key(e));
    addEventListener('keyup', (e) => this.down.delete(e.code));
    addEventListener('blur', () => this.clear());
    canvas.addEventListener('pointerdown', (e) => this.pointerDown(e, canvas));
    canvas.addEventListener('pointermove', (e) => this.pointerMove(e));
    for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, (e) => this.pointerUp(e));
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      game.cam.zoom(Math.exp(e.deltaY * 0.0012), game.builder.active);
    }, { passive: false });
  }

  clear() {
    this.down.clear();
    this.stick = null;
    this.looking.clear();
  }

  key(e) {
    if (e.target.closest?.('input, textarea')) return;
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
    canvas.setPointerCapture(e.pointerId);
    canvas.focus();
    if (this.game.builder.active) return this.game.builder.pointerDown(e);
    if (!this.game.paused && e.pointerType === 'touch' && !this.stick && e.clientX < innerWidth * 0.45) {
      this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
    } else this.looking.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }

  pointerMove(e) {
    if (this.game.builder.active) return this.game.builder.pointerMove(e);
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
