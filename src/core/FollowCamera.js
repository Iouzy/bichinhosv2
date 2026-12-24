import * as THREE from 'three';

const MIN_DIST = 3;
const MAX_DIST = 18;
const HEAD = 1.1; // altura para onde a câmara olha

/** Câmara em 3.ª pessoa: roda à volta do jogador e nunca entra no chão. */
export class FollowCamera {
  constructor() {
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 900);
    this.yaw = 0;
    this.pitch = 0.42;
    this.dist = 9;
    this.smoothDist = 9;
    this.target = new THREE.Vector3();
  }

  setAspect(aspect) {
    this.camera.aspect = aspect;
    this.camera.fov = aspect < 1 ? 55 : 42; // ao alto vê-se pouco para os lados
    this.camera.updateProjectionMatrix();
  }

  reset(pos, yaw) {
    this.target.copy(pos);
    this.yaw = yaw;
  }

  rotate(dx, dy) {
    this.yaw -= dx * 0.006;
    this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.004, 0.08, 1.25);
  }

  zoom(factor) {
    this.dist = THREE.MathUtils.clamp(this.dist * factor, MIN_DIST, MAX_DIST);
  }

  /** Põe-se à frente do jogador, para se ver a mudança de aspeto. */
  lookAtFace(player) {
    this.yaw = player.yaw;
    this.pitch = 0.15;
    this.dist = 4;
  }

  /** Volta lenta à ilha, para o ecrã de título. */
  showcase(dt, world) {
    this.yaw += dt * 0.05;
    const { casa } = world.places;
    const x = casa.x + Math.sin(this.yaw) * 34;
    const z = casa.z + Math.cos(this.yaw) * 34;
    const y = world.heightAt(casa.x, casa.z);
    this.camera.position.set(x, Math.max(y + 13, world.heightAt(x, z) + 5), z);
    this.camera.lookAt(casa.x, y + 3, casa.z);
  }

  update(dt, pos, world) {
    this.target.lerp(pos, 1 - Math.exp(-dt * 9));
    this.smoothDist = THREE.MathUtils.damp(this.smoothDist, this.dist, 8, dt);
    const flat = Math.cos(this.pitch) * this.smoothDist;
    const c = this.camera.position;
    c.set(
      this.target.x + Math.sin(this.yaw) * flat,
      this.target.y + HEAD + Math.sin(this.pitch) * this.smoothDist,
      this.target.z + Math.cos(this.yaw) * flat,
    );
    c.y = Math.max(c.y, world.heightAt(c.x, c.z) + 0.5, world.waterLevel + 0.5);
    this.camera.lookAt(this.target.x, this.target.y + HEAD, this.target.z);
  }
}
