import * as THREE from 'three';
import { Person } from './Person.js';

const WALK = 3.4;
const RUN = 6.2;
export const PLAYER_RADIUS = 0.3;

export class Player {
  constructor(game) {
    this.game = game;
    this.person = new Person(game.save.look);
    this.object = this.person.object;
    this.position = this.object.position;
    this.velocity = new THREE.Vector3();
    this.yaw = game.world.spawn.yaw;
    // Quem gravou numa sala que já não existe acorda em casa.
    const kept = game.save.player;
    const at = kept && !(kept.x > 800 && !game.world.roomAt(kept.x)) ? kept : game.world.spawn;
    this.position.set(at.x, game.world.heightAt(at.x, at.z), at.z);
    this.object.rotation.y = this.yaw;
  }

  get speed() {
    return Math.hypot(this.velocity.x, this.velocity.z);
  }

  play(gesture) {
    this.person.play(gesture);
  }

  face({ x, z }) {
    this.yaw = Math.atan2(x - this.position.x, z - this.position.z);
  }

  /** Senta-se num móvel, virado para onde ele está virado. Levanta-se ao andar. */
  sit({ x, z, yaw, seat }) {
    this.seat = seat;
    this.back = { x: this.position.x, z: this.position.z };
    this.yaw = this.object.rotation.y = yaw;
    this.velocity.set(0, 0, 0);
    this.position.set(x + Math.sin(yaw) * seat.z, this.game.world.heightAt(x, z), z + Math.cos(yaw) * seat.z);
    this.person.speed = 0;
    this.person.sit(seat.y);
  }

  stand() {
    if (!this.seat) return;
    this.seat = null;
    this.position.x = this.back.x;
    this.position.z = this.back.z;
    this.person.stop();
  }

  setLook(look) {
    this.game.save.look = look;
    this.person.setLook(look);
  }

  update(dt, move, camYaw) {
    const { world } = this.game;
    if (this.seat && (this.seat.hold || (!move.x && !move.z))) return this.person.animate(dt);
    this.stand();
    if (move.x || move.z) this.person.stop();
    const max = move.run ? RUN : WALK;
    const wantX = (move.x * Math.cos(camYaw) + move.z * Math.sin(camYaw)) * max;
    const wantZ = (move.z * Math.cos(camYaw) - move.x * Math.sin(camYaw)) * max;
    const k = 1 - Math.exp(-dt * 11);
    this.velocity.x += (wantX - this.velocity.x) * k;
    this.velocity.z += (wantZ - this.velocity.z) * k;

    // Cada eixo à parte, para deslizar ao longo da água em vez de parar.
    const { position: p, velocity: v } = this;
    const px = p.x;
    const pz = p.z;
    if (!world.isWater(p.x + v.x * dt, p.z)) p.x += v.x * dt;
    if (!world.isWater(p.x, p.z + v.z * dt)) p.z += v.z * dt;
    world.resolve(p, PLAYER_RADIUS);
    if (world.isWater(p.x, p.z) && !world.isWater(px, pz)) p.set(px, p.y, pz);
    p.y = THREE.MathUtils.damp(p.y, world.heightAt(p.x, p.z), 18, dt);

    const travelled = Math.hypot(p.x - px, p.z - pz);
    if (move.x || move.z) this.yaw = Math.atan2(wantX, wantZ);
    const turn = Math.atan2(Math.sin(this.yaw - this.object.rotation.y), Math.cos(this.yaw - this.object.rotation.y));
    this.object.rotation.y += turn * (1 - Math.exp(-dt * 12));
    this.person.speed = dt ? Math.min(this.speed, travelled / dt) : 0;
    this.person.animate(dt);
  }
}
