import * as THREE from 'three';
import * as life from './needs.js';
import { findGift, giftWait, natureOf } from './nature.js';
import { createParcel } from './props.js';

const { min, max, hypot, atan2, sin, cos, exp, PI } = Math;
const pickOne = (list) => list[Math.floor(Math.random() * list.length)];
const flat = (a, b) => hypot(a.x - b.x, a.z - b.z);
const GRID_STEP = 0.35; // de quanto em quanto tempo pensa, em segundos

/** Um bicho com vida própria: decide, anda, sente e lembra-se. */
export class Critter {
  constructor(herd, state, body, home) {
    this.herd = herd;
    this.game = herd.game;
    this.state = state;
    this.body = body;
    this.home = home;
    this.position = body.group.position;
    body.group.rotation.order = 'YXZ';
    this.yaw = Math.random() * PI * 2;
    this.goal = null;
    this.wait = 1 + Math.random() * 3;
    this.think = Math.random() * GRID_STEP;
    this.task = null; // { kind: 'comer' | 'novelo' | 'festas' | 'fugir', t }
    this.stuck = 0;
    this.noted = false;
    this.emote = 0;
    this.pace = 0;
    this.asleep = false;
    this.boxed = false;
    this.gift = giftWait(state) * (0.4 + Math.random() * 0.6);
    body.setGrowth(state.growth);
    body.onEvent = null;
  }

  get id() { return this.state.id; }

  get species() { return this.state.species; }

  get name() { return this.state.name ?? this.body.species.name; }

  get adopted() { return this.state.adopted; }

  get sleeping() { return this.asleep; }

  /** Sala onde está, ou null se estiver na ilha. */
  get room() { return this.game.world.roomAt?.(this.position.x, this.position.z) ?? null; }

  place(x, z) {
    this.position.set(x, this.ground(x, z), z);
    this.state.x = x; this.state.z = z;
  }

  water(x, z) { return this.game.world.isWater(x, z); }

  ground(x, z) {
    const { world } = this.game;
    if (this.body.species.swims && this.water(x, z)) return world.surfaceAt?.(x, z) ?? world.waterLevel;
    return world.heightAt(x, z);
  }

  /** Vai ter a um sítio; ao chegar chama `done`. */
  go(x, z, { run = false, near = 0.12, done = null } = {}) {
    this.goal = { x, z, run, near, done };
    this.stuck = 0;
    this.wakeUp();
  }

  stop() { this.goal = null; this.pace = 0; }

  sleep(bed = null) { this.asleep = true; this.bed = bed; this.stop(); this.body.play('dormir'); this.body.lookAt(null); }

  wakeUp() {
    if (!this.asleep) return;
    this.asleep = false;
    this.bed = this.booked = null;
    this.body.play('parado');
    this.body.play('espreguicar');
  }

  begin(kind, data = {}) { this.dropGift(); this.task = { kind, t: 0, ...data }; this.wakeUp(); }

  /** Larga tudo o que tinha em mãos, sem deixar tigelas nem novelos para trás. */
  quit() {
    this.task?.bowl?.hide();
    this.task?.yarn?.hide();
    this.dropGift();
    this.task = null; this.asleep = false; this.bed = this.booked = null;
    this.body.play('parado');
  }

  // ---- decidir -------------------------------------------------------------

