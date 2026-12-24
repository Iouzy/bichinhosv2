/** Muda de ilha: há um barco em cada cais, e quem anda contigo vai também. */
export function createBoat(game) {
  const { world } = game;
  const { comum, minha } = world.islands;

  function go(to) {
    const { animals, cam, player } = game;
    game.events.emit('barco:partiu', { id: to.id });
    game.hud.fade(() => {
      const { x, z } = to.dock;
      player.stand();
      player.position.set(x, world.heightAt(x, z), z);
      player.velocity.set(0, 0, 0);
      player.yaw = player.object.rotation.y = to.dock.yaw;
      cam.reset(player.position, to.dock.yaw + Math.PI);
      animals.sail(to.id);
      game.persist();
      game.events.emit('barco:chegou', { id: to.id });
    }, { text: to === minha ? 'A caminho da tua ilha…' : 'A caminho da ilha comum…', ms: 2200 });
  }

  return {
    go,
    actions(pos) {
      const here = world.islandAt(pos.x);
      if (Math.hypot(here.dock.x - pos.x, here.dock.z - pos.z) > here.dock.r) return [];
      const to = here === minha ? comum : minha;
      const home = game.visit ? `Ir à ilha de ${game.visit.owner}` : 'Voltar à tua ilha';
      return [{ id: 'barco-viagem', label: to === comum ? 'Ir à ilha comum' : home, icon: '⛵', run: () => go(to) }];
    },
  };
}
