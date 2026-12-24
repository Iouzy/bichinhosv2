import * as THREE from 'three';

/** Bichos provisórios: um gatinho simples até entrarem os bichos a sério. */
export function createAnimals(game) {
  const group = new THREE.Group();
  const state = (game.save.animals ??= { adopted: false, name: 'Gatinho', bond: 0, needs: { fome: 60, carinho: 60 } });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.22, 6, 12).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#f0a050' }));
  body.castShadow = true;
  group.add(body);
  const start = game.world.places.caixa;
  body.position.set(start.x, 0, start.z);
  const cat = { id: 'gatinho-1', species: 'gatinho', position: body.position, get name() { return state.name; }, get adopted() { return state.adopted; } };
  const add = (k, v) => (state.needs[k] = Math.min(100, state.needs[k] + v));
  return {
    group,
    list: [cat],
    nearest: (pos, r) => (pos.distanceTo(cat.position) < r ? cat : null),
    actions: () => (state.adopted ? [{ id: 'festas', label: 'Fazer festas', icon: '💛' }] : [{ id: 'adotar', label: 'Adotar', icon: '🐾' }]),
    act(animal, id) {
      if (id === 'adotar') {
        state.adopted = true;
        game.events.emit('animal:adotado', { animal });
      } else {
        add('carinho', 20);
        state.bond = Math.min(100, state.bond + 2);
        game.events.emit('animal:festas', { animal });
      }
    },
    view: () => ({ name: state.name, speciesName: 'Gatinho', stage: 'bebé', bond: state.bond, trust: 100, needs: [{ id: 'fome', label: 'Fome', icon: '🐟', value: state.needs.fome }, { id: 'carinho', label: 'Carinho', icon: '💛', value: state.needs.carinho }] }),
    rename: (_, name) => (state.name = name),
    update(dt) {
      const d = game.player.position.clone().sub(body.position).setY(0);
      if (state.adopted && d.length() > 1.8) {
        body.position.addScaledVector(d.normalize(), dt * 3);
        body.rotation.y = Math.atan2(d.x, d.z);
      }
      body.position.y = game.world.heightAt(body.position.x, body.position.z) + 0.15;
    },
  };
}