  update(dt, { night, player, playerSpeed, slot }) {
    const { state, body } = this;
    const d = flat(player, this.position);
    if (state.adopted) {
      life.drain(state, dt, { asleep: this.asleep });
      if (!this.asleep) this.gift -= dt;
      if (life.grow(state, dt)) this.herd.grew(this);
      body.setGrowth(state.growth);
    }

    // Se foste para longe de repente, larga o que estava a fazer e vai ter contigo.
    if (state.adopted && state.follow && this.task && d > (this.task.kind === 'esconder' ? 60 : 28)) { this.quit(); this.herd.fetch(this); }

    if (this.boxed) this.stayInBox(dt, d, player);
    else if (this.task) this.doTask(dt, player, playerSpeed);
    else if (this.herd.menu?.animal !== this) {
      this.wait -= dt;
      this.think -= dt;
      if (this.think <= 0) {
        this.think = GRID_STEP;
        if (state.adopted) this.decideAtHome(d, player, playerSpeed, night, slot);
        else this.decideWild(d, player, playerSpeed, night);
      }
    }

    if (!this.asleep && this.task?.kind !== 'fugir') body.lookAt(d < (state.adopted ? 5 : 7) ? this.herd.face : null);
    if (!this.task) body.setMood(state.adopted ? life.mood(state) : this.wildMood(d));
    this.move(dt);
    this.feelings(dt, d);
    state.x = this.position.x; state.z = this.position.z;
  }

  wildMood(d) {
    if (this.state.trust > 60) return 'feliz';
    if (this.species === 'cachorro' || this.species === 'ovelha' || (this.species === 'pato' && !this.herd.company())) return 'triste';
    return d < 7 ? 'curioso' : 'contente';
  }

  stayInBox(dt, d, player) {
    this.stop();
    if (d < 9) {
      this.yaw += angle(atan2(player.x - this.position.x, player.z - this.position.z) - this.yaw) * (1 - exp(-4 * dt));
      this.body.play('pedir');
      this.wait -= dt;
      if (this.wait < 0) { this.wait = 4 + Math.random() * 3; this.herd.speak(this); }
    } else this.body.play('sentar');
    this.body.setMood(d < 9 ? 'curioso' : 'contente');
  }

  decideAtHome(d, player, playerSpeed, night, slot) {
    const { state, body } = this;
    if (this.asleep) {
      const left = state.follow && d > 9;
      if ((state.needs.sono > 97 && !night) || (left && state.needs.sono > 25)) this.wakeUp();
      return;
    }
    if (state.follow) {
      // O lugar de cada um é atrás de ti, em meia-lua, para não se atropelarem.
      const a = this.herd.heading + PI + slot.angle, r = slot.r * (natureOf(state).near ?? 1);
      let x = player.x + sin(a) * r, z = player.z + cos(a) * r;
      if (!body.species.swims && this.water(x, z)) ({ x, z } = this.herd.shore(x, z, body.radius) ?? player);
      const off = hypot(x - this.position.x, z - this.position.z);
      if (d > 28) return this.herd.fetch(this);
      if (playerSpeed > 0.8 ? off > 0.5 && d > 1.3 : d > r + 1.8) {
        this.go(x, z, { run: d > 3.6 || playerSpeed > 4.5 });
        this.wait = 0.8 + Math.random() * 1.5;
        return;
      }
      if (playerSpeed > 0.8) return;
    }
    if (playerSpeed > 0.8) this.snug = false;
    // Quem já é teu amigo senta-se ao teu lado quando paras a olhar à volta.
    if (state.follow && state.bond >= 45 && this.herd.still > 6 && !this.snug && !this.onWater() && state.needs.sono > 25) return this.begin('companhia', { angle: slot.angle });
    if (this.goal || this.wait > 0 || body.action !== body.resting) return;
    // A coruja troca o dia pela noite.
    const bedtime = body.species.nocturnal ? !night && state.needs.sono < 45 : night && state.needs.sono < 85;
    if (state.needs.sono < 14 || bedtime) return this.goToBed();
    if (state.follow && this.gift <= 0 && state.bond >= 20 && !this.room && !night) return this.begin('prenda');
    if (playerSpeed < 0.8 && Math.random() < (natureOf(state).social ?? 0.4) && this.socialise()) return;
    this.idle(state.follow ? player : this.home, state.follow ? 2.6 : 5);
  }

