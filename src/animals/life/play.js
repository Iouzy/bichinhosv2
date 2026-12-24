const TAU = Math.PI * 2;
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/** Há chão livre e seco à volta deste ponto? `blocked(x, z)` diz se um sítio não serve. */
export function hasRoom({ x, z }, r, blocked, n = 10) {
  for (let i = 0; i < n; i++) if (blocked(x + Math.sin((i / n) * TAU) * r, z + Math.cos((i / n) * TAU) * r)) return false;
  return !blocked(x, z);
}

/** Tamanho da roda para caberem todos sem se pisarem. */
export const ringRadius = (radii, inside = 0.7) => Math.max(inside + Math.max(...radii) + 0.45, radii.reduce((sum, r) => sum + r * 2 + 0.35, 0) / TAU);

const slowest = (members) => Math.min(...members.map((c) => c.body.species.walk)) * 1.25;

/** Uma brincadeira de vários bichos. O bando conta o tempo e cada bicho pergunta para onde vai. */
class Game {
  constructor(members, done) { Object.assign(this, { members, done, t: 0, phase: 0 }); }

  /** Quem larga o jogo deixa os outros continuar, se ainda chegarem para isso. */
  step(dt) {
    this.t += dt;
    this.members = this.members.filter((c) => c.task?.game === this);
    if (this.members.length < this.least || this.over()) this.end(this.members.length >= this.least);
    return !this.ended;
  }

  next() { this.phase++; this.t = 0; }

  end(happy) {
    this.ended = true;
    for (const c of this.members) {
      c.task = null;
      c.stop();
      c.wait = 2 + Math.random() * 2;
      if (happy) c.state.needs.diversao = Math.min(100, c.state.needs.diversao + 25);
    }
    this.done?.(happy, this.members);
  }
}

/** Dão a volta em roda e acabam a dançar. Com `player`, a roda é à tua volta. */
export class Ring extends Game {
  constructor(members, center, { player = null, done = null } = {}) {
    super(members, done);
    this.center = { x: center.x, z: center.z };
    this.player = player;
    this.least = player ? 1 : 2;
    this.r = ringRadius(members.map((c) => c.body.radius), player ? 0.7 : 0.1);
    this.base = Math.atan2(members[0].position.x - center.x, members[0].position.z - center.z);
    this.turned = 0;
  }

  spot(i, ahead = 0) {
    const a = this.base + this.turned + ahead + (i / this.members.length) * TAU;
    return { x: this.center.x + Math.sin(a) * this.r, z: this.center.z + Math.cos(a) * this.r };
  }

  step(dt) {
    if (this.phase === 1) this.turned += (slowest(this.members) / this.r) * dt * Math.min(1, this.t);
    return super.step(dt);
  }

  over() {
    if (this.player && flat(this.player, this.center) > this.r + 0.6) return true;
    if (this.phase === 0 && (this.t > 6 || this.members.every((c, i) => flat(c.position, this.spot(i)) < 0.35))) this.next();
    else if (this.phase === 1 && this.t > 9) this.next();
    return this.phase === 2 && this.t > 4.4;
  }

  guide(c, dt) {
    const i = this.members.indexOf(c);
    c.body.setMood('feliz');
    if (this.phase === 2) {
      if (c.goal) { c.stop(); c.body.play('dancar'); }
      c.turnTo(this.center, dt);
      return;
    }
    const at = this.spot(i, this.phase ? 0.35 : 0);
    if (this.phase || flat(c.position, at) > 0.3) c.go(at.x, at.z, { run: !this.phase, near: 0.05 });
    else { c.stop(); c.turnTo(this.center, dt); }
  }
}

/** Um à frente, os outros atrás em fila, aos esses. */
export class Train extends Game {
  constructor(members, path, done = null) {
    super(members, done);
    this.least = 2;
    this.path = path;
  }

  over() { return this.t > 16 || (!this.path.length && !this.members[0].goal); }

  guide(c) {
    const i = this.members.indexOf(c);
    c.body.setMood('feliz');
    if (i > 0) {
      const ahead = this.members[i - 1], near = ahead.body.radius + c.body.radius + 0.18;
      if (flat(ahead.position, c.position) > near + 0.1) c.go(ahead.position.x, ahead.position.z, { near, run: flat(ahead.position, c.position) > near + 1 });
    } else if (!c.goal && this.path.length) {
      const at = this.path.shift();
      c.go(at.x, at.z, { near: 0.3 });
    }
  }
}
