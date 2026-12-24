import * as THREE from 'three';

export const GROW_SECONDS = 100;
const COLS = 3;
const ROWS = 2;
const GAP = 1.7;

/** Fase de um canteiro: `vazio`, `seco` (semeado por regar), `cresce` ou `pronto`. */
export function plotStage(plot) {
  if (!plot.planted) return 'vazio';
  if (!plot.watered) return 'seco';
  return plot.t >= GROW_SECONDS ? 'pronto' : 'cresce';
}

export function createGarden(game) {
  const group = new THREE.Group();
  const place = game.world.places.horta;
  const plots = (game.save.garden ??= Array.from({ length: COLS * ROWS }, () => ({ planted: false, watered: false, t: 0 })));
  const dry = new THREE.MeshStandardMaterial({ color: '#8a5a3a', roughness: 1 });
  const wet = new THREE.MeshStandardMaterial({ color: '#54331f', roughness: 0.8 });
  const wood = new THREE.MeshStandardMaterial({ color: '#c98a4b', roughness: 0.9 });
  const leaf = new THREE.MeshStandardMaterial({ color: '#4fa64a', roughness: 0.8, side: THREE.DoubleSide });
  const carrot = new THREE.MeshStandardMaterial({ color: '#f4802b', roughness: 0.7 });
  const leafGeo = new THREE.ConeGeometry(0.045, 0.42, 6).translate(0, 0.21, 0);

  const beds = plots.map((plot, i) => {
    const x = place.x + ((i % COLS) - (COLS - 1) / 2) * GAP;
    const z = place.z + (Math.floor(i / COLS) - (ROWS - 1) / 2) * GAP;
    const bed = new THREE.Group();
    bed.position.set(x, game.world.heightAt(x, z), z);
    const soil = new THREE.Mesh(new THREE.SphereGeometry(0.62, 20, 10).scale(1, 0.24, 1), dry);
    soil.receiveShadow = true;
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.07, 8, 28).rotateX(Math.PI / 2), wood);
    frame.position.y = 0.05;
    frame.castShadow = true;
    const plants = new THREE.Group();
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      const plant = new THREE.Group();
      plant.position.set(Math.sin(a) * 0.28, 0.1, Math.cos(a) * 0.28);
      for (let l = 0; l < 5; l++) {
        const blade = new THREE.Mesh(leafGeo, leaf);
        blade.rotation.set(0.45 * Math.cos(l * 1.26), 0, 0.45 * Math.sin(l * 1.26));
        blade.castShadow = true;
        plant.add(blade);
      }
      const root = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 8), carrot);
      root.position.y = 0.03;
      plant.add(root);
      plants.add(plant);
    }
    bed.add(soil, frame, plants);
    group.add(bed);
    return { plot, x, z, soil, plants };
  });

  const nearest = (pos) => {
    let best = null;
    for (const b of beds) {
      const d = Math.hypot(b.x - pos.x, b.z - pos.z);
      if (d < 1.35 && (!best || d < best.d)) best = { b, d };
    }
    return best?.b ?? null;
  };

  return {
    group,
    actions(pos) {
      const bed = nearest(pos);
      if (!bed) return [];
      const { plot } = bed;
      const does = (id, label, icon, fn) => [{ id, label, icon, run: () => {
        game.player.face(bed);
        game.player.play('apanhar');
        fn();
      } }];
      switch (plotStage(plot)) {
        case 'vazio':
          if (!game.bag.count('semente')) return [{ id: 'sem-sementes', label: 'Faltam sementes', icon: '🌱', run: () => game.notify('As sementes compram-se na banca da praça.') }];
          return does('semear', 'Semear', '🌱', () => {
            game.bag.take('semente');
            Object.assign(plot, { planted: true, watered: false, t: 0 });
            game.events.emit('horta:semeou');
          });
        case 'seco':
          return does('regar', 'Regar', '💧', () => {
            plot.watered = true;
            game.events.emit('horta:regou');
          });
        case 'pronto':
          return does('colher', 'Colher cenouras', '🥕', () => {
            Object.assign(plot, { planted: false, watered: false, t: 0 });
            game.bag.add('cenoura', 3);
            game.events.emit('horta:colheu');
          });
        default:
          return [];
      }
    },
    /** `seconds` de crescimento; também serve para o tempo passado a dormir. */
    grow(seconds) {
      for (const p of plots) if (p.watered) p.t = Math.min(GROW_SECONDS, p.t + seconds);
    },
    update(dt) {
      this.grow(dt);
      for (const { plot, soil, plants } of beds) {
        soil.material = plot.watered ? wet : dry;
        plants.visible = plot.planted;
        plants.scale.setScalar(0.25 + 0.75 * (plot.t / GROW_SECONDS));
      }
    },
  };
}