  decideWild(d, player, playerSpeed, night) {
    const { state, body } = this;
    const { hour } = this.game.clock;
    // A coruja dorme de dia, mas acorda se lá fores com calma e comida.
    if (body.species.nocturnal && hour > 8 && hour < 16.5) {
      if (!this.asleep && d > 6 && !this.goal && body.action === body.resting) this.sleep();
      if (this.asleep) { if (d < 2.4) this.wakeUp(); return; }
    } else if (this.asleep) this.wakeUp();
    // Correr assusta quem ainda não te conhece, e o coelho mais do que todos.
    const shy = this.species === 'coelho' ? 6.5 : 3.6;
    if (this.species === 'ourico' ? this.hide(d, playerSpeed) : d < shy && playerSpeed > 4.8 && state.trust < 70) {
      return this.species === 'ourico' ? undefined : this.herd.scare(this);
    }
    if (d < 7 && !this.noted) {
      this.noted = true;
      this.herd.emote(this, 'espanto');
    } else if (d > 14) this.noted = false;
    if (d < 5 && playerSpeed < 3.6) {
      // O pato ganha coragem quando vens acompanhado.
      const company = this.species === 'pato' ? (this.herd.company() ? 2.4 : 0.5) : 1;
      const away = this.species === 'raposa' && this.behind();
      const pace = this.species === 'raposa' ? (away ? 2.8 : 0.4) : this.species === 'tartaruga' ? 1.8 : company;
      life.trust(state, GRID_STEP * 1.6 * pace, this.species === 'tartaruga' ? life.PATIENCE_TRUST : life.PRESENCE_TRUST);
      // A raposa só se chega quando pensa que ninguém a está a ver.
      if (away && d > 1.9 && !this.goal) return this.go(player.x + ((this.position.x - player.x) / d) * 1.5, player.z + ((this.position.z - player.z) / d) * 1.5);
      if (state.trust > 45 && d > 2 && !this.goal) {
        // Já com alguma confiança, vem espreitar mais de perto.
        const k = 1.6 / d;
        return this.go(player.x + (this.position.x - player.x) * k, player.z + (this.position.z - player.z) * k);
      }
      if (d < 2.6 && !this.goal) {
        if (this.wait < 0) { this.wait = 4 + Math.random() * 3; body.play(state.trust > 45 ? 'pedir' : 'sentar'); }
        return this.turnTo(player);
      }
    }
    if (this.goal || this.wait > 0 || body.action !== body.resting) return;
    this.idle(this.home, this.home.r * 0.7);
  }

  /** Estás de costas para este bicho? */
  behind() {
    const { yaw, position } = this.game.player;
    const dx = this.position.x - position.x, dz = this.position.z - position.z;
    return sin(yaw) * dx + cos(yaw) * dz < -0.25 * hypot(dx, dz);
  }

  /** O ouriço fecha-se numa bola até estares quieto um bocadinho. Devolve se está fechado. */
  hide(d, playerSpeed) {
    if (this.state.trust >= 70) return false;
    if (d < 5 && playerSpeed > 1 && !this.curled) {
      this.curled = true;
      this.stop();
      this.body.play('enrolar');
      this.herd.emote(this, 'espanto');
    }
    if (!this.curled) return false;
    this.calm = playerSpeed < 0.4 ? (this.calm ?? 0) + GRID_STEP : 0;
    if (this.calm > 2.6 || d > 8) {
      this.curled = false;
      this.calm = 0;
      this.wait = 2;
      this.body.play('parado');
      this.body.play('cheirar');
      if (d < 5) this.herd.addTrust(this, 5);
    }
    return this.curled;
  }

  idle(center, radius) {
    const { state, body } = this;
    this.wait = 3 + Math.random() * 5;
    if (Math.random() < (state.adopted ? natureOf(state).wander ?? 0.45 : 0.45)) {
      const a = Math.random() * PI * 2, r = radius * (0.35 + 0.65 * Math.random());
      const x = center.x + sin(a) * r, z = center.z + cos(a) * r;
      if (body.species.swims || !this.water(x, z)) this.go(x, z);
      return;
    }
    const need = life.lowest(state);
    if (state.adopted && state.needs[need] < 40 && Math.random() < 0.5) {
      body.play(need === 'sono' ? 'deitar' : 'pedir');
      if (need !== 'sono') this.herd.speak(this);
      return;
    }
    const options = ['sentar', 'sentar', 'lavar', 'cheirar', 'cocar', 'espreguicar', 'deitar', 'parado'];
    if (state.adopted && state.needs.diversao > 60) options.push('brincar', 'rebolar', 'saltar');
    if (state.adopted) options.push(...natureOf(state).habits, ...natureOf(state).habits);
    if (this.onWater()) return;
    body.play(pickOne(options));
  }

