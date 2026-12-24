import * as THREE from 'three';
import { FISH, pickFish, recordFish } from './fish.js';

const BITE_SECONDS = 1.7; // tempo para puxar

/** Pesca: lançar, esperar pela boia e puxar a tempo. */
export function createFishing(game) {
  const group = new THREE.Group();
  const bob = new THREE.Group();
  const red = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#e63946', roughness: 0.4 }));
  const white = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 9, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.4 }));
  bob.add(red, white);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.025, 1.9, 8).translate(0, 0.95, 0), new THREE.MeshStandardMaterial({ color: '#8d5524' }));
  rod.castShadow = true;
  const line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)), new THREE.LineBasicMaterial({ color: '#f5fbff', transparent: true, opacity: 0.8 }));
  line.frustumCulled = false;
  group.add(bob, rod, line);
  group.visible = false;

  let state = null; // { phase: 'espera' | 'morde', t, from }
  const tip = new THREE.Vector3();

  /** Procura água à frente do jogador, em leque, até 7 m. */
  function findWater() {
    const { position: p, yaw } = game.player;
    for (let r = 3; r <= 7; r += 1) {
      for (let k = 0; k < 24; k++) {
        const a = yaw + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 12);
        const x = p.x + Math.sin(a) * r;
        const z = p.z + Math.cos(a) * r;
        if (game.world.isWater(x, z)) return { x, z };
      }
    }
    return null;
  }

  function end() {
    state = null;
    group.visible = false;
    game.player.person.stop();
  }

  function cast() {
    const spot = findWater();
    if (!spot) return game.notify('Chega-te mais à água para pescar.');
    game.player.face(spot);
    game.player.play('pescar');
    const level = game.world.surfaceAt?.(spot.x, spot.z) ?? game.world.waterLevel;
    bob.position.set(spot.x, level, spot.z);
    bob.userData.level = level;
    state = { phase: 'espera', t: 2.5 + Math.random() * 5 };
    group.visible = true;
    game.events.emit('pesca:lancou');
  }

  function pull() {
    const caught = state.phase === 'morde';
    end();
    if (!caught) return game.notify('Cedo demais. Espera que a boia afunde.');
    const { lago } = game.world.places;
    const { x, z } = bob.position;
    const fish = pickFish(Math.hypot(x - lago.x, z - lago.z) < lago.r + 4 ? 'lago' : 'mar', game.clock.hour);
    const { name, worth } = FISH[fish.id];
    const { fresh, record } = recordFish(game.save.fish, fish);
    game.bag.add('peixe', worth);
    const note = fresh ? ' Espécie nova no diário!' : record ? ' É o teu maior!' : '';
    game.notify(`🐟 ${name}, ${fish.cm} cm.${note}`);
    game.events.emit('peixe:apanhado', { ...fish, fresh });
  }

  return {
    group,
    stop: () => state && end(),
    get active() {
      return !!state;
    },
    actions() {
      if (!state) return [{ id: 'pescar', label: 'Pescar', icon: '🎣', run: cast }];
      return [{ id: 'puxar', label: state.phase === 'morde' ? 'Puxa agora!' : 'Recolher a linha', icon: '🎣', urgent: state.phase === 'morde', run: pull }];
    },
    update(dt) {
      if (!state) return;
      if (game.player.speed > 0.8) return end();
      state.t -= dt;
      if (state.t <= 0) {
        if (state.phase === 'espera') {
          state = { phase: 'morde', t: BITE_SECONDS };
          navigator.vibrate?.(120); // no telemóvel sente-se o puxão
          game.events.emit('pesca:mordeu');
        } else {
          state = { phase: 'espera', t: 2.5 + Math.random() * 5 };
          game.notify('Fugiu! Fica atento à boia.');
        }
      }
      const now = game.player.person.time;
      const dip = state.phase === 'morde' ? -0.14 + Math.sin(now * 30) * 0.03 : Math.sin(now * 2.4) * 0.025;
      bob.position.y = bob.userData.level + dip;
      const { position: p, yaw } = game.player;
      rod.position.set(p.x + Math.sin(yaw) * 0.3, p.y + 0.72, p.z + Math.cos(yaw) * 0.3);
      rod.rotation.set(0.85, yaw, 0, 'YXZ');
      rod.updateMatrixWorld();
      tip.set(0, 1.9, 0).applyMatrix4(rod.matrixWorld);
      const pts = line.geometry.attributes.position;
      pts.setXYZ(0, tip.x, tip.y, tip.z);
      pts.setXYZ(1, bob.position.x, bob.position.y + 0.1, bob.position.z);
      pts.needsUpdate = true;
    },
  };
}
