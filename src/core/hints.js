import * as THREE from 'three';
import { FACES } from '../ui/map.js';

const MOST = 10; // sinais ao mesmo tempo
const FAR = 30;
const CLOSE = 2.4; // daqui para cá já aparece o botão
const EVERY = 0.5; // segundos entre voltas à lista
const SIZE = 128;
// Baixo que chegue para não ficar por trás dos cartões do cimo do ecrã.
const HIGH = 2.1;

/** Etiqueta redonda com o desenho do que se faz ali. */
function badge(icon) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext('2d');
  g.fillStyle = '#fff8ea';
  g.strokeStyle = '#f4b53d';
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(46, 101);
  g.lineTo(64, 124);
  g.lineTo(82, 101);
  g.arc(64, 56, 49, 1.19, 1.95 + Math.PI * 2, false);
  g.closePath();
  g.fill();
  g.stroke();
  g.font = '56px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#123';
  g.fillText(icon, 64, 60);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Sinais por cima do que ainda há para fazer hoje: na ilha, os sítios; dentro de casa, os móveis que se usam. */
export function createHints(game) {
  const group = new THREE.Group();
  group.name = 'sinais';
  const textures = new Map();
  const pool = Array.from({ length: MOST }, () => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, depthTest: false, toneMapped: false, fog: false }));
    sprite.visible = false;
    sprite.renderOrder = 5;
    sprite.center.set(0.5, 0);
    group.add(sprite);
    return { sprite, spot: null };
  });
  let wait = 0;
  let time = 0;

  function look() {
    const { player, rooms, spots, world, visit } = game;
    // Do balão veem-se as caras de quem falta conhecer, onde quer que andem.
    if (spots.flying) return spots.sights.map((a) => ({ x: a.position.x, y: a.position.y + 1.4, z: a.position.z, icon: FACES[a.species] ?? '🐾', size: 1.6, far: 260 }));
    if (visit || spots.dancing || player.seat) return [];
    if (rooms.id) return rooms.uses().map(({ x, z, icon }) => ({ x, y: 1.75, z, icon, size: 0.42 }));
    const p = player.position;
    return spots
      .agenda()
      .filter((it) => !it.done && !it.later && it.icon !== '🥚') // os ovos são para procurar
      .map(({ icon, place: { x, z } }) => ({ x, y: world.heightAt(x, z) + HIGH, z, icon, size: 0.95 }))
      .filter((s) => Math.hypot(s.x - p.x, s.z - p.z) < FAR);
  }

  const seen = new THREE.Vector3();
  /** Altura do sinal, descido o preciso para não passar do limite `top` do ecrã (-1 a 1), onde estão os cartões. */
  function clear({ x, y, z }, top) {
    const high = seen.set(x, y, z).project(game.camera).y;
    if (seen.z > 1 || high <= top) return y;
    const low = seen.set(x, y - HIGH, z).project(game.camera).y;
    return y - HIGH * Math.min(1, (high - top) / Math.max(0.01, high - low));
  }

  return {
    group,
    update(dt) {
      time += dt;
      wait -= dt;
      if (wait <= 0) {
        wait = EVERY;
        const list = look();
        pool.forEach((mark, i) => {
          mark.spot = list[i] ?? null;
          if (!mark.spot) return;
          const { icon } = mark.spot;
          if (!textures.has(icon)) textures.set(icon, badge(icon));
          if (mark.sprite.material.map === textures.get(icon)) return;
          mark.sprite.material.map = textures.get(icon);
          mark.sprite.material.needsUpdate = true;
        });
      }
      const p = game.player.position;
      const { camera } = game;
      pool.forEach(({ sprite, spot }, i) => {
        sprite.visible = !!spot && !game.hud.wardrobe;
        if (!sprite.visible) return;
        const far = Math.hypot(spot.x - p.x, spot.z - p.z);
        const near = game.rooms.id ? 1.1 : CLOSE;
        sprite.material.opacity = Math.max(0, Math.min(1, (far - near) * 1.5, ((spot.far ?? FAR) - far) / 6));
        sprite.position.set(spot.x, spot.far ? spot.y : clear(spot, camera.aspect < 1 ? 0.22 : 0.6) + Math.sin(time * 2.2 + i * 1.3) * 0.07, spot.z);
        // Perto da câmara encolhe, para não tapar o caminho.
        sprite.scale.setScalar(spot.size * (1 + far * 0.025) * Math.min(1, sprite.position.distanceTo(camera.position) / 9));
      });
    },
  };
}