  /** Procura um amigo ou um brinquedo por perto. */
  socialise() {
    if (this.onWater() || this.state.needs.sono < 30) return false;
    if (Math.random() < 0.3 && this.herd.playTogether?.(this)) return true;
    const pal = this.herd.palFor(this);
    if (pal && Math.random() < 0.65) {
      if (Math.random() < 0.5) this.herd.chaseGame(this, pal);
      else this.herd.greet(this, pal);
      return true;
    }
    const toy = this.herd.toyFor(this);
    if (!toy) return false;
    this.go(toy.x, toy.z, { near: toy.r + this.body.radius * 0.8, done: () => {
      if (flat(toy, this.position) > toy.r + 1) return;
      this.yaw = atan2(toy.x - this.position.x, toy.z - this.position.z);
      this.body.play(toy.type === 'arranhador' ? 'arranhar' : 'brincar');
      this.state.needs.diversao = min(100, this.state.needs.diversao + 12);
      this.wait = 4;
    } });
    return true;
  }

  goToBed() {
    const bed = this.herd.bedFor(this);
    this.booked = bed;
    if (!bed || flat(bed, this.position) < 0.4) return this.sleep(bed);
    const path = [bed.door ?? bed];
    if (bed.door) {
      // Quem vem de trás da casota dá a volta por um dos lados.
      const fx = sin(bed.yaw), fz = cos(bed.yaw), dx = this.position.x - bed.item.x, dz = this.position.z - bed.item.z;
      if (dx * fx + dz * fz < 0.9) {
        const s = dx * fz - dz * fx < 0 ? -1.6 : 1.6;
        path.unshift({ x: bed.item.x + fz * s, z: bed.item.z - fx * s }, { x: bed.item.x + fz * s * 0.8 + fx * 1.2, z: bed.item.z - fx * s * 0.8 + fz * 1.2 });
      }
    }
    this.begin('cama', { bed, path });
  }

  /** A caminho da cama; se te fores embora, vai atrás de ti. */
  toBed(player, playerSpeed) {
    const { task } = this;
    if (this.state.follow && playerSpeed > 0.8 && flat(player, this.position) > 3.5) {
      this.task = this.booked = null;
      this.stop();
    } else if (!this.goal && task.path.length && task.t < 16) {
      const at = task.path.shift();
      this.go(at.x, at.z, { near: task.path.length ? 0.3 : task.bed.near ?? 0.45 });
    } else if (!this.goal || task.t > 16) {
      this.task = null;
      const there = flat(task.bed, this.position) < 1.5;
      if (!there) this.booked = null;
      this.sleep(there ? task.bed : null);
    }
  }

  // ---- fazer ---------------------------------------------------------------

