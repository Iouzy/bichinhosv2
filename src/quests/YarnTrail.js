import * as THREE from 'three';

const POINTS = 48;
const REACH = 26; // metros de fio à frente do jogador
const HALF_WIDTH = 0.055;

/** Novelo de lã: uma bola com voltas de fio. */
export function makeYarnBall(radius, color) {
  const ball = new THREE.Group();
  const wool = new THREE.MeshStandardMaterial({ color, roughness: 1 });
  const core = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.94, 24, 16), wool);
  core.castShadow = true;
  ball.add(core);
  const loop = new THREE.TorusGeometry(radius * 0.95, radius * 0.075, 6, 40);
  for (let i = 0; i < 14; i++) {
    const turn = new THREE.Mesh(loop, wool);
    turn.rotation.set((i % 3) * 1.05 + i * 0.13, i * 0.7, 0);
    ball.add(turn);
  }
  return ball;
}

/** O fio que se desenrola à frente do jogador até ao próximo passo da história. */
export function createYarnTrail(game) {
  const group = new THREE.Group();
  const geo = new THREE.BufferGeometry();
  const pos = new THREE.BufferAttribute(new Float32Array(POINTS * 6), 3);
  geo.setAttribute('position', pos);
  const index = [];
  for (let i = 0; i < POINTS - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  geo.setIndex(index);
  const thread = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#f2545b', side: THREE.DoubleSide }));
  thread.frustumCulled = false;
  const ball = makeYarnBall(0.42, '#f2545b');
  group.add(thread, ball);
  let time = 0;

  const groundAt = (x, z) => Math.max(game.world.heightAt(x, z), game.world.waterLevel);

  return {
    group,
    update(dt) {
      time += dt;
      const goal = game.rooms.id ? null : game.guide ?? game.quests.now()?.target;
      const p = game.player.position;
      const dist = goal ? Math.hypot(goal.x - p.x, goal.z - p.z) : 0;
      // Chegaste aonde pediste para te levarem: o fio volta à história.
      if (goal && goal === game.guide && dist < Math.min(goal.r, 3) + 1.5) game.guide = null;
      group.visible = dist > (goal?.r ?? 0) + 1.5;
      if (!group.visible) return game.world.setTrail?.();
      const dx = (goal.x - p.x) / dist;
      const dz = (goal.z - p.z) / dist;
      const end = Math.min(dist, REACH);
      game.world.setTrail?.({ x: p.x, z: p.z }, { x: p.x + dx * end, z: p.z + dz * end });
      for (let i = 0; i < POINTS; i++) {
        const d = 0.9 + (i / (POINTS - 1)) * (end - 0.9);
        // A curva está presa ao sítio, não ao jogador, para o fio não escorregar pelo chão.
        const fade = Math.min(1, (d - 0.9) / 3, (dist - d) / 3);
        const wave = Math.sin((dist - d) * 0.75) * 0.5 * Math.max(0, fade);
        for (const side of [-1, 1]) {
          const w = wave + side * HALF_WIDTH;
          const x = p.x + dx * d - dz * w;
          const z = p.z + dz * d + dx * w;
          pos.setXYZ(i * 2 + (side + 1) / 2, x, groundAt(x, z) + 0.05, z);
        }
      }
      pos.needsUpdate = true;
      ball.position.set(goal.x, groundAt(goal.x, goal.z) + 2.6 + Math.sin(time * 2) * 0.18, goal.z);
      if (dist > REACH) { // longe demais para se ver: o novelo rola à frente, na ponta do fio
        const x = p.x + dx * end;
        const z = p.z + dz * end;
        ball.position.set(x, groundAt(x, z) + 0.42, z);
      }
      ball.rotation.set(time * 1.2, time * 0.5, 0);
    },
  };
}
