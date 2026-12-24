import * as THREE from 'three';

/** Mundo provisório: chega para o jogo correr até entrar o mundo a sério. */
export function createWorld(game) {
  const group = new THREE.Group();
  const heightAt = (x, z) => {
    const d = Math.hypot(x, z);
    const hills = Math.sin(x * 0.06) * Math.cos(z * 0.05) * 1.6;
    return (2.4 + hills) * THREE.MathUtils.smoothstep(78 - d, 0, 22) - 2 * THREE.MathUtils.smoothstep(d, 66, 90);
  };
  const geo = new THREE.PlaneGeometry(220, 220, 160, 160).rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i)));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#6fb552', roughness: 1 }));
  ground.receiveShadow = true;
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(800, 800).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#2a9db0', roughness: 0.3 }));
  const sun = new THREE.DirectionalLight('#ffe2b0', 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, far: 120 });
  group.add(ground, sea, sun, sun.target, new THREE.HemisphereLight('#cfeaff', '#7a9a58', 1.6));
  game.scene.background = new THREE.Color('#9fd6e8');

  const at = (id, name, x, z, r, yaw = 0) => [id, { id, name, x, z, r, yaw }];
  const places = Object.fromEntries([
    at('casa', 'Casa', 0, 0, 6), at('caixa', 'Caixa de cartão', 3, 7, 2), at('taca', 'Taça', -3, 6, 1.5), at('cama', 'Cama', 0, -2, 2),
    at('lago', 'Lago', -34, 18, 10), at('bosque', 'Bosque', -30, -30, 16), at('praia', 'Praia', 20, 60, 12), at('praca', 'Praça', 34, 6, 9),
    at('horta', 'Horta', 9, -5, 4), at('cais', 'Cais', 4, 66, 4), at('banca', 'Banca', 34, 0, 3),
    at('vizinho1', 'Casa azul', 46, 12, 4), at('vizinho2', 'Casa amarela', 44, -10, 4), at('vizinho3', 'Farol', -8, 52, 4),
  ]);
  const kinds = ['baga', 'madeira', 'flor', 'concha', 'cogumelo'];
  const pickups = Array.from({ length: 40 }, (_, i) => {
    const a = i * 2.4;
    const r = 12 + i * 1.2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    return { id: `p${i}`, kind: kinds[i % 5], x, y: heightAt(x, z), z, ready: true, wait: 0 };
  });
  return {
    group, heightAt, waterLevel: 0, places, pickups,
    isWater: (x, z) => heightAt(x, z) < 0,
    resolve: (pos) => pos,
    spawn: { x: 0, z: 10, yaw: 0 },
    habitats: [{ species: 'coelho', x: -20, z: -20, r: 8 }],
    take(id) {
      const it = pickups.find((k) => k.id === id);
      if (!it?.ready) return false;
      it.ready = false;
      it.wait = 120;
      return true;
    },
    update(dt, { playerPos }) {
      sun.target.position.copy(playerPos);
      sun.position.copy(playerPos).add(new THREE.Vector3(20, 40, 25));
      for (const it of pickups) if (!it.ready && (it.wait -= dt) <= 0) it.ready = true;
    },
  };
}