  doTask(dt, player, playerSpeed = 0) {
    const { task, body } = this;
    task.t += dt;
    switch (task.kind) {
      case 'festas':
        // Num abraço encosta-se mesmo a ti.
        if (task.hug && task.t < 1.2 && flat(player, this.position) > body.radius + 0.42) this.go(player.x, player.z, { near: body.radius + 0.4 });
        else { this.stop(); this.turnTo(player, dt); }
        if (task.t > 3) this.task = null;
        break;
      case 'comer':
        if (!task.eating) {
          if (this.goal && task.t < 7) break;
          if (flat(task.at, this.position) > task.reach + 0.12 && task.t < 7) { this.go(task.at.x, task.at.z, { run: true, near: task.reach }); break; }
          this.stop();
          task.eating = true; task.t = 0;
          body.play('comer');
        }
        this.turnTo(task.at, dt);
        task.bowl.left(max(0, 1 - task.t / 4));
        if (Math.random() < dt * 5) this.herd.effects.emit('migalha', task.bowl.group.position, { size: 0.028, life: 0.6, up: 0.9, spread: 0.05, gravity: 5 });
        if (task.t > 4.2) {
          task.bowl.hide();
          this.task = null;
          body.play('parado');
          body.play(pickOne(['lavar', 'saltar', 'festas']));
          this.wait = 3;
          task.done?.();
        }
        break;
      case 'novelo': this.chase(dt); break;
      case 'apanhada': this.tag(dt); break;
      case 'ola': this.sayHello(dt); break;
      case 'cama': this.toBed(player, playerSpeed); break;
      case 'jogo': if (task.game.ended) this.task = null; else task.game.guide(this, dt); break;
      case 'esconder': this.hideOut(dt, player); break;
      case 'companhia': this.keepCompany(player, playerSpeed); break;
      case 'regresso': this.comeBack(player); break;
      case 'prenda': this.bringGift(player); break;
      case 'truque': this.showTrick(dt, player); break;
      case 'fugir':
        if (!this.goal || task.t > 4) {
          this.task = null;
          this.stop();
          if (body.species.ball) { body.play('enrolar'); this.wait = 5; }
        }
        break;
      default: this.task = null;
    }
  }

  /** Escondido, muito quieto. De vez em quando não resiste a dar sinal. */
  hideOut(dt, player) {
    const { task, body, herd } = this;
    const d = flat(player, this.position);
    if (!task.hidden) {
      if (!task.ran) { task.ran = true; this.go(task.at.x, task.at.z, { run: true, near: 0.25 }); return; }
      if (this.goal && task.t < 8) return;
      this.stop();
      task.hidden = true; task.t = 0; task.hint = 7; task.band = null;
      body.play('sentar');
      return;
    }
    body.lookAt(d < 6 ? herd.face : null);
    if (d < 1.9) {
      this.task = null;
      this.wait = 3;
      body.play('parado');
      body.play('saltar');
      herd.found(this, task.t);
      return;
    }
    if (task.t > 90) {
      herd.found(this, null);
      this.begin('regresso', { delay: 0 });
      return;
    }
    task.hint -= dt;
    if (task.hint > 0) return;
    task.hint = 6;
    herd.speak(this);
    body.play('sentar');
    const band = d < 5 ? 'Quente, quente! 🔥' : d < 10 ? 'Morno… 🌤️' : 'Frio, frio… ❄️';
    if (band !== task.band) this.game.notify(band);
    task.band = band;
  }

  /** Encosta-se e fica a ver a paisagem contigo, até te levantares. */
  keepCompany(player, playerSpeed) {
    const { task, body, herd } = this;
    if (playerSpeed > 0.5 || task.t > 40) { this.task = null; this.stop(); this.wait = 1; body.play('parado'); this.snug = task.t > 40; return; }
    if (!task.seat) {
      const side = task.angle >= 0 ? 1 : -1, a = this.game.player.yaw + side * (1.15 + Math.abs(task.angle) * 0.9);
      const r = body.radius + 0.5;
      const at = { x: player.x + sin(a) * r, z: player.z + cos(a) * r };
      task.seat = body.species.swims || !this.water(at.x, at.z) ? at : herd.shore(at.x, at.z, body.radius) ?? at;
      this.go(task.seat.x, task.seat.z, { near: 0.18 });
    } else if (!this.goal) {
      // Vira-se para onde tu olhas.
      const { yaw } = this.game.player;
      this.turnTo({ x: this.position.x + sin(yaw), z: this.position.z + cos(yaw) });
      if (!task.sat) {
        task.sat = true;
        body.play('sentar');
        body.setMood('feliz');
        herd.emote(this, 'coracao');
        this.state.needs.carinho = min(100, this.state.needs.carinho + 8);
        const { hour } = this.game.clock;
        if (hour > 17.8 && hour < 20 && !this.room) herd.remember(this, 'porsol');
      }
    }
  }

  /** Corre para ti e salta de contente. */
  comeBack(player) {
    const { task, body } = this;
    body.setMood('apaixonado');
    if (task.t < task.delay) return;
    if (!task.met) {
      if (flat(player, this.position) > body.radius + 0.9 && task.t < 7) { this.go(player.x, player.z, { run: true, near: body.radius + 0.8 }); return; }
      task.met = true; task.t = task.delay;
      this.stop();
      body.play('saltar');
      this.herd.effects.burst('coracao', body.above(), 6, { spread: 0.3 });
      return;
    }
    this.turnTo(player);
    if (task.t < task.delay + 1.1) return;
    this.task = null;
    this.wait = 2;
    body.play('festas');
    task.done?.();
  }

  /** Vai farejar ali ao lado, encontra qualquer coisa e volta com ela na boca. */
  bringGift(player) {
    const { task, body } = this;
    const near = body.radius + 0.75;
    if (!task.spot) {
      const a = Math.random() * PI * 2, r = 3 + Math.random() * 2.5;
      task.spot = this.herd.shore(player.x + sin(a) * r, player.z + cos(a) * r, body.radius) ?? { x: player.x, z: player.z };
      this.go(task.spot.x, task.spot.z, { run: true, near: 0.3, done: () => { task.there = true; } });
    } else if (!task.parcel) {
      if (!task.there && task.t < 8) return;
      if (!task.sniffing) { task.sniffing = true; task.t = 0; this.stop(); body.play('cheirar'); return; }
      if (task.t < 2.6) return;
      task.parcel = createParcel('#e2574c');
      const mouth = body.species.face.mouth?.at ?? [0, body.species.height * 0.6, body.species.height * 0.5];
      task.parcel.position.set(mouth[0], mouth[1] - 0.012, mouth[2] + 0.03).sub(body.bones.head.userData.at);
      body.bones.head.add(task.parcel);
      task.t = 0;
    } else if (flat(player, this.position) > near && task.t < 12) {
      this.go(player.x, player.z, { run: true, near: near - 0.1 });
    } else {
      this.dropGift();
      this.task = null;
      this.stop();
      this.wait = 3;
      this.gift = giftWait(this.state);
      this.turnTo(player);
      // Se te afastaste demais, fica para a próxima.
      if (flat(player, this.position) < 5) this.herd.receive(this, findGift());
    }
  }

  dropGift() {
    const { parcel } = this.task ?? {};
    if (!parcel) return;
    parcel.removeFromParent();
    parcel.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  }

  /** Faz o truque virado para ti; quando ainda está a aprender, às vezes baralha-se. */
  showTrick(dt, player) {
    const { task, body } = this;
    this.stop();
    if (task.t < 0) return;
    if (!task.shown) {
      this.turnTo(player, dt);
      if (task.t < 0.45) return;
      task.shown = true; task.t = 0;
      body.play('parado');
      body.play(task.ok ? task.trick.pose : pickOne(['cocar', 'cheirar', 'falar']));
      return;
    }
    if (task.t < (task.ok ? task.trick.hold : 2)) return;
    this.task = null;
    this.wait = 3;
    body.play('parado');
    task.done?.();
  }

  /** Um foge e o outro corre atrás; a meio trocam. */
  tag(dt) {
    const { task, body } = this, { pal } = task;
    if (task.t > 8 || pal.task?.kind !== 'apanhada' || pal.task.pal !== this) {
      this.task = null;
      this.stop();
      body.play(Math.random() < 0.5 ? 'saltar' : 'rebolar');
      this.state.needs.diversao = min(100, this.state.needs.diversao + 15);
      if (task.lead && task.t > 8) this.herd.befriend(this, pal);
      this.wait = 3;
      return;
    }
    body.setMood('feliz');
    const running = task.t < 4 ? task.lead : !task.lead;
    if (!running) { this.go(pal.position.x, pal.position.z, { run: true, near: 0.6 }); return; }
    if (this.goal) return;
    task.angle += 1.1 + Math.random() * 0.6;
    const r = 1.8 + Math.random(), x = task.at.x + sin(task.angle) * r, z = task.at.z + cos(task.angle) * r;
    if (!this.water(x, z)) this.go(x, z, { run: true, near: 0.4 });
  }

  /** Dois bichos encostam o nariz e ficam contentes. */
  sayHello(dt) {
    const { task, body } = this, { pal } = task;
    const reach = body.radius + pal.body.radius + 0.22;
    if (!task.met) {
      if (flat(pal.position, this.position) > reach + 0.15 && task.t < 5) {
        if (task.lead) this.go(pal.position.x, pal.position.z, { near: reach }); else this.turnTo(pal.position, dt);
        return;
      }
      task.met = true; task.t = 0;
      this.stop();
      body.play(task.lead ? 'cheirar' : 'festas');
      if (task.lead) this.herd.effects.burst('coracao', body.above(), 3);
    }
    this.turnTo(pal.position, dt);
    if (task.t > 3) { if (task.lead) this.herd.befriend(this, pal); this.task = null; this.wait = 2; this.state.needs.carinho = min(100, this.state.needs.carinho + 6); }
  }

  chase(dt) {
    const { task, body } = this, ball = task.yarn;
    const at = ball.mesh.position;
    const d = flat(at, this.position);
    if (body.action === 'brincar') { this.stop(); this.turnTo(at, dt); if (body.time > 1.4 && !task.hit) this.kick(ball); return; }
    task.hit = false;
    if (task.count >= 3 || task.t > 16) {
      ball.hide();
      this.task = null;
      this.stop();
      body.play('saltar');
      this.wait = 2;
      return;
    }
    if (d > body.radius + 0.28) this.go(at.x, at.z, { run: d > 0.9, near: body.radius + 0.24 });
    else { this.stop(); body.play('brincar'); }
  }

  kick(ball) {
    const { task } = this;
    task.hit = true;
    task.count++;
    const dir = ball.mesh.position.clone().sub(this.position);
    dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), (Math.random() - 0.5) * 1.6);
    ball.throw(ball.mesh.position, dir, 1.7 + Math.random());
    this.herd.effects.burst('estrela', ball.mesh.position, 3, { size: 0.08, life: 0.7 });
  }

  // ---- andar ---------------------------------------------------------------

  onWater() { return !!this.body.species.swims && this.water(this.position.x, this.position.z); }

  turnTo(at, dt = GRID_STEP) {
    this.yaw += angle(atan2(at.x - this.position.x, at.z - this.position.z) - this.yaw) * (1 - exp(-6 * dt));
  }

  move(dt) {
    const { position: p, body } = this;
    const { species } = body;
    // Quem não nada e foi parar à água volta logo para terra.
    const wet = !species.swims && !this.boxed && this.water(p.x, p.z);
    if (wet) {
      this.rescue ??= this.herd.shore(p.x, p.z, body.radius) ?? this.game.player.position.clone();
      this.soaked = (this.soaked ?? 0) + dt;
      if (this.soaked > 5) this.place(this.rescue.x, this.rescue.z);
      else if (this.goal?.x !== this.rescue.x || this.goal.z !== this.rescue.z) this.go(this.rescue.x, this.rescue.z, { run: true, near: 0.1 });
    } else { this.rescue = null; this.soaked = 0; }
    const { goal } = this;
    let speed = 0;
    if (goal) {
      const dx = goal.x - p.x, dz = goal.z - p.z, d = hypot(dx, dz);
      if (d < goal.near) {
        this.stop();
        goal.done?.();
      } else {
        const want = atan2(dx, dz) + (this.detour ?? 0);
        const turn = angle(want - this.yaw);
        this.yaw += turn * (1 - exp(-(goal.run ? 9 : 6) * dt));
        // Correr tem de chegar para acompanhar quem corre.
        const top = goal.run ? max(species.runSpeed * 1.4, min(7.5, d * 1.7)) : species.walk * 1.5;
        speed = min(top, d * 4 + 0.15) * max(0.15, cos(turn));
        if (this.onWater()) speed = min(speed, goal.run ? 2.2 : 0.5);
      }
    }
    this.pace += (speed - this.pace) * (1 - exp(-8 * dt));
    if (this.pace < 0.01) this.pace = 0;

    const x0 = p.x, z0 = p.z;
    if (this.pace > 0) {
      const x = p.x + sin(this.yaw) * this.pace * dt, z = p.z + cos(this.yaw) * this.pace * dt;
      if (species.swims || !this.water(x, z) || this.water(p.x, p.z)) { p.x = x; p.z = z; }
    }
    if (!this.boxed && !this.asleep) {
      this.herd.spread(this, dt);
      this.game.world.resolve(p, body.radius);
      if (!species.swims && this.water(p.x, p.z) && !this.water(x0, z0)) { p.x = x0; p.z = z0; }
    }
    if (this.asleep && this.bed) {
      const k = 1 - exp(-3 * dt);
      p.x += (this.bed.x - p.x) * k; p.z += (this.bed.z - p.z) * k;
      if (this.bed.yaw !== undefined) this.yaw += angle(this.bed.yaw - this.yaw) * k;
    }
    const moved = dt && !this.asleep ? hypot(p.x - x0, p.z - z0) / dt : 0;

    if (this.goal) {
      // Preso num obstáculo: contorna para um lado; se não der, desiste.
      if (moved < this.pace * 0.35 || moved < 0.04) this.stuck += dt; else { this.stuck = max(0, this.stuck - dt * 2); if (!this.stuck) this.detour = 0; }
      if (this.stuck > 0.35 && !this.detour) this.detour = Math.random() < 0.5 ? 1.2 : -1.2;
      if (this.stuck > 2.5) { this.goal.done?.(); this.stop(); this.detour = 0; }
    } else this.detour = 0;

    const swim = this.onWater();
    if (swim && body.action !== 'nadar' && !this.task?.eating) body.play('nadar');
    else if (!swim && body.action === 'nadar') body.play('parado');

    let y = this.ground(p.x, p.z) + (this.boxed ? this.herd.boxLift : this.asleep ? this.bed?.lift ?? 0 : 0);
    if (wet) y = max(y, (this.game.world.surfaceAt?.(p.x, p.z) ?? this.game.world.waterLevel) - body.radius * 0.4);
    p.y += (y - p.y) * (1 - exp(-16 * dt));
    const g = body.group, ahead = 0.3;
    g.rotation.y += angle(this.yaw - g.rotation.y) * (1 - exp(-14 * dt));
    if (!swim) {
      const sx = sin(g.rotation.y) * ahead, sz = cos(g.rotation.y) * ahead;
      const slope = -atan2(this.ground(p.x + sx, p.z + sz) - this.ground(p.x - sx, p.z - sz), ahead * 2);
      const tilt = this.boxed ? 0 : max(-0.5, min(0.5, slope));
      g.rotation.x += (tilt - g.rotation.x) * (1 - exp(-10 * dt));
    } else g.rotation.x *= exp(-6 * dt);
    body.setSpeed(min(moved, this.pace * 1.2 + 0.02) > 0.04 ? moved : 0);
  }

  feelings(dt, d) {
    this.emote -= dt;
    if (this.emote > 0 || d > 22) return;
    if (this.asleep) { this.emote = 1.5; this.herd.emote(this, 'zzz'); }
    else if (this.state.adopted && this.state.bond > 60 && d < 2.5 && !this.goal) { this.emote = 6 + Math.random() * 8; this.herd.emote(this, 'coracao'); }
  }
}

function angle(a) { return atan2(sin(a), cos(a)); }
